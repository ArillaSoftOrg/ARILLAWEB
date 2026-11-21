'use client';

import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useCookieConsentContext } from '@/components/cookie/CookieConsentProvider';
import { LEGAL_PAGES_VISIBLE, LEGAL_PATHS } from '@/lib/legal/config';

const LINKS = [
  { href: LEGAL_PATHS.privacy, tr: 'Gizlilik Politikası', en: 'Privacy Policy' },
  { href: LEGAL_PATHS.kvkk, tr: 'KVKK Aydınlatma Metni', en: 'KVKK Notice' },
  { href: LEGAL_PATHS.cookies, tr: 'Çerez Politikası', en: 'Cookie Policy' },
] as const;

/**
 * Slim legal/cookie bar for pages that intentionally hide the full Footer
 * (blog). Uses the Footer's bottom-bar styling so it blends in. The cookie
 * preferences button is always rendered, so consent can be changed everywhere;
 * the policy links only appear when the legal pages are reachable.
 */
export default function LegalLinksBar() {
  const { setPreferencesOpen } = useCookieConsentContext();
  const isTurkish = useLocale() === 'tr';

  return (
    <div
      style={{
        background: 'var(--home-surface-dark)',
        borderTop: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <nav
        aria-label={isTurkish ? 'Hukuki bağlantılar' : 'Legal links'}
        style={{ maxWidth: '1280px', margin: '0 auto' }}
        className="font-home-sans flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-5 py-5 text-[12.5px] sm:px-6 lg:px-8"
      >
        {LEGAL_PAGES_VISIBLE &&
          LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              locale="tr"
              className="text-home-text-muted no-underline transition-colors duration-150 hover:text-home-primary"
            >
              {isTurkish ? item.tr : item.en}
            </Link>
          ))}
        <button
          type="button"
          onClick={() => setPreferencesOpen(true)}
          className="text-home-text-muted transition-colors duration-150 hover:text-home-primary"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          {isTurkish ? 'Çerez Tercihleri' : 'Cookie Preferences'}
        </button>
      </nav>
    </div>
  );
}
