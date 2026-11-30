'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useCookieConsentContext } from '@/components/cookie/CookieConsentProvider';
import CampaignBannerView, { type BannerLinkKind } from '@/components/campaign-banner/CampaignBannerView';
import {
  COUNTDOWN_PLACEHOLDER,
  computeCountdown,
  dismissKey,
  selectBestConfig,
  type AnnouncementConfig,
} from '@/lib/campaign-banner/model';
import {
  trackCampaignClick,
  trackCampaignDismiss,
  trackCampaignImpression,
  type CampaignEventPayload,
} from '@/lib/analytics/campaign';

type AnnouncementBarProps = {
  configs: AnnouncementConfig[];
  /**
   * Server time the config list was read (part of the cached data). The first render, on the
   * server AND during hydration, evaluates schedules at this instant so both produce identical
   * HTML; after mount the real client clock takes over.
   */
  snapshotAt: number;
};

const IMPRESSION_VISIBLE_MS = 1000;
const PLACEMENT = 'top_bar';

/** Per-tab page-view counter, so revisiting the same path later counts as a new page view. */
function pageViewKey(pathname: string): string {
  const w = window as unknown as { __arillaCampaignPv?: { path: string; seq: number } };
  const pv = w.__arillaCampaignPv;
  if (!pv || pv.path !== pathname) w.__arillaCampaignPv = { path: pathname, seq: (pv?.seq ?? 0) + 1 };
  return `${pathname}#${w.__arillaCampaignPv!.seq}`;
}

export default function AnnouncementBar({ configs, snapshotAt }: AnnouncementBarProps) {
  const pathname = usePathname() ?? '/';
  const locale = pathname.split('/')[1] === 'en' ? 'en' : 'tr';
  const { isMounted, consentRecord } = useCookieConsentContext();
  const functionalAllowed = consentRecord.categories.functional;
  const analyticsAllowed = consentRecord.categories.analytics || consentRecord.categories.marketing;

  /** null until mounted: SSR + hydration use snapshotAt (deterministic). */
  const [clientNow, setClientNow] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const [reducedMotion, setReducedMotion] = useState(false);
  const [shownAt, setShownAt] = useState<number | undefined>(undefined);
  const rootRef = useRef<HTMLDivElement>(null);

  const now = clientNow ?? snapshotAt;
  const config = selectBestConfig(configs, pathname, now);
  const isDismissed = config ? dismissed.has(dismissKey(config)) : false;
  const countdownState = config ? computeCountdown(config, now) : { display: null, hide: false };
  const visible = Boolean(config) && !isDismissed && !countdownState.hide;
  const countdown = config?.countdownEnabled
    ? clientNow === null
      ? COUNTDOWN_PLACEHOLDER
      : countdownState.display
    : null;

  // ── Mount: real clock, reduced motion ──────────────────────────────────────
  useEffect(() => {
    setClientNow(Date.now());
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // ── Clock: every second with a countdown, otherwise every 30 s for start/end times ─
  const needsSecondTick = Boolean(config?.countdownEnabled);
  useEffect(() => {
    if (clientNow === null) return;
    const id = window.setInterval(() => setClientNow(Date.now()), needsSecondTick ? 1000 : 30_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientNow === null, needsSecondTick]);

  // ── Dismissals remembered for the tab (only with functional consent, as in V1) ─
  useEffect(() => {
    if (!isMounted || !functionalAllowed) return;
    try {
      const keys = configs.map(dismissKey).filter((k) => sessionStorage.getItem(k));
      if (keys.length) setDismissed((prev) => new Set([...prev, ...keys]));
    } catch {
      /* storage blocked */
    }
  }, [isMounted, functionalAllowed, configs]);

  // ── When the banner became visible (used to ignore accidental early clicks) ─
  const visibleId = visible && config ? `${config.id}:${config.version}` : null;
  useEffect(() => {
    setShownAt(visibleId ? Date.now() : undefined);
  }, [visibleId]);

  const payload = useCallback(
    (cfg: AnnouncementConfig, cta_type?: string): CampaignEventPayload => ({
      campaign_id: cfg.id,
      campaign_name: cfg.name,
      campaign_version: cfg.version,
      ...(cta_type ? { cta_type } : {}),
      page_path: window.location.pathname,
      placement: PLACEMENT,
    }),
    [],
  );

  // ── Impression: ≥50% on screen for 1 s while the tab is visible, once per page view ─
  useEffect(() => {
    if (!visibleId || !config || !rootRef.current || !isMounted || !analyticsAllowed) return;
    // Observe the fixed banner itself (the wrapper div has no box of its own).
    const el = rootRef.current.querySelector('[data-campaign-banner]');
    if (!el) return;
    const pvKey = pageViewKey(pathname);
    let timer: number | undefined;
    let inView = false;

    const arm = () => {
      window.clearTimeout(timer);
      if (inView && document.visibilityState === 'visible') {
        timer = window.setTimeout(() => {
          try {
            trackCampaignImpression(payload(config, config.ctaEnabled ? config.ctaLinkType : undefined), pvKey);
          } catch {
            /* never break the banner */
          }
        }, IMPRESSION_VISIBLE_MS);
      }
    };
    const onVisibility = () => arm();

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          inView = entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.5);
          arm();
        },
        { threshold: [0, 0.5, 1] },
      );
      io.observe(el);
    } else {
      inView = true;
      arm();
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // config identity changes every second (countdown re-render); visibleId covers id+version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleId, pathname, isMounted, analyticsAllowed, payload]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleDismiss = () => {
    if (!config) return;
    const key = dismissKey(config);
    if (functionalAllowed) {
      try {
        sessionStorage.setItem(key, '1');
      } catch {
        /* storage blocked */
      }
    }
    try {
      trackCampaignDismiss(payload(config));
    } catch {
      /* ignore */
    }
    setDismissed((prev) => new Set(prev).add(key));
  };

  const handleLinkClick = (kind: BannerLinkKind) => {
    if (!config) return;
    trackCampaignClick(kind, payload(config, config.ctaLinkType));
  };

  if (!visible || !config) return null;

  return (
    <div ref={rootRef}>
      {/* Offsets the navbar and <main>. Rendered in the server HTML, so there is no layout shift
          on load; it disappears together with the banner. */}
      <style>{`:root{--bar-h:${config.bannerHeight}px}`}</style>
      <CampaignBannerView
        config={config}
        countdown={countdown}
        reducedMotion={reducedMotion}
        locale={locale}
        mode="live"
        onDismiss={handleDismiss}
        onLinkClick={handleLinkClick}
        shownAt={shownAt}
      />
    </div>
  );
}
