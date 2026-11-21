/**
 * Server-side anti-spam checks shared by every public form endpoint.
 *
 * Layers (cheapest first):
 *  1. In-memory per-IP limiter (src/lib/rate-limit.ts), per route.
 *  2. This module: honeypot, fill-time check, link-spam heuristic.
 *  3. Database-backed limits in each route (same e-mail / global flood). Those survive across
 *     serverless instances because they count rows that were really saved.
 *
 * The form fields are added by the client hook in src/components/forms/useSpamTrap.tsx.
 * A visitor never sees them. Bots that post straight to the API omit the timing field and are
 * rejected; bots that fill every input fill the honeypot and are dropped silently (they get a
 * normal success answer so they do not adapt).
 *
 * No React, Next or alias imports, so it can be unit-tested directly.
 */

export const HONEYPOT_FIELD = 'website_url';
export const TIMING_FIELD = 'form_started_at';

/** A human needs more than this to fill any of the forms. */
export const MIN_FILL_MS = 2500;
/** Clock skew tolerance for a start time that lies in the future. */
const FUTURE_SKEW_MS = 60_000;

export type SpamVerdict =
  /** Process normally. `clean` is the body without the anti-spam fields. */
  | { action: 'allow'; clean: Record<string, unknown> }
  /** Pretend success, save nothing, notify nobody. */
  | { action: 'drop'; reason: 'honeypot' | 'too_fast' | 'links' }
  /** Not a submission from our forms: answer 400. */
  | { action: 'reject'; reason: 'not_object' | 'timing_missing' | 'timing_invalid' };

export function inspectSubmission(body: unknown, now: number = Date.now()): SpamVerdict {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { action: 'reject', reason: 'not_object' };
  }

  const { [HONEYPOT_FIELD]: honeypot, [TIMING_FIELD]: startedAt, ...clean } = body as Record<string, unknown>;

  if (typeof honeypot === 'string' ? honeypot.trim() !== '' : honeypot !== undefined && honeypot !== null) {
    return { action: 'drop', reason: 'honeypot' };
  }

  if (startedAt === undefined || startedAt === null) return { action: 'reject', reason: 'timing_missing' };
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt) || startedAt <= 0) {
    return { action: 'reject', reason: 'timing_invalid' };
  }
  const elapsed = now - startedAt;
  if (elapsed < -FUTURE_SKEW_MS) return { action: 'reject', reason: 'timing_invalid' };
  if (elapsed < MIN_FILL_MS) return { action: 'drop', reason: 'too_fast' };

  return { action: 'allow', clean };
}

const LINK_PATTERN = /(?:https?:\/\/|www\.)/gi;

/** Counts links in free text. Real enquiries rarely contain more than a couple. */
export function countLinks(text: string | null | undefined): number {
  if (!text) return 0;
  return (text.match(LINK_PATTERN) ?? []).length;
}

/** True when the combined free-text fields carry more links than `max` (default 3). */
export function looksLikeLinkSpam(fields: Array<string | null | undefined>, max = 3): boolean {
  return fields.reduce((sum, f) => sum + countLinks(f), 0) > max;
}

/**
 * Safe log line for a dropped or rejected submission: the route and the reason only.
 * Never the submitted values (personal data) and never the client address.
 */
export function logSpam(route: string, verdict: { action: string; reason: string }): void {
  console.warn(`[spam] ${route} ${verdict.action}: ${verdict.reason}`);
}
