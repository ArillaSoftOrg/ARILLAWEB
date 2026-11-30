import type { Metadata } from 'next';
import PublicShell from '@/components/layout/PublicShell';
import PublicChrome from '@/components/layout/PublicChrome';
import MotionProvider from '@/components/MotionProvider';
import MaintenanceShaderBackground from '@/components/MaintenanceShaderBackground';
import AnnouncementBar from '@/components/layout/AnnouncementBar';
import { getActiveCampaignBars } from '@/lib/announcement-actions';
import { getAllActiveFaqs } from '@/lib/faq-actions';
import { cookies, draftMode } from 'next/headers';
import { jwtVerify } from 'jose';
import { setRequestLocale } from 'next-intl/server';
import { CookieConsentProvider } from '@/components/cookie/CookieConsentProvider';
import { CookieBanner } from '@/components/cookie/CookieBanner';
import { CookiePreferencesModal } from '@/components/cookie/CookiePreferencesModal';
import { ConsentedScripts } from '@/components/cookie/ConsentedScripts';
import { getSiteSettings } from '@/lib/settings-actions';
import { COMPANY_CONTACT } from '@/lib/constants/company';
import { LEGAL_PAGES_VISIBLE, LEGAL_PATHS } from '@/lib/legal/config';

// Prerendered (static) for every public path. Data comes from tagged caches that the
// admin save actions invalidate (site-settings, announcements, faqs), so changes show
// up immediately without rendering on every request. Path-dependent parts (footer, FAQ,
// newsletter, maintenance exemptions) live in PublicChrome, which reads usePathname().

// AdSense account verification only. The ad script (adsbygoogle.js) was removed
// for performance — the site shows no ads; re-add it here if ads are enabled.
export const metadata: Metadata = {
  other: {
    'google-adsense-account': 'ca-pub-8376062562948187',
  },
};

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export default async function PublicLayout({ children, params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [settings, announcements, faqs, isAdminPreview] = await Promise.all([
    getSiteSettings(),
    getActiveCampaignBars(),
    getAllActiveFaqs().catch(() => []),
    hasAdminPreview(),
  ]);
  const maintenanceActive = settings.maintenanceModeEnabled && !isAdminPreview;

  return (
    <MotionProvider>
      <CookieConsentProvider>
        <PublicShell developerLoginOnly={maintenanceActive}>
          <PublicChrome
            announcement={<AnnouncementBar configs={announcements.configs} snapshotAt={announcements.snapshotAt} />}
            maintenance={maintenanceActive ? <MaintenanceNotice locale={locale} /> : null}
            faqs={faqs}
          >
            {children}
          </PublicChrome>
        </PublicShell>
        <CookieBanner />
        <CookiePreferencesModal />
        <ConsentedScripts />
      </CookieConsentProvider>
    </MotionProvider>
  );
}

/**
 * Admin preview during maintenance. Admin login also enables Next.js Draft Mode, whose
 * signed bypass cookie makes only that visitor's requests render dynamically; everyone
 * else gets the prerendered page. The admin JWT is still verified, and cookies() is only
 * read in draft mode so the static build never touches request data.
 */
async function hasAdminPreview(): Promise<boolean> {
  if (!(await draftMode()).isEnabled) return false;
  const token = (await cookies()).get('admin-auth')?.value;
  const secret = process.env.ADMIN_AUTH_SECRET;

  if (!token || !secret) return false;

  try {
    await jwtVerify(token, new TextEncoder().encode(secret));
    return true;
  } catch {
    return false;
  }
}

function MaintenanceNotice({ locale }: { locale: string }) {
  return (
    <section
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(80px, 12vw, 120px) 20px 56px',
        background: '#190b03',
        color: '#f8fafc',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <MaintenanceShaderBackground />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(15,5,0,0.62) 0%, rgba(25,11,3,0.28) 50%, rgba(15,5,0,0.52) 100%), radial-gradient(circle at 50% 48%, rgba(255,149,36,0.06), rgba(50,20,4,0.18) 46%, rgba(18,8,3,0.50) 78%)',
          pointerEvents: 'none',
        }}
      />
      <div style={{ maxWidth: '680px', position: 'relative', zIndex: 1 }}>
        <h1
          style={{
            fontSize: 'clamp(32px, 7vw, 58px)',
            lineHeight: 1.05,
            fontWeight: 800,
            marginBottom: '18px',
          }}
        >
          Sitemiz geliştirilme aşamasında.
        </h1>
        <p
          style={{
            color: 'rgba(248,230,210,0.78)',
            fontSize: 'clamp(15px, 2.5vw, 18px)',
            lineHeight: 1.7,
            margin: '0 auto',
            maxWidth: '560px',
          }}
        >
          Yakında yenilenen deneyimimizle yayında olacağız. Bu süreçte blog yazılarımız erişilebilir kalmaya devam ediyor.
        </p>
        <a
          href={`/${locale}/kurumsal/blog`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: '28px',
            padding: '12px 22px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 52%, #7c3aed 100%)',
            color: '#fff',
            fontSize: '14px',
            fontWeight: 700,
            textDecoration: 'none',
            boxShadow: '0 12px 28px rgba(37,99,235,0.28)',
          }}
        >
          Blog&apos;a Git
        </a>
        <p
          style={{
            marginTop: '40px',
            fontSize: '13px',
            color: 'rgba(248,230,210,0.42)',
            letterSpacing: '0.02em',
          }}
        >
          İletişim için: {COMPANY_CONTACT.email}
        </p>
        {LEGAL_PAGES_VISIBLE && (
          <p style={{ marginTop: '12px', fontSize: '12.5px', color: 'rgba(248,230,210,0.42)' }}>
            <a href={`/tr${LEGAL_PATHS.privacy}`} style={{ color: 'inherit' }}>Gizlilik Politikası</a>
            {' · '}
            <a href={`/tr${LEGAL_PATHS.kvkk}`} style={{ color: 'inherit' }}>KVKK Aydınlatma Metni</a>
            {' · '}
            <a href={`/tr${LEGAL_PATHS.cookies}`} style={{ color: 'inherit' }}>Çerez Politikası</a>
          </p>
        )}
      </div>
    </section>
  );
}
