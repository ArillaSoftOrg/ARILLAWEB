import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validations/newsletter";
import { confirmToVisitor } from "@/lib/mail";
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from "@/lib/rate-limit";

export async function POST(req: Request) {
    if (!rateLimit(`newsletter:${clientIp(req.headers)}`, 5, 10 * 60_000)) {
        return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
    }
    try {
        const body = await req.json();
        const { email } = newsletterSchema.parse(body);

        try {
            await prisma.newsletterSubscriber.create({ data: { email } });
            confirmToVisitor({
                to: email,
                subject: "Bültenimize hoş geldiniz",
                title: "Bültene abone oldunuz",
                intro: "Arillasoft'tan yeni projeler, hizmet güncellemeleri ve blog yazıları e-posta kutunuza gelecek. Abonelikten çıkmak için bu e-postayı yanıtlamanız yeterli.",
            });
        } catch (err) {
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
                await prisma.newsletterSubscriber.update({
                    where: { email },
                    data: { isActive: true, unsubscribedAt: null },
                });
            } else {
                throw err;
            }
        }

        return NextResponse.json({ ok: true });
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError) {
            return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
        }
        return NextResponse.json({ error: "Geçersiz veri" }, { status: 400 });
    }
}
