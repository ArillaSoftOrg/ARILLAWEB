import {
  CONSENT_VERSION,
  DEFAULT_CONSENT,
  type ConsentCategories,
  type ConsentRecord,
} from './cookie-config';

/** Versions whose `functional` choice is still meaningful under the current schema. */
const MIGRATABLE_VERSIONS = [1, 2, 3, 4];

type UnknownRecord = Record<string, unknown>;

function isObject(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Turns a raw localStorage string into a safe ConsentRecord.
 *
 * - Current version: values are re-validated; anything that is not strictly
 *   `true` is treated as denied.
 * - Older versions (1, 2, 3, 4): only the `functional` choice is carried over so users
 *   keep their existing preference, but `hasDecided` is reset to false so the
 *   banner asks again about the new analytics/marketing categories. Those two
 *   are never inherited from old records.
 * - Anything else (missing, corrupt, unknown/future version): defaults (all denied).
 */
export function parseStoredConsent(raw: string | null): ConsentRecord {
  if (!raw) return DEFAULT_CONSENT;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return DEFAULT_CONSENT;
  }
  if (!isObject(parsed)) return DEFAULT_CONSENT;

  const categories = isObject(parsed.categories) ? parsed.categories : {};
  const savedAt = typeof parsed.savedAt === 'number' ? parsed.savedAt : 0;

  if (parsed.version === CONSENT_VERSION) {
    const safeCategories: ConsentCategories = {
      required: true,
      functional: categories.functional === true,
      analytics: categories.analytics === true,
      marketing: categories.marketing === true,
    };
    return {
      hasDecided: parsed.hasDecided === true,
      categories: safeCategories,
      savedAt,
      version: CONSENT_VERSION,
    };
  }

  if (typeof parsed.version === 'number' && MIGRATABLE_VERSIONS.includes(parsed.version)) {
    return {
      hasDecided: false,
      categories: {
        required: true,
        functional: categories.functional === true,
        analytics: false,
        marketing: false,
      },
      savedAt: 0,
      version: CONSENT_VERSION,
    };
  }

  return DEFAULT_CONSENT;
}
