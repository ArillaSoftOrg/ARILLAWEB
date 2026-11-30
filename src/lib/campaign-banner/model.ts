/**
 * Campaign Banner V2: shared, framework-free model.
 *
 * Used by the public banner, the admin live preview, the server actions (validation) and the
 * unit tests. No React and no path-alias imports, so `node --import tsx --test` can load it.
 */

// ── Types ──────────────────────────────────────────────────────────────────

export type CountdownMode = 'fixed' | 'daily';
export type ScrollDirection = 'rtl' | 'ltr';
export type BackgroundType = 'solid' | 'gradient';
export type CtaLinkType = 'internal' | 'external' | 'whatsapp' | 'phone' | 'form';
export type CtaFormTarget = 'teklif-al' | 'iletisim';
export type TargetMode = 'all' | 'sectoral' | 'selected' | 'exclude';

export type AnnouncementConfig = {
  id: string;
  name: string;
  priority: number;
  enabled: boolean;
  text: string;
  description: string | null;
  backgroundColor: string;
  textColor: string;
  dismissible: boolean;
  countdownEnabled: boolean;
  countdownMode: CountdownMode;
  startsAt: string | null;
  expiresAt: string | null;
  dailyResetHour: number;
  dailyResetMinute: number;
  scrollEnabled: boolean;
  /** Legacy preset, kept in the DB for backward compatibility. V2 uses scrollDurationSec. */
  scrollSpeed: 'slow' | 'normal' | 'fast';
  targetMode: TargetMode | string;
  targetRoutes: string[];
  updatedAt: string;

  // V2
  version: number;
  scrollDurationSec: number;
  scrollDirection: ScrollDirection;
  scrollGapPx: number;
  scrollPauseOnHover: boolean;
  backgroundType: BackgroundType;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  bannerHeight: number;
  fontSizeDesktop: number;
  fontSizeMobile: number;
  fontWeight: number;
  closeButtonColor: string | null;
  bannerClickable: boolean;
  ctaEnabled: boolean;
  ctaText: string;
  ctaLinkType: CtaLinkType;
  ctaLinkValue: string;
  ctaWhatsappMessage: string | null;
  ctaNewTab: boolean;
  ctaBgColor: string;
  ctaTextColor: string;
  ctaBorderColor: string;
  ctaRadius: number;
  ctaShowArrow: boolean;
};

/** Everything the admin form edits (server-managed fields excluded). */
export type CampaignFormValues = Omit<AnnouncementConfig, 'id' | 'updatedAt' | 'version' | 'scrollSpeed'>;

// ── Limits & defaults ──────────────────────────────────────────────────────

export const LIMITS = {
  textMax: 300,
  descriptionMax: 300,
  ctaTextMax: 40,
  scrollDurationSec: { min: 2, max: 600 },
  scrollGapPx: { min: 0, max: 400 },
  gradientAngle: { min: 0, max: 360 },
  bannerHeight: { min: 32, max: 80 },
  fontSizeDesktop: { min: 11, max: 24 },
  fontSizeMobile: { min: 10, max: 20 },
  fontWeights: [400, 500, 600, 700, 800] as const,
  ctaRadius: { min: 0, max: 999 },
  /** Height the banner needs when the CTA button is shown (button = 28px + 4px breathing room each side). */
  minHeightWithCta: 36,
} as const;

/** Legacy V1 presets -> seconds (the values the V1 component used). */
export const LEGACY_SPEED_SECONDS: Record<string, number> = { slow: 30, normal: 18, fast: 10 };

export const DEFAULT_FORM_VALUES: CampaignFormValues = {
  name: '',
  priority: 0,
  enabled: false,
  text: '',
  description: null,
  backgroundColor: '#dc2626',
  textColor: '#ffffff',
  dismissible: true,
  countdownEnabled: false,
  countdownMode: 'fixed',
  startsAt: null,
  expiresAt: null,
  dailyResetHour: 0,
  dailyResetMinute: 0,
  scrollEnabled: false,
  targetMode: 'all',
  targetRoutes: [],
  scrollDurationSec: 18,
  scrollDirection: 'rtl',
  scrollGapPx: 48,
  scrollPauseOnHover: true,
  backgroundType: 'solid',
  gradientFrom: '#dc2626',
  gradientTo: '#7c3aed',
  gradientAngle: 90,
  bannerHeight: 40,
  fontSizeDesktop: 15,
  fontSizeMobile: 13,
  fontWeight: 600,
  closeButtonColor: null,
  bannerClickable: false,
  ctaEnabled: false,
  ctaText: 'Hemen Teklif Al',
  ctaLinkType: 'form',
  ctaLinkValue: 'teklif-al',
  ctaWhatsappMessage: null,
  ctaNewTab: false,
  ctaBgColor: '#ffffff',
  ctaTextColor: '#101010',
  ctaBorderColor: '#ffffff',
  ctaRadius: 999,
  ctaShowArrow: true,
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
export const isHexColor = (v: unknown): v is string => typeof v === 'string' && HEX_RE.test(v);

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const hex = (v: unknown, fallback: string) => (isHexColor(v) ? v : fallback);
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

/**
 * Turns any DB row (V1 rows without V2 columns, or rows with out-of-range values written by an
 * older build) into a config the renderer can trust. Never throws.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeConfig(row: any): AnnouncementConfig {
  const d = DEFAULT_FORM_VALUES;
  const legacySpeed = oneOf(row.scrollSpeed, ['slow', 'normal', 'fast'] as const, 'normal');
  const toIso = (v: unknown): string | null =>
    v instanceof Date ? v.toISOString() : typeof v === 'string' && v ? v : null;
  return {
    id: String(row.id),
    name: String(row.name ?? 'Campaign'),
    priority: num(row.priority, 0),
    enabled: Boolean(row.enabled),
    text: String(row.text ?? ''),
    description: row.description ? String(row.description) : null,
    backgroundColor: hex(row.backgroundColor, d.backgroundColor),
    textColor: hex(row.textColor, d.textColor),
    dismissible: Boolean(row.dismissible),
    countdownEnabled: Boolean(row.countdownEnabled),
    countdownMode: oneOf(row.countdownMode, ['fixed', 'daily'] as const, 'fixed'),
    startsAt: toIso(row.startsAt),
    expiresAt: toIso(row.expiresAt),
    dailyResetHour: clamp(num(row.dailyResetHour, 0), 0, 23),
    dailyResetMinute: clamp(num(row.dailyResetMinute, 0), 0, 59),
    scrollEnabled: Boolean(row.scrollEnabled),
    scrollSpeed: legacySpeed,
    targetMode: String(row.targetMode ?? 'all'),
    targetRoutes: Array.isArray(row.targetRoutes) ? row.targetRoutes.map(String) : [],
    updatedAt: toIso(row.updatedAt) ?? new Date(0).toISOString(),

    version: Math.max(1, Math.trunc(num(row.version, 1))),
    scrollDurationSec: clamp(
      num(row.scrollDurationSec, LEGACY_SPEED_SECONDS[legacySpeed]),
      LIMITS.scrollDurationSec.min,
      LIMITS.scrollDurationSec.max,
    ),
    scrollDirection: oneOf(row.scrollDirection, ['rtl', 'ltr'] as const, 'rtl'),
    scrollGapPx: clamp(num(row.scrollGapPx, d.scrollGapPx), LIMITS.scrollGapPx.min, LIMITS.scrollGapPx.max),
    scrollPauseOnHover: row.scrollPauseOnHover === undefined ? true : Boolean(row.scrollPauseOnHover),
    backgroundType: oneOf(row.backgroundType, ['solid', 'gradient'] as const, 'solid'),
    gradientFrom: hex(row.gradientFrom, hex(row.backgroundColor, d.gradientFrom)),
    gradientTo: hex(row.gradientTo, d.gradientTo),
    gradientAngle: clamp(num(row.gradientAngle, 90), 0, 360),
    bannerHeight: clamp(num(row.bannerHeight, d.bannerHeight), LIMITS.bannerHeight.min, LIMITS.bannerHeight.max),
    fontSizeDesktop: clamp(num(row.fontSizeDesktop, d.fontSizeDesktop), LIMITS.fontSizeDesktop.min, LIMITS.fontSizeDesktop.max),
    fontSizeMobile: clamp(num(row.fontSizeMobile, d.fontSizeMobile), LIMITS.fontSizeMobile.min, LIMITS.fontSizeMobile.max),
    fontWeight: (LIMITS.fontWeights as readonly number[]).includes(row.fontWeight) ? row.fontWeight : d.fontWeight,
    closeButtonColor: isHexColor(row.closeButtonColor) ? row.closeButtonColor : null,
    bannerClickable: Boolean(row.bannerClickable),
    ctaEnabled: Boolean(row.ctaEnabled),
    ctaText: String(row.ctaText ?? ''),
    ctaLinkType: oneOf(row.ctaLinkType, ['internal', 'external', 'whatsapp', 'phone', 'form'] as const, 'form'),
    ctaLinkValue: String(row.ctaLinkValue ?? ''),
    ctaWhatsappMessage: row.ctaWhatsappMessage ? String(row.ctaWhatsappMessage) : null,
    ctaNewTab: Boolean(row.ctaNewTab),
    ctaBgColor: hex(row.ctaBgColor, d.ctaBgColor),
    ctaTextColor: hex(row.ctaTextColor, d.ctaTextColor),
    ctaBorderColor: hex(row.ctaBorderColor, d.ctaBorderColor),
    ctaRadius: clamp(num(row.ctaRadius, d.ctaRadius), LIMITS.ctaRadius.min, LIMITS.ctaRadius.max),
    ctaShowArrow: row.ctaShowArrow === undefined ? true : Boolean(row.ctaShowArrow),
  };
}

// ── Colour & contrast (WCAG 2.x) ─────────────────────────────────────────────

function luminance(hexColor: string): number {
  const n = parseInt(hexColor.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a: string, b: string): number {
  if (!isHexColor(a) || !isHexColor(b)) return 1;
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Background stops the text can sit on (both ends of a gradient). */
export function backgroundStops(c: Pick<AnnouncementConfig, 'backgroundType' | 'backgroundColor' | 'gradientFrom' | 'gradientTo'>): string[] {
  return c.backgroundType === 'gradient' ? [c.gradientFrom, c.gradientTo] : [c.backgroundColor];
}

/** Worst-case contrast of `fg` against every background stop. */
export function minContrast(fg: string, stops: string[]): number {
  return Math.min(...stops.map((s) => contrastRatio(fg, s)));
}

/** CSS background value. The gradient spans the full banner, it is never on the moving track. */
export function backgroundCss(c: Pick<AnnouncementConfig, 'backgroundType' | 'backgroundColor' | 'gradientFrom' | 'gradientTo' | 'gradientAngle'>): string {
  return c.backgroundType === 'gradient'
    ? `linear-gradient(${c.gradientAngle}deg, ${c.gradientFrom}, ${c.gradientTo})`
    : c.backgroundColor;
}

/** Below this the setting is rejected (unreadable). Between this and AA a warning is shown. */
export const CONTRAST_MIN = 3;
export const CONTRAST_AA = 4.5;

// ── CTA links ────────────────────────────────────────────────────────────────

export const FORM_TARGET_PATHS: Record<CtaFormTarget, string> = {
  'teklif-al': '/teklif-al',
  iletisim: '/kurumsal/iletisim',
};

const LOCALES = ['tr', 'en'];

/** Site-internal path: must start with a single "/", no scheme, no backslash, no whitespace. */
export function isSafeInternalPath(v: string): boolean {
  return /^\/(?!\/)[^\s\\]*$/.test(v) && !/^\/[^/]*:/.test(v);
}

export function isSafeExternalUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return (u.protocol === 'https:' || u.protocol === 'http:') && Boolean(u.hostname) && !u.username && !u.password;
  } catch {
    return false;
  }
}

/** Digits only (country code included), 8–15 digits as in E.164. */
export function normalizePhoneDigits(v: string): string | null {
  const digits = v.replace(/[\s()+\-.]/g, '');
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

function withLocale(path: string, locale: string): string {
  const first = path.split('/')[1] ?? '';
  return LOCALES.includes(first) ? path : `/${locale}${path === '/' ? '' : path}`;
}

export type ResolvedLink = {
  href: string;
  /** internal = client-side navigation inside this site. */
  kind: 'internal' | 'external';
  newTab: boolean;
};

/**
 * Builds the href for a CTA link, or null when the stored value is not safe/valid. Only http(s),
 * wa.me, tel: and site-internal paths can come out of here: javascript:, data:, protocol-relative
 * URLs etc. are rejected, so a tampered DB row cannot produce a dangerous link.
 */
export function resolveCtaLink(
  c: Pick<AnnouncementConfig, 'ctaLinkType' | 'ctaLinkValue' | 'ctaWhatsappMessage' | 'ctaNewTab'>,
  locale = 'tr',
): ResolvedLink | null {
  const value = (c.ctaLinkValue ?? '').trim();
  switch (c.ctaLinkType) {
    case 'internal':
      return isSafeInternalPath(value) ? { href: withLocale(value, locale), kind: 'internal', newTab: c.ctaNewTab } : null;
    case 'form': {
      const path = FORM_TARGET_PATHS[value as CtaFormTarget];
      return path ? { href: withLocale(path, locale), kind: 'internal', newTab: c.ctaNewTab } : null;
    }
    case 'external':
      return isSafeExternalUrl(value) ? { href: new URL(value).toString(), kind: 'external', newTab: c.ctaNewTab } : null;
    case 'whatsapp': {
      const digits = normalizePhoneDigits(value);
      if (!digits) return null;
      const msg = c.ctaWhatsappMessage?.trim();
      return {
        href: `https://wa.me/${digits}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`,
        kind: 'external',
        newTab: c.ctaNewTab,
      };
    }
    case 'phone': {
      const digits = normalizePhoneDigits(value);
      // tel: links never open a new tab.
      return digits ? { href: `tel:+${digits}`, kind: 'external', newTab: false } : null;
    }
    default:
      return null;
  }
}

// ── Validation (admin form + server action share this) ──────────────────────

export type Issue = { field: keyof CampaignFormValues | 'form'; message: string };

/** Hard errors block saving; warnings are shown but allowed. */
export function validateCampaign(v: CampaignFormValues): { errors: Issue[]; warnings: Issue[] } {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const err = (field: Issue['field'], message: string) => errors.push({ field, message });
  const warn = (field: Issue['field'], message: string) => warnings.push({ field, message });

  if (!v.name.trim()) err('name', 'Kampanya adı gereklidir');
  if (!v.text.trim()) err('text', 'Duyuru metni gereklidir');
  if (v.text.length > LIMITS.textMax) err('text', `En fazla ${LIMITS.textMax} karakter`);
  if ((v.description ?? '').length > LIMITS.descriptionMax) err('description', `En fazla ${LIMITS.descriptionMax} karakter`);

  const range = (field: keyof CampaignFormValues, value: number, r: { min: number; max: number }, label: string) => {
    if (!Number.isFinite(value) || value < r.min || value > r.max) err(field, `${label} ${r.min}–${r.max} aralığında olmalıdır`);
  };
  range('scrollDurationSec', v.scrollDurationSec, LIMITS.scrollDurationSec, 'Döngü süresi (sn)');
  range('scrollGapPx', v.scrollGapPx, LIMITS.scrollGapPx, 'Boşluk (px)');
  range('gradientAngle', v.gradientAngle, LIMITS.gradientAngle, 'Gradyan açısı');
  range('bannerHeight', v.bannerHeight, LIMITS.bannerHeight, 'Yükseklik (px)');
  range('fontSizeDesktop', v.fontSizeDesktop, LIMITS.fontSizeDesktop, 'Masaüstü yazı boyutu');
  range('fontSizeMobile', v.fontSizeMobile, LIMITS.fontSizeMobile, 'Mobil yazı boyutu');
  range('ctaRadius', v.ctaRadius, LIMITS.ctaRadius, 'Köşe yuvarlaklığı');
  if (!(LIMITS.fontWeights as readonly number[]).includes(v.fontWeight)) err('fontWeight', 'Geçersiz yazı kalınlığı');

  for (const field of ['backgroundColor', 'textColor', 'gradientFrom', 'gradientTo', 'ctaBgColor', 'ctaTextColor', 'ctaBorderColor'] as const) {
    if (!isHexColor(v[field])) err(field, 'Geçerli bir HEX renk girin (#RRGGBB)');
  }
  if (v.closeButtonColor !== null && !isHexColor(v.closeButtonColor)) err('closeButtonColor', 'Geçerli bir HEX renk girin (#RRGGBB)');

  // Content must fit vertically: line box (1.25) + 4px padding top/bottom.
  const needed = Math.ceil(Math.max(v.fontSizeDesktop, v.fontSizeMobile) * 1.25) + 8;
  if (v.bannerHeight < needed) err('bannerHeight', `Bu yazı boyutu için yükseklik en az ${needed}px olmalı (metin kırpılır)`);
  if (v.ctaEnabled && v.bannerHeight < LIMITS.minHeightWithCta) {
    err('bannerHeight', `CTA butonu için yükseklik en az ${LIMITS.minHeightWithCta}px olmalı`);
  }

  // Contrast (worst case across gradient stops).
  // Only judged once every colour involved is a valid hex (otherwise the format error is enough).
  const colorFields = ['backgroundColor', 'textColor', 'gradientFrom', 'gradientTo', 'ctaBgColor', 'ctaTextColor', 'ctaBorderColor', 'closeButtonColor'];
  if (!errors.some((e) => colorFields.includes(e.field))) {
    const stops = backgroundStops(v);
    const text = minContrast(v.textColor, stops);
    if (text < CONTRAST_MIN) err('textColor', `Metin/arka plan kontrastı çok düşük (${text.toFixed(2)}:1, en az ${CONTRAST_MIN}:1)`);
    else if (text < CONTRAST_AA) warn('textColor', `Kontrast ${text.toFixed(2)}:1 — WCAG AA için 4.5:1 önerilir`);
    const closeColor = v.closeButtonColor ?? v.textColor;
    const close = minContrast(closeColor, stops);
    if (v.dismissible && close < CONTRAST_MIN) err('closeButtonColor', `Kapatma butonu arka planda görünmüyor (${close.toFixed(2)}:1, en az 3:1)`);
    if (v.ctaEnabled) {
      const cta = contrastRatio(v.ctaTextColor, v.ctaBgColor);
      if (cta < CONTRAST_MIN) err('ctaTextColor', `CTA metin kontrastı çok düşük (${cta.toFixed(2)}:1)`);
      else if (cta < CONTRAST_AA) warn('ctaTextColor', `CTA kontrastı ${cta.toFixed(2)}:1 — 4.5:1 önerilir`);
      const edge = Math.max(minContrast(v.ctaBgColor, stops), minContrast(v.ctaBorderColor, stops));
      if (edge < 1.5) warn('ctaBgColor', 'CTA butonu arka planla neredeyse aynı renkte; kenarlık rengini ayırt edilir yapın');
    }
  }

  if (v.ctaEnabled || v.bannerClickable) {
    if (v.ctaEnabled && !v.ctaText.trim()) err('ctaText', 'Buton metni gereklidir');
    if (v.ctaText.length > LIMITS.ctaTextMax) err('ctaText', `En fazla ${LIMITS.ctaTextMax} karakter`);
    if (!resolveCtaLink(v)) {
      const msg: Record<CtaLinkType, string> = {
        internal: 'Site içi yol "/" ile başlamalı (ör. /hizmetler)',
        external: 'Geçerli bir http(s):// adresi girin',
        whatsapp: 'Ülke kodlu WhatsApp numarası girin (ör. 905xxxxxxxxx)',
        phone: 'Ülke kodlu telefon numarası girin (ör. +90 5xx xxx xx xx)',
        form: 'Bir form seçin',
      };
      err('ctaLinkValue', msg[v.ctaLinkType] ?? 'Geçersiz bağlantı');
    }
  }

  if (v.startsAt && v.expiresAt && new Date(v.expiresAt) <= new Date(v.startsAt)) {
    err('expiresAt', 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır');
  }
  if (v.countdownEnabled && v.countdownMode === 'fixed' && !v.expiresAt) {
    err('expiresAt', 'Sabit bitiş modu için bitiş tarihi zorunludur');
  }
  if ((v.targetMode === 'selected' || v.targetMode === 'exclude') && v.targetRoutes.length === 0) {
    err('targetRoutes', 'Bu hedefleme modu için en az bir rota gereklidir');
  }
  return { errors, warnings };
}

// ── Targeting, visibility, countdown (unchanged V1 semantics) ───────────────

function stripLocalePrefix(pathname: string): string {
  const seg = pathname.split('/');
  if (LOCALES.includes(seg[1] ?? '')) {
    const rest = '/' + seg.slice(2).join('/');
    return rest === '/' ? '/' : rest.replace(/\/$/, '');
  }
  return pathname;
}

/**
 * Route match. Admins enter routes without the locale ("/kurumsal/blog") while the browser path
 * has one ("/tr/kurumsal/blog"): both forms are tried, so V1 entries keep working either way.
 */
export function matchesRoute(pathname: string, config: Pick<AnnouncementConfig, 'targetMode' | 'targetRoutes'>): boolean {
  const paths = Array.from(new Set([pathname, stripLocalePrefix(pathname)]));
  const hit = (r: string) => paths.some((p) => p === r || p.startsWith(r.endsWith('/') ? r : r + '/'));
  switch (config.targetMode) {
    case 'all':
      return true;
    case 'sectoral':
      return hit('/sektorel-yazilimlar') || hit('/sectoral-software');
    case 'selected':
      return config.targetRoutes.some(hit);
    case 'exclude':
      return !config.targetRoutes.some(hit);
    default:
      return false;
  }
}

export function isWithinSchedule(config: AnnouncementConfig, now: number): boolean {
  if (!config.enabled) return false;
  if (config.startsAt && now < new Date(config.startsAt).getTime()) return false;
  if (config.countdownMode === 'fixed' && config.countdownEnabled && config.expiresAt) {
    if (now >= new Date(config.expiresAt).getTime()) return false;
  }
  if (config.countdownMode === 'daily' && config.expiresAt) {
    if (now >= new Date(config.expiresAt).getTime()) return false;
  }
  return true;
}

export function selectBestConfig(configs: AnnouncementConfig[], pathname: string, now: number): AnnouncementConfig | null {
  const candidates = configs.filter((c) => matchesRoute(pathname, c) && isWithinSchedule(c, now));
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => (b.priority !== a.priority ? b.priority - a.priority : b.updatedAt.localeCompare(a.updatedAt)));
  return candidates[0];
}

export function nextDailyReset(hour: number, minute: number, now: number): number {
  const d = new Date(now);
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute, 0, 0);
  if (today.getTime() > now) return today.getTime();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.getTime();
}

export function formatMs(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Countdown digits only (no label, icon or separator), or hide=true when the campaign ended. */
export function computeCountdown(config: AnnouncementConfig, now: number): { display: string | null; hide: boolean } {
  if (!config.countdownEnabled) return { display: null, hide: false };
  if (config.startsAt && now < new Date(config.startsAt).getTime()) return { display: null, hide: true };
  if (config.countdownMode === 'fixed') {
    if (!config.expiresAt) return { display: null, hide: false };
    const remaining = new Date(config.expiresAt).getTime() - now;
    return remaining <= 0 ? { display: null, hide: true } : { display: formatMs(remaining), hide: false };
  }
  if (config.expiresAt && now >= new Date(config.expiresAt).getTime()) return { display: null, hide: true };
  return { display: formatMs(nextDailyReset(config.dailyResetHour, config.dailyResetMinute, now) - now), hide: false };
}

/** Placeholder with the same shape as the real value, used before the client clock is known (SSR). */
export const COUNTDOWN_PLACEHOLDER = '--:--:--';

/** sessionStorage key of a dismissed campaign. V1 format kept so earlier dismissals still apply. */
export const dismissKey = (c: Pick<AnnouncementConfig, 'text'>) => `announcement-dismissed-${c.text.slice(0, 20)}`;
