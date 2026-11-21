import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { appointmentSchema } from '@/lib/validations/appointment';
import { generateSlots, isDateInPast, isTimeSlotInPast } from '@/lib/availability';
import { SERVICE_SLUGS } from '@/lib/services';
import { confirmToVisitor, notifyTeam } from '@/lib/mail';
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from '@/lib/rate-limit';

const CONFLICT_ERROR = 'Seçtiğiniz saat artık uygun değil. Lütfen farklı bir saat seçiniz.';

export async function POST(req: NextRequest) {
  if (!rateLimit(`appointment:${clientIp(req.headers)}`, 10, 10 * 60_000)) {
      return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
  }
  try {
    const body = await req.json();
    const result = appointmentSchema.safeParse(body);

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
    await prisma.appointmentRequest.create({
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
    const when = `${data.date} ${data.time}`;
    notifyTeam({
      subject: `Yeni randevu talebi: ${when}`,
      title: 'Yeni randevu talebi',
      replyTo: data.email ?? undefined,
      rows: [
        { label: 'Tarih / saat', value: when },
        { label: 'Hizmet', value: data.service },
        { label: 'Ad Soyad', value: data.name },
        { label: 'Telefon', value: data.phone },
        { label: 'E-posta', value: data.email },
        { label: 'Mesaj', value: data.message },
      ],
    });
    if (data.email) {
      confirmToVisitor({
        to: data.email,
        subject: 'Randevu talebinizi aldık',
        title: 'Randevu talebiniz alındı',
        intro: `Merhaba ${data.name}, randevu talebiniz bize ulaştı. Onay için sizinle iletişime geçeceğiz.`,
        rows: [
          { label: 'Tarih / saat', value: when },
          { label: 'Hizmet', value: data.service },
        ],
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error creating appointment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
