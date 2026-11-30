'use server';
import { assertAdmin } from '@/lib/admin-guard';

import { prisma } from './prisma';
import { revalidatePath, unstable_cache, unstable_noStore as noStore, updateTag } from 'next/cache';
import { z } from 'zod';
import {
  DEFAULT_FORM_VALUES,
  LEGACY_SPEED_SECONDS,
  LIMITS,
  normalizeConfig,
  validateCampaign,
  type AnnouncementConfig,
  type CampaignFormValues,
} from './campaign-banner/model';

// ── Types ──────────────────────────────────────────────────────────────────
// Banner types live in ./campaign-banner/model (a 'use server' module must not re-export them:
// Next treats every re-export here as a server action).

export type CampaignBarSummary = {
  id: string;
  name: string;
  enabled: boolean;
  priority: number;
  startsAt: string | null;
  expiresAt: string | null;
  updatedAt: string;
};

export type ActiveCampaignBars = { configs: AnnouncementConfig[]; snapshotAt: number };

export type ActionResult =
  | { success: true }
  | { success: false; errors?: Record<string, string[]>; formErrors?: string[]; message?: string };

// ── Validation ─────────────────────────────────────────────────────────────
// Zod checks shape and ranges; cross-field rules (contrast, height vs font size, safe links,
// dates, targeting) live in validateCampaign, which the admin form also runs before saving.

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Geçerli hex rengi girin');
const int = (min: number, max: number) => z.number().int().min(min).max(max);

const announcementBaseSchema = z.object({
  name: z.string().trim().min(1, 'Kampanya adı gereklidir').max(100),
  priority: int(0, 9999),
  enabled: z.boolean(),
  text: z.string().min(1, 'Duyuru metni gereklidir').max(LIMITS.textMax),
  description: z.string().max(LIMITS.descriptionMax).nullable().optional(),
  backgroundColor: hexColor,
  textColor: hexColor,
  dismissible: z.boolean(),
  countdownEnabled: z.boolean(),
  countdownMode: z.enum(['fixed', 'daily']),
  startsAt: z.string().datetime({ offset: true }).nullable().optional(),
  expiresAt: z.string().datetime({ offset: true }).nullable().optional(),
  dailyResetHour: int(0, 23),
  dailyResetMinute: int(0, 59),
  scrollEnabled: z.boolean(),
  targetMode: z.enum(['all', 'sectoral', 'selected', 'exclude']),
  targetRoutes: z.array(z.string().trim().min(1).max(200)).max(100),
  // V2
  scrollDurationSec: z.number().min(LIMITS.scrollDurationSec.min).max(LIMITS.scrollDurationSec.max),
  scrollDirection: z.enum(['rtl', 'ltr']),
  scrollGapPx: int(LIMITS.scrollGapPx.min, LIMITS.scrollGapPx.max),
  scrollPauseOnHover: z.boolean(),
  backgroundType: z.enum(['solid', 'gradient']),
  gradientFrom: hexColor,
  gradientTo: hexColor,
  gradientAngle: int(LIMITS.gradientAngle.min, LIMITS.gradientAngle.max),
  bannerHeight: int(LIMITS.bannerHeight.min, LIMITS.bannerHeight.max),
  fontSizeDesktop: int(LIMITS.fontSizeDesktop.min, LIMITS.fontSizeDesktop.max),
  fontSizeMobile: int(LIMITS.fontSizeMobile.min, LIMITS.fontSizeMobile.max),
  fontWeight: z.number().int().refine((w) => (LIMITS.fontWeights as readonly number[]).includes(w), 'Geçersiz yazı kalınlığı'),
  closeButtonColor: hexColor.nullable(),
  bannerClickable: z.boolean(),
  ctaEnabled: z.boolean(),
  ctaText: z.string().max(LIMITS.ctaTextMax),
  ctaLinkType: z.enum(['internal', 'external', 'whatsapp', 'phone', 'form']),
  ctaLinkValue: z.string().trim().max(2000),
  ctaWhatsappMessage: z.string().max(500).nullable(),
  ctaNewTab: z.boolean(),
  ctaBgColor: hexColor,
  ctaTextColor: hexColor,
  ctaBorderColor: hexColor,
  ctaRadius: int(LIMITS.ctaRadius.min, LIMITS.ctaRadius.max),
  ctaShowArrow: z.boolean(),
});

type ParsedCampaign = z.infer<typeof announcementBaseSchema>;

/** Accepts V1 payloads (no V2 keys, legacy scrollSpeed) by filling the V2 defaults first. */
function withDefaults(data: unknown): unknown {
  if (typeof data !== 'object' || data === null) return data;
  const raw = data as Record<string, unknown>;
  const merged: Record<string, unknown> = { ...DEFAULT_FORM_VALUES, ...raw };
  if (raw.scrollDurationSec === undefined && typeof raw.scrollSpeed === 'string') {
    merged.scrollDurationSec = LEGACY_SPEED_SECONDS[raw.scrollSpeed] ?? 18;
  }
  delete merged.scrollSpeed;
  return merged;
}

function parseCampaign(data: unknown): { ok: true; value: ParsedCampaign } | { ok: false; result: ActionResult } {
  const parsed = announcementBaseSchema.safeParse(withDefaults(data));
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      ok: false,
      result: { success: false, errors: flat.fieldErrors as Record<string, string[]>, formErrors: flat.formErrors },
    };
  }
  const values: CampaignFormValues = {
    ...parsed.data,
    description: parsed.data.description ?? null,
    startsAt: parsed.data.startsAt ?? null,
    expiresAt: parsed.data.expiresAt ?? null,
  };
  const { errors } = validateCampaign(values);
  if (errors.length) {
    const fieldErrors: Record<string, string[]> = {};
    for (const e of errors) (fieldErrors[e.field] ||= []).push(e.message);
    return { ok: false, result: { success: false, errors: fieldErrors } };
  }
  return { ok: true, value: parsed.data };
}

// ── Private mappers ────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToSummary(row: any): CampaignBarSummary {
  return {
    id: row.id,
    name: row.name,
    enabled: row.enabled,
    priority: row.priority,
    startsAt: row.startsAt?.toISOString() ?? null,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function revalidateAll() {
  updateTag('announcements');
  revalidatePath('/', 'layout');
  revalidatePath('/admin/announcements');
}

// ── Read ───────────────────────────────────────────────────────────────────

export async function getCampaignBars(): Promise<CampaignBarSummary[]> {
  await assertAdmin();
  noStore();
  const rows = await prisma.announcementBar.findMany({
    orderBy: [{ priority: 'desc' }, { updatedAt: 'desc' }],
  });
  return rows.map(rowToSummary);
}

export async function getCampaignBarById(id: string): Promise<AnnouncementConfig | null> {
  await assertAdmin();
  noStore();
  const row = await prisma.announcementBar.findUnique({ where: { id } });
  return row ? normalizeConfig(row) : null;
}

// Public layout reads this on every request: cached (tag "announcements"), refreshed by the
// admin write actions (revalidateAll). Start/expiry dates are applied client-side in
// AnnouncementBar, so a cached list stays correct.
const readActiveCampaignBars = unstable_cache(
  async (): Promise<ActiveCampaignBars> => {
    const rows = await prisma.announcementBar.findMany({
      where: { enabled: true },
      orderBy: [{ priority: 'desc' }, { updatedAt: 'desc' }],
    });
    // snapshotAt travels with the cached list, so the server render and the hydration render
    // evaluate start/end times at the same instant (no hydration mismatch).
    return { configs: rows.map(normalizeConfig), snapshotAt: Date.now() };
  },
  ['active-campaign-bars-v2'],
  { tags: ['announcements'], revalidate: 300 },
);

export async function getActiveCampaignBars(): Promise<ActiveCampaignBars> {
  try {
    return await readActiveCampaignBars();
  } catch (error) {
    // A database problem must never take the public site down: render without a banner.
    console.error('[announcements] active campaign read failed', error);
    return { configs: [], snapshotAt: 0 };
  }
}

// ── Write ──────────────────────────────────────────────────────────────────

function buildDbData(p: ParsedCampaign) {
  const { startsAt, expiresAt, description, ...rest } = p;
  return {
    ...rest,
    description: description?.trim() ? description : null,
    ctaWhatsappMessage: rest.ctaWhatsappMessage?.trim() ? rest.ctaWhatsappMessage : null,
    // Legacy column kept in sync (closest preset) for any older reader.
    scrollSpeed: rest.scrollDurationSec >= 24 ? 'slow' : rest.scrollDurationSec <= 14 ? 'fast' : 'normal',
    // The solid colour mirrors the first gradient stop, so an older build still shows a sensible colour.
    backgroundColor: rest.backgroundType === 'gradient' ? rest.gradientFrom : rest.backgroundColor,
    startsAt: startsAt ? new Date(startsAt) : null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  };
}

export async function createCampaignBar(data: unknown): Promise<ActionResult> {
  await assertAdmin();
  try {
    const parsed = parseCampaign(data);
    if (!parsed.ok) return parsed.result;
    await prisma.announcementBar.create({ data: { ...buildDbData(parsed.value), version: 1 } });
    revalidateAll();
    return { success: true };
  } catch (error) {
    const err = error as Error;
    return { success: false, message: err?.message ?? 'Bilinmeyen hata' };
  }
}

export async function updateCampaignBar(id: string, data: unknown): Promise<ActionResult> {
  await assertAdmin();
  try {
    const parsed = parseCampaign(data);
    if (!parsed.ok) return parsed.result;
    // Every content save is a new campaign_version in analytics.
    await prisma.announcementBar.update({
      where: { id },
      data: { ...buildDbData(parsed.value), version: { increment: 1 } },
    });
    revalidateAll();
    return { success: true };
  } catch (error) {
    const err = error as Error;
    return { success: false, message: err?.message ?? 'Bilinmeyen hata' };
  }
}

export async function deleteCampaignBar(id: string): Promise<ActionResult> {
  await assertAdmin();
  try {
    await prisma.announcementBar.delete({ where: { id } });
    revalidateAll();
    return { success: true };
  } catch (error) {
    const err = error as Error;
    return { success: false, message: err?.message ?? 'Bilinmeyen hata' };
  }
}

export async function toggleCampaignBar(id: string, enabled: boolean): Promise<ActionResult> {
  await assertAdmin();
  try {
    await prisma.announcementBar.update({ where: { id }, data: { enabled } });
    revalidateAll();
    return { success: true };
  } catch (error) {
    const err = error as Error;
    return { success: false, message: err?.message ?? 'Bilinmeyen hata' };
  }
}
