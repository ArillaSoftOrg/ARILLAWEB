import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { designInquirySchema } from "@/lib/validations/design-inquiry";
import { notifyTeam, queueMail } from "@/lib/mail";
import { mailTemplates } from "@/lib/mail-templates";
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from "@/lib/rate-limit";
import { WINDOW_10M, WINDOW_1H, dropLinkSpam, guardedBody, tooManyResponse } from "@/lib/form-guard";
import { looksLikeLinkSpam } from "@/lib/spam-guard";
import { queueMetaLead } from "@/lib/analytics/meta-capi-server";

export async function POST(request: Request) {
  if (!rateLimit(`design:${clientIp(request.headers)}`, 5, 10 * 60_000)) {
      return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
  }
  try {
    const guarded = await guardedBody(request, "design-inquiries");
    if ("response" in guarded) return guarded.response;
    const parsed = designInquirySchema.safeParse(guarded.body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Form alanlarını kontrol edin.", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    if (looksLikeLinkSpam([parsed.data.message])) return dropLinkSpam("design-inquiries");

    const contactFilters = [
      ...(parsed.data.email ? [{ email: { equals: parsed.data.email, mode: "insensitive" as const } }] : []),
      ...(parsed.data.phone ? [{ phone: parsed.data.phone }] : []),
    ];
    // Database-backed limits (hold across serverless instances: they count saved rows).
    const [sameVisitor, wholeSite] = await Promise.all([
      prisma.designInquiry.count({
        where: { OR: contactFilters, createdAt: { gte: new Date(Date.now() - WINDOW_1H) } },
      }),
      prisma.designInquiry.count({ where: { createdAt: { gte: new Date(Date.now() - WINDOW_10M) } } }),
    ]);
    if (sameVisitor >= 3 || wholeSite >= 40) return tooManyResponse();

    const project = await prisma.project.findFirst({
      where: {
        id: parsed.data.projectId,
        designCode: parsed.data.designCode,
        published: true,
        category: { isCatalogSector: true },
      },
      select: {
        id: true,
        designCode: true,
        category: { select: { name: true } },
      },
    });

    if (!project || !project.designCode) {
      return NextResponse.json({ error: "Tasarım bulunamadı." }, { status: 404 });
    }

    const inquiry = await prisma.designInquiry.create({
      data: {
        fullName: parsed.data.fullName,
        company: parsed.data.company,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        message: parsed.data.message || null,
        projectId: project.id,
        designCode: project.designCode,
        sector: project.category?.name ?? parsed.data.sector,
        source: "FORM",
      },
      select: { id: true },
    });

    const mailData = {
      fullName: parsed.data.fullName,
      company: parsed.data.company,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      message: parsed.data.message || null,
      designCode: project.designCode,
      sector: project.category?.name ?? parsed.data.sector,
    };
    // The inquiry is already saved; mail can never undo or lose it.
    queueMetaLead(request, guarded.body, "design_inquiry", { email: mailData.email, phone: mailData.phone, fullName: mailData.fullName });
    notifyTeam(mailTemplates.designTeam(mailData), inquiry.id);
    if (mailData.email) queueMail(mailData.email, mailTemplates.designVisitor(mailData), inquiry.id);

    return NextResponse.json({ ok: true, saved: true, id: inquiry.id });
  } catch (error) {
    console.error("Design inquiry could not be created", error);
    return NextResponse.json(
      { error: "Talebiniz şu anda gönderilemedi. Lütfen tekrar deneyin." },
      { status: 500 },
    );
  }
}
