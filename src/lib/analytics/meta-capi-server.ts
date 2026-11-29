import { after } from 'next/server';
import { clientIp } from '@/lib/rate-limit';
import {
  META_CAPI_FIELD,
  META_GRAPH_VERSION,
  META_PIXEL_ID,
  buildLeadPayload,
  parseMetaCapiContext,
  type MetaLeadUser,
} from './meta-capi';

/**
 * Queues a server-side `Lead` for Meta after the response. Call it only once the submission is
 * stored. Silently does nothing when:
 *  - the browser did not send a valid `meta_capi` context (no marketing consent, GTM not loaded,
 *    team browser, preview host),
 *  - `META_CAPI_ACCESS_TOKEN` is not configured,
 *  - this is not the production deployment.
 * Errors are logged without any personal data and never reach the visitor.
 */
export function queueMetaLead(req: Request, body: Record<string, unknown>, formId: string, user: MetaLeadUser): void {
  // Called after the submission is stored: nothing in here may turn that into an error response.
  try {
    prepareAndQueue(req, body, formId, user);
  } catch (e) {
    console.error('meta capi lead skipped', e instanceof Error ? e.name : 'error');
  }
}

function prepareAndQueue(req: Request, body: Record<string, unknown>, formId: string, user: MetaLeadUser): void {
  const ctx = parseMetaCapiContext(body[META_CAPI_FIELD]);
  if (!ctx) return;
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!token) return;
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return;

  const pixelId = process.env.META_PIXEL_ID || META_PIXEL_ID;
  const payload = buildLeadPayload(
    ctx,
    user,
    { ip: clientIp(req.headers), userAgent: req.headers.get('user-agent') },
    formId,
  );
  const testCode = process.env.META_CAPI_TEST_EVENT_CODE;

  after(async () => {
    try {
      const res = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pixelId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, ...(testCode ? { test_event_code: testCode } : {}), access_token: token }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: { message?: string; code?: number } } | null;
        console.error('meta capi lead rejected', res.status, err?.error?.code, err?.error?.message);
      }
    } catch (e) {
      console.error('meta capi lead failed', e instanceof Error ? e.name : 'error');
    }
  });
}
