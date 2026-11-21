import { after } from 'next/server';
import { prisma } from '@/lib/prisma';
import type { BuiltMail } from '@/lib/mail-templates';
import { oneLine, sendWithRetry } from '@/lib/mail-delivery';

/**
 * Transactional e-mail through Resend's HTTP API (no SDK dependency).
 *
 * Env:
 *  - RESEND_API_KEY  required to actually send.
 *  - MAIL_FROM       verified sender, e.g. "Arillasoft <no-reply@arillasoft.com>".
 *  - NOTIFY_EMAIL    where team notifications go (defaults to the company address).
 *
 * Three admin-controlled switches (Admin → E-posta Ayarları, table MailSetting), all OFF by default:
 *  - teamNotifications     : mails to Arillasoft about new submissions.
 *  - visitorConfirmations  : confirmation mails to people who used a contact / quote / appointment /
 *                            design / newsletter form.
 *  - applicantConfirmations: confirmation mails to job applicants (separate from the above).
 * If the switches cannot be read (e.g. the table does not exist yet) everything stays off.
 *
 * Reliability contract:
 *  - The customer request is saved to the database BEFORE any mail is queued, and nothing in here
 *    can throw into the route: a mail problem never turns a saved request into an error or loses it.
 *  - Delivery retries transient failures and uses an idempotency key (see mail-delivery.ts).
 *  - Failures are logged with a reference id only (no address, subject, body or key).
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

export function mailIsConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

async function deliver(to: string, mail: BuiltMail, ref?: string): Promise<void> {
  try {
    const switches = await getMailSwitches();
    if (!switches[mail.audience]) {
      console.info(`[mail] ${mail.audience} mails are switched off, not sending`, { ref: ref ?? null });
      return;
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.MAIL_FROM;
    if (!apiKey || !from) {
      console.error('[mail] RESEND_API_KEY / MAIL_FROM not set, mail not sent', {
        ref: ref ?? null,
        audience: mail.audience,
      });
      return;
    }

    await sendWithRetry({ apiKey, from }, to, mail, ref, {
      fetchImpl: fetch,
      sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      log: (message, details) => console.error(message, details),
      // One key per (record, audience): retries can never deliver a duplicate.
      idempotencyKey: `${ref ?? crypto.randomUUID()}:${mail.audience}`.slice(0, 256),
    });
  } catch (err) {
    // Last line of defence: nothing here may surface to the visitor.
    console.error('[mail] unexpected error', { ref: ref ?? null, audience: mail.audience, name: (err as Error)?.name });
  }
}

/**
 * Queue a built mail; it is sent (or dropped, if its switch is off) after the response has been
 * returned. `ref` is the saved record's id, used only to correlate log lines.
 * Never throws, even when called outside a request scope.
 */
export function queueMail(to: string, mail: BuiltMail, ref?: string): void {
  try {
    after(() => deliver(to, mail, ref));
  } catch (err) {
    console.error('[mail] could not schedule mail', { ref: ref ?? null, name: (err as Error)?.name });
  }
}

/** Team notification: goes to NOTIFY_EMAIL (falls back to the company address). */
export function notifyTeam(mail: BuiltMail, ref?: string): void {
  queueMail(process.env.NOTIFY_EMAIL || 'arillasoft@gmail.com', mail, ref);
}


