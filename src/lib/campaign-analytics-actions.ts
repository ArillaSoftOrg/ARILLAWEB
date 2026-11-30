'use server';

/**
 * Campaign banner analytics for the admin panel, read from the GA4 Data API (server-side only).
 *
 * Configuration (Vercel env, never exposed to the browser):
 *   GA4_PROPERTY_ID            numeric GA4 property id (Admin > Property details), NOT the G- id
 *   GA4_SERVICE_ACCOUNT_JSON   full service-account key JSON, or instead:
 *   GA4_CLIENT_EMAIL + GA4_PRIVATE_KEY
 * The service account needs the "Viewer" role on the GA4 property.
 *
 * Event-scoped custom dimension required in GA4: `banner_campaign_id` (see docs/analytics-gtm.md).
 * Nothing here estimates or invents numbers: when data is missing the caller gets a status, and
 * "no rows" is reported separately from a real zero.
 */

import { importPKCS8, SignJWT } from 'jose';
import { assertAdmin } from '@/lib/admin-guard';

export type CampaignMetrics = {
  impressions: number;
  /** Users with at least one impression; null when GA4 returned no user count. */
  uniqueUsers: number | null;
  bannerClicks: number;
  ctaClicks: number;
  dismissals: number;
  /** generate_lead events credited to this campaign (successful, stored form submissions only). */
  leads: number;
};

export type CampaignAnalyticsRange = 7 | 28 | 90;

export type CampaignAnalyticsResult =
  | { status: 'not_configured'; missing: string[] }
  | { status: 'auth_error'; message: string }
  | { status: 'setup_required'; message: string }
  | { status: 'error'; message: string }
  | {
      status: 'ok';
      rangeDays: CampaignAnalyticsRange;
      /** false = GA4 has no banner event at all for this campaign in the range (not the same as zero). */
      hasData: boolean;
      totals: CampaignMetrics;
      byDevice: { device: string; metrics: CampaignMetrics }[];
      fetchedAt: string;
    };

const EVENTS = {
  impression: 'campaign_banner_impression',
  click: 'campaign_banner_click',
  cta: 'campaign_banner_cta_click',
  dismiss: 'campaign_banner_dismiss',
  lead: 'generate_lead',
} as const;

const CAMPAIGN_DIMENSION = 'customEvent:banner_campaign_id';
const CACHE_TTL_MS = 5 * 60 * 1000;

type Credentials = { clientEmail: string; privateKey: string; propertyId: string };

function readCredentials(): { creds: Credentials } | { missing: string[] } {
  const propertyId = process.env.GA4_PROPERTY_ID?.trim();
  let clientEmail = process.env.GA4_CLIENT_EMAIL?.trim();
  let privateKey = process.env.GA4_PRIVATE_KEY;
  const json = process.env.GA4_SERVICE_ACCOUNT_JSON;
  if (json && (!clientEmail || !privateKey)) {
    try {
      const parsed = JSON.parse(json) as { client_email?: string; private_key?: string };
      clientEmail ||= parsed.client_email;
      privateKey ||= parsed.private_key;
    } catch {
      /* reported as missing below */
    }
  }
  const missing: string[] = [];
  if (!propertyId || !/^\d+$/.test(propertyId)) missing.push('GA4_PROPERTY_ID');
  if (!clientEmail || !privateKey) missing.push('GA4_SERVICE_ACCOUNT_JSON (veya GA4_CLIENT_EMAIL + GA4_PRIVATE_KEY)');
  if (missing.length) return { missing };
  return { creds: { clientEmail: clientEmail!, privateKey: privateKey!.replace(/\\n/g, '\n'), propertyId: propertyId! } };
}

let tokenCache: { token: string; exp: number } | null = null;

async function getAccessToken(c: Credentials): Promise<string> {
  if (tokenCache && tokenCache.exp - 60_000 > Date.now()) return tokenCache.token;
  const key = await importPKCS8(c.privateKey, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/analytics.readonly' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(c.clientEmail)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    cache: 'no-store',
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!res.ok || !body.access_token) throw new AuthError(body.error_description || `Token alınamadı (HTTP ${res.status})`);
  tokenCache = { token: body.access_token, exp: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return body.access_token;
}

class AuthError extends Error {}
class SetupError extends Error {}

type ReportRow = { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] };
type Report = { rows?: ReportRow[] };

const emptyMetrics = (): CampaignMetrics => ({
  impressions: 0,
  uniqueUsers: null,
  bannerClicks: 0,
  ctaClicks: 0,
  dismissals: 0,
  leads: 0,
});

function addEvent(m: CampaignMetrics, eventName: string, count: number) {
  if (eventName === EVENTS.impression) m.impressions += count;
  else if (eventName === EVENTS.click) m.bannerClicks += count;
  else if (eventName === EVENTS.cta) m.ctaClicks += count;
  else if (eventName === EVENTS.dismiss) m.dismissals += count;
  else if (eventName === EVENTS.lead) m.leads += count;
}

const cache = new Map<string, { at: number; value: CampaignAnalyticsResult }>();

export async function getCampaignAnalytics(campaignId: string, rangeDays: CampaignAnalyticsRange = 28): Promise<CampaignAnalyticsResult> {
  await assertAdmin();
  if (!/^[a-z0-9]{10,40}$/i.test(campaignId)) return { status: 'error', message: 'Geçersiz kampanya kimliği' };
  const days = ([7, 28, 90] as const).includes(rangeDays) ? rangeDays : 28;

  const cfg = readCredentials();
  if ('missing' in cfg) return { status: 'not_configured', missing: cfg.missing };

  const cacheKey = `${campaignId}:${days}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;

  try {
    const token = await getAccessToken(cfg.creds);
    const campaignFilter = {
      filter: { fieldName: CAMPAIGN_DIMENSION, stringFilter: { matchType: 'EXACT', value: campaignId } },
    };
    const eventIs = (values: string[]) => ({
      filter: { fieldName: 'eventName', inListFilter: { values } },
    });
    const dateRanges = [{ startDate: `${days - 1}daysAgo`, endDate: 'today' }];
    const requests = [
      {
        dateRanges,
        dimensions: [{ name: 'eventName' }, { name: 'deviceCategory' }],
        metrics: [{ name: 'eventCount' }],
        dimensionFilter: { andGroup: { expressions: [campaignFilter, eventIs(Object.values(EVENTS))] } },
        limit: 100,
      },
      {
        dateRanges,
        dimensions: [{ name: 'deviceCategory' }],
        metrics: [{ name: 'totalUsers' }],
        dimensionFilter: { andGroup: { expressions: [campaignFilter, eventIs([EVENTS.impression])] } },
        limit: 20,
      },
      {
        dateRanges,
        metrics: [{ name: 'totalUsers' }],
        dimensionFilter: { andGroup: { expressions: [campaignFilter, eventIs([EVENTS.impression])] } },
      },
    ];

    const res = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${cfg.creds.propertyId}:batchRunReports`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests }),
        cache: 'no-store',
      },
    );
    const body = (await res.json().catch(() => ({}))) as { reports?: Report[]; error?: { message?: string; status?: string } };
    if (!res.ok) {
      const msg = body.error?.message ?? `HTTP ${res.status}`;
      if (res.status === 401 || res.status === 403) throw new AuthError(msg);
      if (res.status === 400 && /banner_campaign_id|customEvent|not a valid dimension/i.test(msg)) throw new SetupError(msg);
      throw new Error(msg);
    }

    const [events, usersByDevice, usersTotal] = body.reports ?? [];
    const totals = emptyMetrics();
    const devices = new Map<string, CampaignMetrics>();
    const device = (name: string) => {
      const key = name || 'unknown';
      if (!devices.has(key)) devices.set(key, emptyMetrics());
      return devices.get(key)!;
    };

    for (const row of events?.rows ?? []) {
      const eventName = row.dimensionValues?.[0]?.value ?? '';
      const dev = row.dimensionValues?.[1]?.value ?? '';
      const count = Number(row.metricValues?.[0]?.value ?? 0);
      addEvent(totals, eventName, count);
      addEvent(device(dev), eventName, count);
    }
    for (const row of usersByDevice?.rows ?? []) {
      device(row.dimensionValues?.[0]?.value ?? '').uniqueUsers = Number(row.metricValues?.[0]?.value ?? 0);
    }
    const totalUsersRow = usersTotal?.rows?.[0];
    if (totalUsersRow) totals.uniqueUsers = Number(totalUsersRow.metricValues?.[0]?.value ?? 0);

    const value: CampaignAnalyticsResult = {
      status: 'ok',
      rangeDays: days,
      hasData: (events?.rows?.length ?? 0) > 0,
      totals,
      byDevice: Array.from(devices, ([d, metrics]) => ({ device: d, metrics })).sort((a, b) => b.metrics.impressions - a.metrics.impressions),
      fetchedAt: new Date().toISOString(),
    };
    cache.set(cacheKey, { at: Date.now(), value });
    return value;
  } catch (error) {
    if (error instanceof AuthError) {
      tokenCache = null;
      return { status: 'auth_error', message: error.message };
    }
    if (error instanceof SetupError) {
      return {
        status: 'setup_required',
        message:
          'GA4 mülkünde "banner_campaign_id" olay kapsamlı özel boyutu tanımlı değil. Yönetici > Özel tanımlar bölümünden ekleyin (veri, tanımdan sonra akmaya başlar).',
      };
    }
    console.error('[campaign-analytics] GA4 request failed', error);
    return { status: 'error', message: (error as Error)?.message ?? 'Bilinmeyen hata' };
  }
}
