"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from 'next-intl';
import { contactSchema, type ContactFormValues } from "@/lib/validations/contact";
import { useSpamTrap } from "@/components/forms/useSpamTrap";
import { createEventId, isRecordedSubmission, isSubmissionSuccess, trackLead, metaCapiFields } from "@/lib/analytics/lead";
import { CheckCircle, AlertCircle, Loader2, Send } from "lucide-react";
import "@/lib/home-fonts";
import { LegalNoticeLink } from '@/components/legal/LegalNoticeLink';

const fieldBase =
    "font-home-sans w-full rounded-home-md border border-home-border-strong bg-home-bg px-4 py-3 text-sm text-home-fg placeholder-home-text-muted outline-none transition focus:border-home-primary focus:ring-2 focus:ring-home-primary-soft";
const fieldError =
    "border-red-400/60 focus:border-red-400 focus:ring-red-100";
const labelBase = "font-home-sans mb-1.5 block text-xs font-medium uppercase tracking-wider text-home-text-muted";
const errorText = "font-home-sans mt-1.5 text-xs text-red-500";

// Zod issues carry translation keys under `forms.contact.errors` (see
// src/lib/validations/contact.ts) rather than display strings, so error
// copy stays locale-aware without duplicating messages in the schema.
function useErrorMessage() {
    const te = useTranslations('forms.contact.errors');
    return (key?: string) => (key ? te(key as Parameters<typeof te>[0]) : undefined);
}

export default function ContactFormDark() {
    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const t = useTranslations('forms.contact');
    const { trap, fields } = useSpamTrap();
    const errorMessage = useErrorMessage();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<ContactFormValues>({
        resolver: zodResolver(contactSchema),
    });

    const onSubmit = async (data: ContactFormValues) => {
        // A second submit while one is in flight (double click, Enter + click) is ignored; the
        // submit button is also disabled while loading.
        if (status === "loading") return;
        setStatus("loading");
        const eventId = createEventId();
        try {
            const res = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...data, ...fields(), ...metaCapiFields(eventId) }),
            });
            const body: unknown = await res.json().catch(() => null);
            // Success is the endpoint's contract (HTTP 200 and { ok: true }), not just a 2xx status.
            if (!isSubmissionSuccess(res.status, body)) throw new Error("contact submit rejected");
            // Conversion is recorded only now: never on click, validation errors or failed requests.
            // Spam silently dropped by the server answers { ok: true } without `saved`: shown as sent, not counted.
            if (isRecordedSubmission(res.status, body)) trackLead({ form_id: "contact", event_id: eventId });
            setStatus("success");
            reset();
        } catch {
            setStatus("error");
        }
    };

    if (status === "success") {
        return (
            <div className="flex flex-col items-center justify-center rounded-home-lg border border-home-border bg-home-surface px-8 py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-home-lg bg-home-primary-soft">
                    <CheckCircle className="h-8 w-8 text-home-fg" />
                </div>
                <h3 className="font-home-sans text-xl font-semibold text-home-fg">{t('successTitle')}</h3>
                <p className="font-home-sans mt-2 text-home-text-secondary">{t('successBody')}</p>
                <button
                    onClick={() => setStatus("idle")}
                    className="font-home-sans mt-6 rounded-home-full border border-home-border-strong bg-home-bg px-5 py-2.5 text-sm text-home-fg transition hover:bg-home-surface"
                >
                    {t('newMessage')}
                </button>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {trap}
            {status === "error" && (
                <div className="flex items-center gap-3 rounded-home-md border border-red-200 bg-red-50 px-4 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                    <p className="font-home-sans text-sm text-red-600">{t('error')}</p>
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <label htmlFor="fullName" className={labelBase}>{t('fullName')}</label>
                    <input
                        id="fullName"
                        placeholder={t('fullNamePlaceholder')}
                        className={`${fieldBase} ${errors.fullName ? fieldError : ""}`}
                        {...register("fullName")}
                    />
                    {errors.fullName && <p className={errorText}>{errorMessage(errors.fullName.message)}</p>}
                </div>
                <div>
                    <label htmlFor="email" className={labelBase}>{t('email')}</label>
                    <input
                        id="email"
                        type="email"
                        placeholder="ahmet@sirket.com"
                        className={`${fieldBase} ${errors.email ? fieldError : ""}`}
                        {...register("email")}
                    />
                    {errors.email && <p className={errorText}>{errorMessage(errors.email.message)}</p>}
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <label htmlFor="phone" className={labelBase}>{t('phone')}</label>
                    <input
                        id="phone"
                        placeholder="+90 500 000 00 00"
                        className={fieldBase}
                        {...register("phone")}
                    />
                </div>
                <div>
                    <label htmlFor="company" className={labelBase}>{t('company')}</label>
                    <input
                        id="company"
                        placeholder={t('companyPlaceholder')}
                        className={fieldBase}
                        {...register("company")}
                    />
                </div>
            </div>

            <div>
                <label htmlFor="subject" className={labelBase}>{t('subject')}</label>
                <input
                    id="subject"
                    placeholder={t('subjectPlaceholder')}
                    className={`${fieldBase} ${errors.subject ? fieldError : ""}`}
                    {...register("subject")}
                />
                {errors.subject && <p className={errorText}>{errorMessage(errors.subject.message)}</p>}
            </div>

            <div>
                <label htmlFor="message" className={labelBase}>{t('message')}</label>
                <textarea
                    id="message"
                    rows={5}
                    placeholder={t('messagePlaceholder')}
                    className={`${fieldBase} resize-none ${errors.message ? fieldError : ""}`}
                    {...register("message")}
                />
                {errors.message && <p className={errorText}>{errorMessage(errors.message.message)}</p>}
            </div>

            <button
                type="submit"
                disabled={status === "loading"}
                className="font-home-sans inline-flex w-full items-center justify-center gap-2 rounded-home-full bg-home-fg px-6 py-3.5 text-sm font-medium text-home-text-inverse transition hover:bg-home-primary hover:text-home-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
            >
                {status === "loading" ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t('sending')}
                    </>
                ) : (
                    <>
                        <Send className="h-4 w-4" />
                        {t('submit')}
                    </>
                )}
            </button>
            <LegalNoticeLink className="text-home-text-muted" />
        </form>
    );
}
