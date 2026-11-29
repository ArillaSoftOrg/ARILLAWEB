import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { quoteSchema } from '@/lib/validations/quote';
import { BUDGET_LABELS, TIMELINE_LABELS, teklifAlSchema } from '@/lib/validations/teklif-al';
import { notifyTeam, queueMail } from '@/lib/mail';
import { mailTemplates } from '@/lib/mail-templates';
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from '@/lib/rate-limit';
import { WINDOW_10M, WINDOW_1H, dropLinkSpam, guardedBody, tooManyResponse } from '@/lib/form-guard';
import { looksLikeLinkSpam } from '@/lib/spam-guard';
import { queueMetaLead } from '@/lib/analytics/meta-capi-server';

// Two forms post here: the detailed QuoteForm (quoteSchema) and the short /teklif-al form
// (teklifAlSchema). Both are stored as a QuoteRequest row.

const SOLUTION_MAP = {
  QR_MENU: { label: 'QR Menü Sistemi', projectType: 'SAAS', targetPlatform: 'WEB' },
  RANDEVU_SISTEMI: { label: 'Online Randevu Sistemi', projectType: 'SAAS', targetPlatform: 'WEB' },
  KUAFOR_RANDEVU: { label: 'Kuaför Randevu Sistemi', projectType: 'SAAS', targetPlatform: 'WEB' },
  KLINIK_RANDEVU: { label: 'Klinik Randevu Sistemi', projectType: 'SAAS', targetPlatform: 'WEB' },
  GUZELLIK_RANDEVU: { label: 'Güzellik Merkezi Randevu Sistemi', projectType: 'SAAS', targetPlatform: 'WEB' },
  WEB_GELISTIRME: { label: 'Web Geliştirme', projectType: 'WEB_APPLICATION', targetPlatform: 'WEB' },
  MOBIL_UYGULAMA: { label: 'Mobil Uygulama', projectType: 'MOBILE_APPLICATION', targetPlatform: 'BOTH_MOBILE' },
  OZEL_YAZILIM: { label: 'Özel Yazılım', projectType: 'CUSTOM_SOFTWARE', targetPlatform: 'ALL_PLATFORMS' },
} as const;

// Visitor-facing summary of a short-form lead: used for the stored description and both mails.
function shortSummary(d: {
  solution: keyof typeof SOLUTION_MAP;
  message?: string;
  budgetRange?: keyof typeof BUDGET_LABELS;
  timeline?: keyof typeof TIMELINE_LABELS;
}) {
  const lines = [`[${SOLUTION_MAP[d.solution].label}]${d.message ? ` ${d.message}` : ''}`];
  if (d.budgetRange) lines.push(`Bütçe: ${BUDGET_LABELS[d.budgetRange]}`);
  if (d.timeline) lines.push(`Zamanlama: ${TIMELINE_LABELS[d.timeline]}`);
  return lines.join('\n');
}

export async function POST(req: Request) {
  if (!rateLimit(`quote:${clientIp(req.headers)}`, 5, 10 * 60_000)) {
    return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
  }

  const guarded = await guardedBody(req, 'quote');
  if ('response' in guarded) return guarded.response;
  const body: unknown = guarded.body;

  const detailed = quoteSchema.safeParse(body);
  const short = detailed.success ? null : teklifAlSchema.safeParse(body);

  if (!detailed.success && !short?.success) {
    return NextResponse.json({ error: 'Geçersiz veri' }, { status: 400 });
  }

  const submittedText = detailed.success
    ? [detailed.data.description, detailed.data.integrations]
    : [short?.data?.message];
  if (looksLikeLinkSpam(submittedText)) return dropLinkSpam('quote');
  const submittedEmail = detailed.success ? detailed.data.email : (short!.data!.email as string);

  try {
    // Database-backed limits (hold across serverless instances: they count saved rows).
    const [sameVisitor, wholeSite] = await Promise.all([
      prisma.quoteRequest.count({
        where: { email: { equals: submittedEmail, mode: 'insensitive' }, createdAt: { gte: new Date(Date.now() - WINDOW_1H) } },
      }),
      prisma.quoteRequest.count({ where: { createdAt: { gte: new Date(Date.now() - WINDOW_10M) } } }),
    ]);
    if (sameVisitor >= 3 || wholeSite >= 30) return tooManyResponse();

    // The request is saved first. Mail below can never undo or lose it.
    let savedId: string | undefined;
    if (detailed.success) {
      const d = detailed.data;
      savedId = (await prisma.quoteRequest.create({
        select: { id: true },
        data: {
          fullName: d.fullName,
          email: d.email,
          phone: d.phone || null,
          company: d.company || null,
          projectType: d.projectType,
          budgetRange: d.budgetRange,
          targetPlatform: d.targetPlatform,
          deliveryExpectation: d.deliveryExpectation || null,
          description: d.description,
          integrations: d.integrations || null,
          hasExistingSystem: d.hasExistingSystem,
        },
      })).id;
    } else if (short?.success) {
      const d = short.data;
      const solution = SOLUTION_MAP[d.solution];
      savedId = (await prisma.quoteRequest.create({
        select: { id: true },
        data: {
          fullName: d.fullName,
          email: d.email,
          phone: d.phone,
          company: d.company || null,
          projectType: solution.projectType,
          budgetRange: d.budgetRange ?? 'UNDECIDED',
          targetPlatform: solution.targetPlatform,
          deliveryExpectation: d.timeline ? TIMELINE_LABELS[d.timeline] : null,
          description: shortSummary(d),
        },
      })).id;
    }

    const q = detailed.success
      ? {
          fullName: detailed.data.fullName,
          email: detailed.data.email,
          phone: detailed.data.phone || null,
          company: detailed.data.company || null,
          summary: detailed.data.description,
        }
      : {
          fullName: short!.data!.fullName,
          email: short!.data!.email,
          phone: short!.data!.phone,
          company: short!.data!.company || null,
          summary: shortSummary(short!.data!),
        };
    queueMetaLead(req, guarded.body, detailed.success ? 'quote' : 'teklif_al', { email: q.email, phone: q.phone, fullName: q.fullName });
    notifyTeam(mailTemplates.quoteTeam(q), savedId);
    queueMail(q.email, mailTemplates.quoteVisitor(q), savedId);
    return NextResponse.json({ ok: true, saved: true });
  } catch (err) {
    console.error('quote submit failed', err);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
