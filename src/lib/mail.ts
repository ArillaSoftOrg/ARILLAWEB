import { after } from 'next/server';
import { COMPANY_CONTACT } from '@/lib/constants/company';

/**
 * Transactional e-mail through Resend's HTTP API (no SDK dependency).
 *
 * Env:
 *  - RESEND_API_KEY  required to actually send; without it mails are skipped and logged.
 *  - MAIL_FROM       verified sender, e.g. "Arillasoft <no-reply@arillasoft.com>".
 *  - NOTIFY_EMAIL    where team notifications go (defaults to the company address).
 *
 * Sending never throws: a form submission must succeed even when mail is down.
 */

type MailInput = {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Strip CR/LF so user input can never inject extra headers into a subject line. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
}

async function deliver(input: MailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !from) {
    console.warn('[mail] RESEND_API_KEY / MAIL_FROM not set, skipping:', oneLine(input.subject));
    return;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: oneLine(input.subject),
        text: input.text,
        html: input.html,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error('[mail] send failed', res.status, await res.text().catch(() => ''));
  } catch (err) {
    console.error('[mail] send error', err);
  }
}

/** Queue a mail to run after the response is sent. */
export function queueMail(input: MailInput): void {
  after(() => deliver(input));
}

export type MailRow = { label: string; value?: string | null };

function layout(title: string, intro: string | null, rows: MailRow[], footer: string) {
  const filled = rows.filter((r) => r.value && r.value.trim());
  const rowsHtml = filled
    .map(
      (r) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#60605C;vertical-align:top;white-space:nowrap">${escapeHtml(r.label)}</td>` +
        `<td style="padding:6px 0;color:#101010;white-space:pre-wrap">${escapeHtml(r.value as string)}</td></tr>`
    )
    .join('');
  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#101010">` +
    `<div style="height:4px;background:#C7F36B;border-radius:2px;margin-bottom:20px"></div>` +
    `<h1 style="font-size:20px;margin:0 0 12px">${escapeHtml(title)}</h1>` +
    (intro ? `<p style="margin:0 0 16px;line-height:1.5">${escapeHtml(intro)}</p>` : '') +
    (rowsHtml ? `<table style="border-collapse:collapse;font-size:14px">${rowsHtml}</table>` : '') +
    `<p style="margin:24px 0 0;font-size:12px;color:#858580">${escapeHtml(footer)}</p></div>`;
  const text =
    `${title}\n\n` +
    (intro ? `${intro}\n\n` : '') +
    filled.map((r) => `${r.label}: ${r.value}`).join('\n') +
    `\n\n${footer}`;
  return { html, text };
}

/** Notify the Arillasoft team about a new submission. Reply-To is the visitor so "Reply" just works. */
export function notifyTeam(opts: { subject: string; title: string; rows: MailRow[]; replyTo?: string }): void {
  const to = process.env.NOTIFY_EMAIL || COMPANY_CONTACT.email;
  const { html, text } = layout(
    opts.title,
    null,
    opts.rows,
    'Arillasoft web sitesi otomatik bildirimi. Kayıt admin panelinde de görünür.'
  );
  queueMail({ to, subject: opts.subject, text, html, replyTo: opts.replyTo });
}

/** Confirmation to the visitor. Only call when the visitor supplied an address. */
export function confirmToVisitor(opts: {
  to: string;
  subject: string;
  title: string;
  intro: string;
  rows?: MailRow[];
}): void {
  const { html, text } = layout(
    opts.title,
    opts.intro,
    opts.rows ?? [],
    `Arillasoft · ${COMPANY_CONTACT.location} · ${COMPANY_CONTACT.email} · ${COMPANY_CONTACT.phoneDisplay}. Bu e-postayı siz talep etmediyseniz yok sayabilirsiniz.`
  );
  queueMail({ to: opts.to, subject: opts.subject, text, html, replyTo: COMPANY_CONTACT.email });
}
