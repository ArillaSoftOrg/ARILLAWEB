import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validations/contact";
import { notifyTeam, queueMail } from "@/lib/mail";
import { isCareerSubject, mailTemplates } from "@/lib/mail-templates";
import { clientIp, rateLimit, TOO_MANY_REQUESTS } from "@/lib/rate-limit";
import { WINDOW_10M, WINDOW_1H, dropLinkSpam, guardedBody, tooManyResponse } from "@/lib/form-guard";
import { looksLikeLinkSpam } from "@/lib/spam-guard";
import { queueMetaLead } from "@/lib/analytics/meta-capi-server";

const CV_MAX_BYTES = 3 * 1024 * 1024;
const CV_EXT = /\.(pdf|docx?)$/i;

/** Validates the optional CV of a job application. Returns null when absent or invalid. */
function parseCv(raw: unknown): { filename: string; content: string } | "invalid" | null {
    if (raw === undefined || raw === null) return null;
    if (typeof raw !== "object") return "invalid";
    const { name, data } = raw as { name?: unknown; data?: unknown };
    if (typeof name !== "string" || typeof data !== "string" || !CV_EXT.test(name)) return "invalid";
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return "invalid";
    const bytes = Buffer.from(data, "base64");
    if (bytes.length === 0 || bytes.length > CV_MAX_BYTES) return "invalid";
    const isPdf = bytes.subarray(0, 4).toString("latin1") === "%PDF";
    const isDoc = bytes[0] === 0xd0 && bytes[1] === 0xcf; // legacy .doc (OLE)
    const isDocx = bytes[0] === 0x50 && bytes[1] === 0x4b; // .docx (zip)
    if (!isPdf && !isDoc && !isDocx) return "invalid";
    const safeName = name.replace(/[\\/\r\n\0]+/g, "_").slice(-120);
    return { filename: safeName, content: data };
}

// Also receives the job application form (subject "Kariyer Başvurusu: ...").
export async function POST(req: Request) {
    if (!rateLimit(`contact:${clientIp(req.headers)}`, 5, 10 * 60_000)) {
        return NextResponse.json(TOO_MANY_REQUESTS, { status: 429 });
    }

    const guarded = await guardedBody(req, "contact");
    if ("response" in guarded) return guarded.response;

    const cv = parseCv(guarded.body.cv);
    if (cv === "invalid") return NextResponse.json({ error: "Geçersiz CV dosyası" }, { status: 400 });

    let data;
    try {
        data = contactSchema.parse(guarded.body);
    } catch {
        return NextResponse.json({ error: "Geçersiz veri" }, { status: 400 });
    }
    if (looksLikeLinkSpam([data.subject, data.message])) return dropLinkSpam("contact");

    try {
        // Database-backed limits: they hold across serverless instances because they count saved rows.
        const [sameVisitor, wholeSite] = await Promise.all([
            prisma.contactMessage.count({
                where: { email: { equals: data.email, mode: "insensitive" }, createdAt: { gte: new Date(Date.now() - WINDOW_1H) } },
            }),
            prisma.contactMessage.count({ where: { createdAt: { gte: new Date(Date.now() - WINDOW_10M) } } }),
        ]);
        if (sameVisitor >= 3 || wholeSite >= 40) return tooManyResponse();

        // The request is saved first. Mail below can never undo or lose it.
        const saved = await prisma.contactMessage.create({ data, select: { id: true } });

        const career = isCareerSubject(data.subject);
        if (!career) queueMetaLead(req, guarded.body, "contact", { email: data.email, phone: data.phone, fullName: data.fullName });
        const teamMail = career ? mailTemplates.careerTeam(data) : mailTemplates.contactTeam(data);
        notifyTeam(career && cv ? { ...teamMail, attachments: [cv] } : teamMail, saved.id);
        queueMail(data.email, career ? mailTemplates.careerApplicant(data) : mailTemplates.contactVisitor(data), saved.id);
        return NextResponse.json({ ok: true, saved: true });
    } catch (err) {
        console.error("contact submit failed", err);
        return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
    }
}
