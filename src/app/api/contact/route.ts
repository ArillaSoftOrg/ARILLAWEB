import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validations/contact";
import { confirmToVisitor, notifyTeam } from "@/lib/mail";
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from "@/lib/rate-limit";

export async function POST(req: Request) {
    if (!rateLimit(`contact:${clientIp(req.headers)}`, 5, 10 * 60_000)) {
        return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
    }
    let data;
    try {
        data = contactSchema.parse(await req.json());
    } catch {
        return NextResponse.json({ error: "Geçersiz veri" }, { status: 400 });
    }

    try {
        await prisma.contactMessage.create({ data });
        notifyTeam({
            subject: `Yeni mesaj: ${data.subject}`,
            title: "Yeni iletişim mesajı",
            replyTo: data.email,
            rows: [
                { label: "Ad Soyad", value: data.fullName },
                { label: "E-posta", value: data.email },
                { label: "Telefon", value: data.phone },
                { label: "Şirket", value: data.company },
                { label: "Konu", value: data.subject },
                { label: "Mesaj", value: data.message },
            ],
        });
        confirmToVisitor({
            to: data.email,
            subject: data.subject.startsWith("Kariyer Başvurusu") ? "Başvurunuzu aldık" : "Mesajınızı aldık",
            title: data.subject.startsWith("Kariyer Başvurusu") ? "Başvurunuzu aldık" : "Mesajınızı aldık",
            intro: data.subject.startsWith("Kariyer Başvurusu")
                ? `Merhaba ${data.fullName}, başvurunuz bize ulaştı. Değerlendirip uygun olursa sizinle e-posta veya telefonla iletişime geçeceğiz.`
                : `Merhaba ${data.fullName}, mesajınız bize ulaştı. En kısa sürede e-posta veya telefonla dönüş yapacağız.`,
            rows: [{ label: "Konu", value: data.subject }],
        });
        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error("contact submit failed", err);
        return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
    }
}
