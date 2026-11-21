import { after } from 'next/server';
import { prisma } from '@/lib/prisma';
import type { BuiltMail } from '@/lib/mail-templates';

/**
 * Transactional e-mail through Resend's HTTP API (no SDK dependency).
 *
 * Env:
 *  - RESEND_API_KEY  required to actually send.
 *  - MAIL_FROM       verified sender, e.g. "Arillasoft <no-reply@arillasoft.com>".
 *  - NOTIFY_EMAIL    where team notifications go (defaults to the company address).
 *
 * Two admin-controlled switches (Admin → E-posta, table MailSetting), both OFF by default:
 *  - teamNotifications     : mails to Arillasoft about new submissions.
 *  - visitorConfirmations  : confirmation mails to people who used a contact / quote / appointment /
 *                            design / newsletter form.
 *  - applicantConfirmations: confirmation mails to job applicants (separate from the above).
 * If the switches cannot be read (e.g. the table does not exist yet) everything stays off.
 *
 * Sending never throws: a form submission must succeed even when mail is down or switched off.
 */

export type MailSwitches = { team: boolean; visitor: boolean; applicant: boolean };

export async function getMailSwitches(): Promise<MailSwitches> {
  try {
    const row = await prisma.mailSetting.findFirst();
    return {
      team: row?.teamNotifications === true,
      visitor: row?.visitorConfirmations === true,
      applicant: row?.applicantConfirmations === true,
    };
  } catch (err) {
    console.error('[mail] could not read mail switches, treating as OFF', err);
    return { team: false, visitor: false, applicant: false };
  }
}

/** Strip CR/LF so user input can never inject extra headers into a subject line. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
}

export function mailIsConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

async function deliver(to: string, mail: BuiltMail): Promise<void> {
  const switches = await getMailSwitches();
  if (!switches[mail.audience]) {
    console.info(`[mail] ${mail.audience} mails are switched off, not sending:`, oneLine(mail.subject));
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !from) {
    console.warn('[mail] RESEND_API_KEY / MAIL_FROM not set, skipping:', oneLine(mail.subject));
    return;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        subject: oneLine(mail.subject),
        text: mail.text,
        html: mail.html,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error('[mail] send failed', res.status, await res.text().catch(() => ''));
  } catch (err) {
    console.error('[mail] send error', err);
  }
}

/** Queue a built mail; it is sent (or dropped, if its switch is off) after the response has been returned. */
export function queueMail(to: string, mail: BuiltMail): void {
  after(() => deliver(to, mail));
}

/** Team notification: goes to NOTIFY_EMAIL (falls back to the company address). */
export function notifyTeam(mail: BuiltMail): void {
  queueMail(process.env.NOTIFY_EMAIL || 'arillasoft@gmail.com', mail);
}
