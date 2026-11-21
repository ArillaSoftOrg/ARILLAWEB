import { NextResponse } from 'next/server';
import { inspectSubmission, logSpam } from '@/lib/spam-guard';

/** Same shape the visitor sees for a successful submission, so dropped bots learn nothing. */
export const FAKE_SUCCESS = { ok: true } as const;

export const WINDOW_1H = 60 * 60_000;
export const WINDOW_10M = 10 * 60_000;

/** Answer for the database-backed flood limits (same visitor / whole site). */
export function tooManyResponse(): NextResponse {
  return NextResponse.json(
    { error: 'Çok fazla istek gönderdiniz. Lütfen biraz sonra tekrar deneyin.' },
    { status: 429 },
  );
}

/**
 * Reads and screens a form POST: JSON parse, honeypot, fill-time check.
 * Returns either the cleaned body (anti-spam fields removed) or a ready response to return.
 * A dropped submission (bot) gets the normal success answer and is never saved or mailed.
 */
export async function guardedBody(
  req: Request,
  route: string,
): Promise<{ body: Record<string, unknown> } | { response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { response: NextResponse.json({ error: 'Geçersiz veri' }, { status: 400 }) };
  }

  const verdict = inspectSubmission(raw);
  if (verdict.action === 'reject') {
    logSpam(route, verdict);
    return { response: NextResponse.json({ error: 'Geçersiz veri' }, { status: 400 }) };
  }
  if (verdict.action === 'drop') {
    logSpam(route, verdict);
    return { response: NextResponse.json(FAKE_SUCCESS) };
  }
  return { body: verdict.clean };
}

/** Silent success for a submission that looks like link spam. */
export function dropLinkSpam(route: string): NextResponse {
  logSpam(route, { action: 'drop', reason: 'links' });
  return NextResponse.json(FAKE_SUCCESS);
}
