/**
 * Meta Conversions API (server side) for the `Lead` event.
 *
 * Contract (see docs/analytics-gtm.md, "Meta Conversions API"):
 *  - The browser adds a `meta_capi` object to a form POST ONLY when GTM is on the page and the
 *    visitor granted the marketing category (see `metaCapiFields` in ./lead.ts). Without it the
 *    server sends nothing to Meta.
 *  - The server sends the event only after the submission was STORED (same rule as the browser
 *    `generate_lead`), and after the response (`after()`), so Meta can never slow down or break
 *    a form.
 *  - `event_id` is the same id the browser Pixel `Lead` tag uses (`{{DLV event_id}}`), so Meta
 *    deduplicates the browser and the server event into one conversion.
 *  - Contact data (e-mail, phone, first/last name) is normalised and SHA-256 hashed here; plain
 *    values never leave the server. IP and user agent are sent as Meta requires them unhashed.
 *
 * Pure functions only (no Next.js import), so this file can be unit-tested directly.
 */
import { createHash } from 'node:crypto';

export const META_CAPI_FIELD = 'meta_capi';
export const META_PIXEL_ID = '2302537390311548';
export const META_GRAPH_VERSION = 'v23.0';

export type MetaCapiContext = {
  event_id: string;
  source_url: string;
  fbp?: string;
  fbc?: string;
};

export type MetaLeadUser = {
  email?: string | null;
  phone?: string | null;
  fullName?: string | null;
};

export type MetaRequestInfo = {
  ip?: string | null;
  userAgent?: string | null;
};

const EVENT_ID_RE = /^[A-Za-z0-9-]{8,64}$/;
const FBP_RE = /^fb\.\d\.\d{10,16}\.\d{1,25}$/;
const FBC_RE = /^fb\.\d\.\d{10,16}\.[A-Za-z0-9_.-]{1,400}$/;
const SOURCE_URL_RE = /^https:\/\/(www\.)?arillasoft\.com(\/[^\s]*)?$/;

/**
 * Validates the browser-supplied context. Anything unexpected (wrong type, foreign URL, malformed
 * cookie values) yields null, and then nothing is sent to Meta.
 */
export function parseMetaCapiContext(raw: unknown): MetaCapiContext | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.event_id !== 'string' || !EVENT_ID_RE.test(r.event_id)) return null;
  if (typeof r.source_url !== 'string' || r.source_url.length > 500 || !SOURCE_URL_RE.test(r.source_url)) return null;
  const ctx: MetaCapiContext = { event_id: r.event_id, source_url: r.source_url };
  if (typeof r.fbp === 'string' && FBP_RE.test(r.fbp)) ctx.fbp = r.fbp;
  if (typeof r.fbc === 'string' && FBC_RE.test(r.fbc)) ctx.fbc = r.fbc;
  return ctx;
}

export function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function normalizeEmail(email: string | null | undefined): string | null {
  const v = (email ?? '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
}

/**
 * Digits only, with country code (Meta format). Turkish numbers written locally
 * (0532..., 532...) get the 90 prefix; anything else is kept as typed if it looks international.
 */
export function normalizePhone(phone: string | null | undefined): string | null {
  let d = (phone ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('05')) d = `90${d.slice(1)}`;
  else if (d.length === 10 && d.startsWith('5')) d = `90${d}`;
  return d.length >= 10 && d.length <= 15 ? d : null;
}

/** Lowercase (Turkish rules), letters only. Returns [first, last]; last is null for one word. */
export function normalizeName(fullName: string | null | undefined): [string | null, string | null] {
  const words = (fullName ?? '')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFC')
    .replace(/[^\p{L}\s]/gu, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [null, null];
  if (words.length === 1) return [words[0], null];
  return [words[0], words[words.length - 1]];
}

/** Builds the Conversions API request body (without the access token). */
export function buildLeadPayload(
  ctx: MetaCapiContext,
  user: MetaLeadUser,
  req: MetaRequestInfo,
  formId: string,
  nowMs: number = Date.now(),
): { data: Record<string, unknown>[] } {
  const userData: Record<string, unknown> = {};
  const email = normalizeEmail(user.email);
  const phone = normalizePhone(user.phone);
  const [fn, ln] = normalizeName(user.fullName);
  if (email) userData.em = [sha256(email)];
  if (phone) userData.ph = [sha256(phone)];
  if (fn) userData.fn = [sha256(fn)];
  if (ln) userData.ln = [sha256(ln)];
  userData.country = [sha256('tr')];
  if (req.ip && req.ip !== 'unknown') userData.client_ip_address = req.ip;
  if (req.userAgent) userData.client_user_agent = req.userAgent.slice(0, 512);
  if (ctx.fbp) userData.fbp = ctx.fbp;
  if (ctx.fbc) userData.fbc = ctx.fbc;

  return {
    data: [
      {
        event_name: 'Lead',
        event_time: Math.floor(nowMs / 1000),
        event_id: ctx.event_id,
        action_source: 'website',
        event_source_url: ctx.source_url,
        user_data: userData,
        custom_data: { form_id: formId },
      },
    ],
  };
}
