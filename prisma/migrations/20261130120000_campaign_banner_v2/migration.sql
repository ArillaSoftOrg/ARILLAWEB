-- Campaign Banner V2: additive only. No column is dropped or renamed, so the
-- previous application version keeps working against this schema.

ALTER TABLE "AnnouncementBar"
  ADD COLUMN "version"            INTEGER          NOT NULL DEFAULT 1,
  ADD COLUMN "scrollDurationSec"  DOUBLE PRECISION NOT NULL DEFAULT 18,
  ADD COLUMN "scrollDirection"    TEXT             NOT NULL DEFAULT 'rtl',
  ADD COLUMN "scrollGapPx"        INTEGER          NOT NULL DEFAULT 48,
  ADD COLUMN "scrollPauseOnHover" BOOLEAN          NOT NULL DEFAULT true,
  ADD COLUMN "backgroundType"     TEXT             NOT NULL DEFAULT 'solid',
  ADD COLUMN "gradientFrom"       TEXT             NOT NULL DEFAULT '#dc2626',
  ADD COLUMN "gradientTo"         TEXT             NOT NULL DEFAULT '#7c3aed',
  ADD COLUMN "gradientAngle"      INTEGER          NOT NULL DEFAULT 90,
  ADD COLUMN "bannerHeight"       INTEGER          NOT NULL DEFAULT 40,
  ADD COLUMN "fontSizeDesktop"    INTEGER          NOT NULL DEFAULT 15,
  ADD COLUMN "fontSizeMobile"     INTEGER          NOT NULL DEFAULT 13,
  ADD COLUMN "fontWeight"         INTEGER          NOT NULL DEFAULT 600,
  ADD COLUMN "closeButtonColor"   TEXT,
  ADD COLUMN "bannerClickable"    BOOLEAN          NOT NULL DEFAULT false,
  ADD COLUMN "ctaEnabled"         BOOLEAN          NOT NULL DEFAULT false,
  ADD COLUMN "ctaText"            TEXT             NOT NULL DEFAULT '',
  ADD COLUMN "ctaLinkType"        TEXT             NOT NULL DEFAULT 'form',
  ADD COLUMN "ctaLinkValue"       TEXT             NOT NULL DEFAULT 'teklif-al',
  ADD COLUMN "ctaWhatsappMessage" TEXT,
  ADD COLUMN "ctaNewTab"          BOOLEAN          NOT NULL DEFAULT false,
  ADD COLUMN "ctaBgColor"         TEXT             NOT NULL DEFAULT '#ffffff',
  ADD COLUMN "ctaTextColor"       TEXT             NOT NULL DEFAULT '#101010',
  ADD COLUMN "ctaBorderColor"     TEXT             NOT NULL DEFAULT '#ffffff',
  ADD COLUMN "ctaRadius"          INTEGER          NOT NULL DEFAULT 999,
  ADD COLUMN "ctaShowArrow"       BOOLEAN          NOT NULL DEFAULT true;

-- Legacy speed presets -> seconds (same values the V1 component used).
UPDATE "AnnouncementBar"
SET "scrollDurationSec" = CASE "scrollSpeed"
  WHEN 'slow' THEN 30
  WHEN 'fast' THEN 10
  ELSE 18
END;

-- Existing campaigns keep their solid colour; the gradient defaults start from it.
UPDATE "AnnouncementBar" SET "gradientFrom" = "backgroundColor";
