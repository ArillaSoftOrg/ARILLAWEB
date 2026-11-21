import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { designInquirySchema } from "@/lib/validations/design-inquiry";
import { confirmToVisitor, notifyTeam } from "@/lib/mail";
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!rateLimit(`design:${clientIp(request.headers)}`, 5, 10 * 60_000)) {
      return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
  }
  try {
    const parsed = designInquirySchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Form alanlarını kontrol edin.", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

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

    notifyTeam({
      subject: `Yeni tasarım talebi: ${project.designCode}`,
      title: "Yeni tasarım talebi",
      replyTo: parsed.data.email || undefined,
      rows: [
        { label: "Tasarım", value: project.designCode },
        { label: "Sektör", value: project.category?.name ?? parsed.data.sector },
        { label: "Ad Soyad", value: parsed.data.fullName },
        { label: "Şirket", value: parsed.data.company },
        { label: "Telefon", value: parsed.data.phone },
        { label: "E-posta", value: parsed.data.email },
        { label: "Mesaj", value: parsed.data.message },
      ],
    });
    if (parsed.data.email) {
      confirmToVisitor({
        to: parsed.data.email,
        subject: "Tasarım talebinizi aldık",
        title: "Tasarım talebinizi aldık",
        intro: `Merhaba ${parsed.data.fullName}, ${project.designCode} kodlu tasarım için talebiniz bize ulaştı. En kısa sürede sizinle iletişime geçeceğiz.`,
      });
    }

    return NextResponse.json({ ok: true, id: inquiry.id }, { status: 201 });
  } catch (error) {
    console.error("Design inquiry could not be created", error);
    return NextResponse.json(
      { error: "Talebiniz şu anda gönderilemedi. Lütfen tekrar deneyin." },
      { status: 500 },
    );
  }
}
