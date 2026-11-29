import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { appointmentSchema } from '@/lib/validations/appointment';
import { generateSlots, isDateInPast, isTimeSlotInPast } from '@/lib/availability';
import { SERVICE_SLUGS } from '@/lib/services';
import { notifyTeam, queueMail } from '@/lib/mail';
import { mailTemplates } from '@/lib/mail-templates';
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from '@/lib/rate-limit';
import { WINDOW_10M, WINDOW_1H, dropLinkSpam, guardedBody, tooManyResponse } from '@/lib/form-guard';
import { looksLikeLinkSpam } from '@/lib/spam-guard';
import { queueMetaLead } from '@/lib/analytics/meta-capi-server';

const CONFLICT_ERROR = 'Seçtiğiniz saat artık uygun değil. Lütfen farklı bir saat seçiniz.';

export async function POST(req: NextRequest) {
  if (!rateLimit(`appointment:${clientIp(req.headers)}`, 10, 10 * 60_000)) {
      return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
  }
  try {
    const guarded = await guardedBody(req, 'appointment');
    if ('response' in guarded) return guarded.response;
    const result = appointmentSchema.safeParse(guarded.body);

    if (!result.success) {
      const errors = result.error.flatten();
      return NextResponse.json(
        {
          error: 'Validation failed',
          fieldErrors: errors.fieldErrors
        },
        { status: 400 }
      );
    }

    const data = result.data;
    if (looksLikeLinkSpam([data.message])) return dropLinkSpam('appointment');

    const contactFilters = [
      ...(data.email ? [{ email: { equals: data.email, mode: 'insensitive' as const } }] : []),
      ...(data.phone ? [{ phone: data.phone }] : []),
    ];
    // Database-backed limits (hold across serverless instances: they count saved rows).
    const [sameVisitor, wholeSite] = await Promise.all([
      prisma.appointmentRequest.count({
        where: { OR: contactFilters, createdAt: { gte: new Date(Date.now() - WINDOW_1H) } },
      }),
      prisma.appointmentRequest.count({ where: { createdAt: { gte: new Date(Date.now() - WINDOW_10M) } } }),
    ]);
    if (sameVisitor >= 3 || wholeSite >= 40) return tooManyResponse();
    const availabilityService = SERVICE_SLUGS.ALL;

    // 1. Check if date is past
    if (isDateInPast(data.date) || isTimeSlotInPast(data.date, data.time)) {
      return NextResponse.json(
        { error: CONFLICT_ERROR },
        { status: 409 }
      );
    }

    // 2. Check BlockedDate — check service-specific first, then "all"
    const blockedDate = await prisma.blockedDate.findFirst({
      where: {
        date: data.date,
        service: availabilityService,
      },
    });
    if (blockedDate) {
      return NextResponse.json(
        { error: CONFLICT_ERROR },
        { status: 409 }
      );
    }

    // 3. Check BlockedTimeSlot — service-specific first, then "all"
    const blockedSlot = await prisma.blockedTimeSlot.findFirst({
      where: {
        date: data.date,
        time: data.time,
        service: availabilityService,
      },
    });
    if (blockedSlot) {
      return NextResponse.json(
        { error: CONFLICT_ERROR },
        { status: 409 }
      );
    }

    // 4. Check AvailabilityRule — resolve effective rule with service-specific precedence
    const dayOfWeek = new Date(data.date + 'T00:00:00').getDay();
    const rules = await prisma.availabilityRule.findMany({
      where: {
        dayOfWeek,
        service: availabilityService,
      },
    });
    const effectiveRule = rules.find((r) => r.service === availabilityService);
    if (!effectiveRule || !effectiveRule.isOpen) {
      return NextResponse.json(
        { error: CONFLICT_ERROR },
        { status: 409 }
      );
    }

    // 5. Check if time is a valid generated slot
    const slots = generateSlots(effectiveRule.startTime, effectiveRule.endTime, effectiveRule.slotDuration);
    if (!slots.includes(data.time)) {
      return NextResponse.json(
        { error: CONFLICT_ERROR },
        { status: 409 }
      );
    }

    // 6. Check if slot is already booked
    const existing = await prisma.appointmentRequest.findFirst({
      where: {
        date: data.date,
        time: data.time,
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: CONFLICT_ERROR },
        { status: 409 }
      );
    }

    // All checks passed — create the appointment
    const saved = await prisma.appointmentRequest.create({
      select: { id: true },
      data: {
        service: data.service,
        date: data.date,
        time: data.time,
        name: data.name,
        phone: data.phone ?? null,
        email: data.email ?? null,
        message: data.message,
      },
    });
    // The appointment is already saved; mail can never undo or lose it.
    queueMetaLead(req, guarded.body, 'appointment', { email: data.email, phone: data.phone, fullName: data.name });
    notifyTeam(mailTemplates.appointmentTeam(data), saved.id);
    if (data.email) queueMail(data.email, mailTemplates.appointmentVisitor(data), saved.id);
    return NextResponse.json({ ok: true, saved: true });
  } catch (error) {
    console.error('Error creating appointment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
