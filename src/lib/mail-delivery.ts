/**
 * Resend delivery with retries. No Next, Prisma or alias imports, so it can be unit-tested with a
 * fake fetch. src/lib/mail.ts wires it to the real environment.
 *
 * Guarantees:
 *  - Never throws. A failed notification must never affect the saved customer request.
 *  - Retries network errors, timeouts, HTTP 429 and 5xx (max 3 attempts, short backoff).
 *    Other 4xx answers (bad key, bad sender, bad address) are not retried.
 *  - Every attempt carries the same Idempotency-Key, so a retry can never deliver a duplicate.
 *  - Logs only a reference id, audience, status and Resend's error *name*. Never the recipient,
 *    subject, body, API key or Resend's free-text message (which may echo the address).
 */

export type DeliverableMail = {
  audience: 'team' | 'visitor' | 'applicant';
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  /** Base64 file attachments (Resend `attachments`). */
  attachments?: { filename: string; content: string }[];
};

export type DeliveryConfig = {
  apiKey: string;
  from: string;
};

export type DeliveryResult =
  | { ok: true; attempts: number }
  | { ok: false; attempts: number; status: number | 'network'; error: string };

export type DeliveryDeps = {
  fetchImpl: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  log: (message: string, details: Record<string, unknown>) => void;
  idempotencyKey: string;
};

export const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [400, 1500];

/** Strip CR/LF so user input can never inject extra headers into a subject line. */
export function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
}

function isRetryable(status: number): boolean {
  return status === 429 || status >= 500;
}

async function errorName(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { name?: unknown };
    return typeof body.name === 'string' ? body.name.slice(0, 60) : `http_${res.status}`;
  } catch {
    return `http_${res.status}`;
  }
}

export async function sendWithRetry(
  config: DeliveryConfig,
  to: string,
  mail: DeliverableMail,
  ref: string | undefined,
  deps: DeliveryDeps,
): Promise<DeliveryResult> {
  let last: DeliveryResult = { ok: false, attempts: 0, status: 'network', error: 'not_attempted' };

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await deps.fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': deps.idempotencyKey,
        },
        body: JSON.stringify({
          from: config.from,
          to: [to],
          subject: oneLine(mail.subject),
          text: mail.text,
          html: mail.html,
          ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
          ...(mail.attachments?.length ? { attachments: mail.attachments } : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (res.ok) return { ok: true, attempts: attempt };

      last = { ok: false, attempts: attempt, status: res.status, error: await errorName(res) };
      if (!isRetryable(res.status)) break;
    } catch {
      last = { ok: false, attempts: attempt, status: 'network', error: 'network_or_timeout' };
    }

    if (attempt < MAX_ATTEMPTS) await deps.sleep(BACKOFF_MS[attempt - 1] ?? 1500);
  }

  if (!last.ok) {
    deps.log('[mail] delivery failed', {
      ref: ref ?? null,
      audience: mail.audience,
      attempts: last.attempts,
      status: last.status,
      error: last.error,
    });
  }
  return last;
}
