'use client';

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import NextLink from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import {
  backgroundCss,
  resolveCtaLink,
  type CampaignFormValues,
  type ResolvedLink,
} from '@/lib/campaign-banner/model';

export type BannerLinkKind = 'banner' | 'cta';

type Props = {
  config: CampaignFormValues;
  /** Countdown digits (or the placeholder before the client clock is known); null = no countdown. */
  countdown: string | null;
  reducedMotion: boolean;
  locale: string;
  /** preview: admin live preview. Links never navigate and no callbacks (= no analytics) run. */
  mode: 'live' | 'preview';
  /** Positioning: fixed at the top of the site, or inline inside the admin preview frame. */
  position?: 'fixed' | 'inline';
  onDismiss?: () => void;
  onLinkClick?: (kind: BannerLinkKind) => void;
  /** Epoch ms when the banner became visible; clicks in the first moments are ignored. */
  shownAt?: number;
};

const ACCIDENTAL_CLICK_WINDOW_MS = 400;
const DRAG_TOLERANCE_PX = 10;

/**
 * Presentational campaign banner, shared by the public site and the admin live preview.
 *
 * Layout: [ main (marquee or static text, optionally one link) ][ actions: CTA, close ].
 * The actions column is a separate flex item, so moving text can never run under the CTA or the
 * close button, and there is no nested interactive element (main link and CTA are siblings).
 * Responsive rules use a container query on the shell, so the preview frame width (mobile /
 * desktop) drives the same CSS as the real viewport.
 */
export default function CampaignBannerView({
  config,
  countdown,
  reducedMotion,
  locale,
  mode,
  position = 'fixed',
  onDismiss,
  onLinkClick,
  shownAt,
}: Props) {
  const link = config.ctaEnabled || config.bannerClickable ? resolveCtaLink(config, locale) : null;
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const marquee = config.scrollEnabled && !reducedMotion;

  const style = {
    '--cb-h': `${config.bannerHeight}px`,
    '--cb-bg': backgroundCss(config),
    '--cb-fg': config.textColor,
    '--cb-fs-d': `${config.fontSizeDesktop}px`,
    '--cb-fs-m': `${config.fontSizeMobile}px`,
    '--cb-fw': config.fontWeight,
    '--cb-close': config.closeButtonColor ?? config.textColor,
    '--cb-gap': `${config.scrollGapPx}px`,
    '--cb-cta-bg': config.ctaBgColor,
    '--cb-cta-fg': config.ctaTextColor,
    '--cb-cta-border': config.ctaBorderColor,
    '--cb-cta-radius': `${config.ctaRadius}px`,
  } as CSSProperties;

  const onPointerDown = (e: PointerEvent) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };

  /** Returns true when the click should proceed. */
  const acceptClick = (e: MouseEvent, kind: BannerLinkKind): boolean => {
    if (mode === 'preview') {
      e.preventDefault();
      return false;
    }
    const start = pointerStart.current;
    pointerStart.current = null;
    const dragged = start && e.detail > 0 && Math.hypot(e.clientX - start.x, e.clientY - start.y) > DRAG_TOLERANCE_PX;
    const tooEarly = shownAt !== undefined && Date.now() - shownAt < ACCIDENTAL_CLICK_WINDOW_MS;
    if (dragged || tooEarly) {
      e.preventDefault();
      return false;
    }
    try {
      onLinkClick?.(kind);
    } catch {
      /* analytics must never block navigation */
    }
    return true;
  };

  const content = (
    <BannerContent text={config.text} description={config.description} countdown={countdown} />
  );

  const body = marquee ? (
    <Marquee
      durationSec={config.scrollDurationSec}
      direction={config.scrollDirection}
      pauseOnHover={config.scrollPauseOnHover}
    >
      {content}
    </Marquee>
  ) : (
    <div className="cb-static" title={[config.text, config.description].filter(Boolean).join(' ')}>
      {content}
    </div>
  );

  const main =
    config.bannerClickable && link ? (
      <LinkEl
        link={link}
        className="cb-main cb-main--link"
        onPointerDown={onPointerDown}
        onClick={(e) => acceptClick(e, 'banner')}
        ariaLabel={config.ctaEnabled && config.ctaText ? undefined : config.text}
      >
        {body}
      </LinkEl>
    ) : (
      <div className="cb-main">{body}</div>
    );

  return (
    <div
      className={`cb-shell${position === 'inline' ? ' cb-shell--inline' : ''}`}
      style={style}
      data-campaign-banner=""
    >
      <div className="cb-root" role="region" aria-label="Kampanya duyurusu">
        {main}
        {(config.ctaEnabled && link) || config.dismissible ? (
          <div className="cb-actions">
            {config.ctaEnabled && link && (
              <LinkEl
                link={link}
                className="cb-cta"
                onPointerDown={onPointerDown}
                onClick={(e) => acceptClick(e, 'cta')}
              >
                <span className="cb-cta-label">{config.ctaText}</span>
                {config.ctaShowArrow && (
                  <span className="cb-cta-arrow" aria-hidden="true">
                    <ArrowRight size={14} strokeWidth={2.25} />
                  </span>
                )}
              </LinkEl>
            )}
            {config.dismissible && (
              <button
                type="button"
                className="cb-close"
                aria-label="Kampanya duyurusunu kapat"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (mode === 'live') onDismiss?.();
                }}
              >
                <X size={16} strokeWidth={2.25} aria-hidden="true" />
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function BannerContent({ text, description, countdown }: { text: string; description: string | null; countdown: string | null }) {
  return (
    <>
      <span className="cb-text">{text}</span>
      {description ? <span className="cb-desc">{description}</span> : null}
      {countdown ? (
        <span className="cb-countdown" role="timer" aria-live="off">
          {countdown}
        </span>
      ) : null}
    </>
  );
}

function LinkEl({
  link,
  className,
  children,
  onClick,
  onPointerDown,
  ariaLabel,
}: {
  link: ResolvedLink;
  className: string;
  children: ReactNode;
  onClick: (e: MouseEvent<HTMLAnchorElement>) => void;
  onPointerDown: (e: PointerEvent<HTMLAnchorElement>) => void;
  ariaLabel?: string;
}) {
  const newTab = link.newTab;
  const common = {
    className,
    onClick,
    onPointerDown,
    'aria-label': ariaLabel,
    ...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
  };
  const inner = (
    <>
      {children}
      {newTab ? <span className="cb-sr-only"> (yeni sekmede açılır)</span> : null}
    </>
  );
  if (link.kind === 'internal' && !newTab) {
    return (
      <NextLink href={link.href} prefetch={false} {...common}>
        {inner}
      </NextLink>
    );
  }
  return (
    <a href={link.href} {...common}>
      {inner}
    </a>
  );
}

/**
 * Seamless marquee. One copy (content + gap) is measured; enough copies are rendered to always
 * cover the viewport plus one, and the track moves exactly one copy width per cycle, so the loop
 * point is invisible on any screen width and the admin's "seconds per cycle" is exact.
 *
 * Countdown ticks only change text inside the copies: the track element and its animation
 * properties stay the same, so the animation is never restarted.
 */
function Marquee({
  children,
  durationSec,
  direction,
  pauseOnHover,
}: {
  children: ReactNode;
  durationSec: number;
  direction: 'rtl' | 'ltr';
  pauseOnHover: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLSpanElement>(null);
  const [copies, setCopies] = useState(2);
  const [shift, setShift] = useState<number | null>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const copy = copyRef.current;
    if (!viewport || !copy) return;
    const measure = () => {
      const copyWidth = copy.getBoundingClientRect().width;
      const viewportWidth = viewport.clientWidth;
      if (copyWidth < 1) return;
      setShift((prev) => (prev !== null && Math.abs(prev - copyWidth) < 0.5 ? prev : copyWidth));
      setCopies(Math.max(2, Math.ceil(viewportWidth / copyWidth) + 1));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(copy);
    // Web fonts change the copy width after they load.
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={viewportRef} className="cb-marquee" data-pause-hover={pauseOnHover ? 'true' : 'false'}>
      <div
        className="cb-track"
        data-dir={direction}
        data-ready={shift !== null ? 'true' : 'false'}
        style={
          {
            animationDuration: `${durationSec}s`,
            ...(shift !== null ? { '--cb-shift': `-${shift}px` } : {}),
          } as CSSProperties
        }
      >
        {Array.from({ length: copies }, (_, i) => (
          <span key={i} ref={i === 0 ? copyRef : undefined} className="cb-seg" aria-hidden={i === 0 ? undefined : true}>
            {children}
          </span>
        ))}
      </div>
    </div>
  );
}
