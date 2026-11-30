'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useCookieConsentContext } from './CookieConsentProvider';
import {
  clearGoogleTrackingCookies,
  isAnalyticsEnvironment,
  isMarketingCookie,
  isGoogleAnalyticsCookie,
  loadGtm,
  needsReloadAfterWithdrawal,
  pushVirtualPageView,
  recordRoute,
  resolveInternalTraffic,
  shouldLoadGtm,
  updateGtmConsent,
  type ConsentChoices,
} from '@/lib/analytics/gtm';
import { contactMethodFromHref, pushContactClick } from '@/lib/analytics/lead';

/**
 * Loads consent-gated third-party scripts (currently Google Tag Manager).
 *
 * AdSense is intentionally NOT handled here: its consent is owned by Google's
 * CMP (AdSense > Privacy & messaging), see src/app/[locale]/(public)/layout.tsx.
 *
 * GTM is only injected in production on arillasoft.com hosts, and only once the
 * visitor has granted analytics and/or marketing. Later preference changes are
 * forwarded as Consent Mode v2 updates.
 */
export function ConsentedScripts() {
  const { isMounted, consentRecord } = useCookieConsentContext();
  const { hasDecided } = consentRecord;
  const { functional, analytics, marketing } = consentRecord.categories;
  const previous = useRef({ analytics: false, marketing: false });
  const pathname = usePathname();

  // App Router navigations do not reload the page, so the Google tag's own
  // page_view only covers the first view. Each later route change is announced
  // once as `virtual_page_view` (no-op until GTM is on the page, i.e. before consent).
  // The route is remembered on `window` so it survives any remount of this
  // component (see recordRoute).
  useEffect(() => {
    if (!isMounted) return;
    const w = window as unknown as Parameters<typeof pushVirtualPageView>[0];
    const prev = recordRoute(w, { path: pathname, href: window.location.href });
    if (!prev) return;

    // Let the new route commit its <title> before reading it.
    window.setTimeout(() => {
      pushVirtualPageView(w, {
        page_path: window.location.pathname,
        page_location: window.location.href,
        page_title: document.title,
        page_referrer: prev.href,
      });
    }, 0);
  }, [isMounted, pathname]);

  // WhatsApp / phone / e-mail link clicks, observed once at document level so every link on the
  // site is covered without touching each component. No-op until GTM is on the page.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!target) return;
      const method = contactMethodFromHref(target.getAttribute('href'));
      if (!method) return;
      pushContactClick(window as unknown as Parameters<typeof pushContactClick>[0], {
        contact_method: method,
        placement: target.closest('[data-campaign-banner]')
          ? 'campaign_banner'
          : target.closest('footer')
            ? 'footer'
            : 'page',
      });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    if (!isMounted || !hasDecided) return;
    if (!isAnalyticsEnvironment(process.env.NODE_ENV, window.location.hostname)) return;
    // Team browsers (?internal=1) never load GTM, so they cannot reach GA4 / Ads / Meta at all.
    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
    } catch {
      /* storage blocked: treated as a normal visitor */
    }
    if (resolveInternalTraffic(window.location.search, storage)) return;

    const choices: ConsentChoices = { functional, analytics, marketing };
    const w = window as unknown as Parameters<typeof loadGtm>[0];
    const doc = document as unknown as Parameters<typeof loadGtm>[1];

    if (shouldLoadGtm(choices)) {
      // First load: pushes default(denied) + update(choices) before gtm.js is requested.
      const loadedNow = loadGtm(w, doc, choices);
      // Already loaded earlier in this page view: forward the changed choices.
      if (!loadedNow) updateGtmConsent(w, choices);
    } else {
      // Nothing optional is granted. If GTM was loaded earlier in this page view
      // (visitor withdrew consent), tell it; otherwise leave the page untouched.
      updateGtmConsent(w, choices);
    }

    // Withdrawing consent: remove the matching Google cookies, then reload so no
    // active tag (in-memory GTM state, non-Google tags) can send further events.
    // After the reload GTM is only loaded again if some category is still granted,
    // and GA4 stays disabled unless analytics is granted.
    const write = (c: string) => {
      document.cookie = c;
    };
    if (previous.current.analytics && !analytics) {
      clearGoogleTrackingCookies(document.cookie, window.location.hostname, write, isGoogleAnalyticsCookie);
    }
    if (previous.current.marketing && !marketing) {
      clearGoogleTrackingCookies(document.cookie, window.location.hostname, write, isMarketingCookie);
    }
    const reload = needsReloadAfterWithdrawal(previous.current, { analytics, marketing });
    previous.current = { analytics, marketing };
    if (reload) window.location.reload();
  }, [isMounted, hasDecided, functional, analytics, marketing]);

  return null;
}
