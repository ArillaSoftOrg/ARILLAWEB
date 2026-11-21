import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validations/newsletter";
import { queueMail } from "@/lib/mail";
import { mailTemplates } from "@/lib/mail-templates";
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from "@/lib/rate-limit";
import { WINDOW_10M, guardedBody, tooManyResponse } from "@/lib/form-guard";

export async function POST(req: Request) {
    if (!rateLimit(`newsletter:${clientIp(req.headers)}`, 5, 10 * 60_000)) {
        return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
    }
    try {
        const guarded = await guardedBody(req, "newsletter");
        if ("response" in guarded) return guarded.response;
        const { email } = newsletterSchema.parse(guarded.body);

        // Database-backed flood limit across serverless instances: new sign-ups per 10 minutes, whole site.
        const recentSignups = await prisma.newsletterSubscriber.count({
            where: { createdAt: { gte: new Date(Date.now() - WINDOW_10M) } },
        });
        if (recentSignups >= 60) return tooManyResponse();

        try {
            await prisma.newsletterSubscriber.create({ data: { email } });
            queueMail(email, mailTemplates.newsletterWelcome({ email }));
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
