'use client';

import React from 'react';
import { Link } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCookieConsentContext } from '@/components/cookie/CookieConsentProvider';
import { SOCIAL_LINKS, whatsappUrl, COMPANY_CONTACT } from '@/lib/constants/company';
import { LEGAL_PAGES_VISIBLE, LEGAL_PATHS } from '@/lib/legal/config';
import { getServicesMenu, type Locale } from '@/lib/en-site-data';
import { linkLocaleFor } from '@/lib/seo/alternates';
import '@/lib/home-fonts';

export default function Footer() {
  const { setPreferencesOpen } = useCookieConsentContext();
  const locale = useLocale();
  const t = useTranslations('footer');
  // Same data source as the navbar's Services mega menu, so the two always match.
  const servicesMenu = getServicesMenu(locale as Locale);
  const serviceLinks = servicesMenu.groups.flatMap((group) => group.items);
  const currentYear = new Date().getFullYear();

  return (
    <footer
      style={{
        background: '#0D0D0D',
        color: 'var(--home-text-inverse-secondary)',
      }}
    >
      <div style={{ maxWidth: '1280px', margin: '0 auto' }} className="px-5 sm:px-6 pt-10 sm:pt-16 pb-8 sm:pb-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8 sm:gap-10 lg:gap-12">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Link
              href="/"
              style={{ display: 'inline-block', textDecoration: 'none', marginBottom: '20px' }}
            >
              <img src="/logoarilla.webp" alt="Arillasoft" width={40} height={40} loading="lazy" decoding="async" style={{ height: '40px', width: 'auto' }} />
            </Link>
            <p className="font-home-sans text-[14px] text-home-text-inverse-secondary" style={{ lineHeight: 1.8, marginBottom: '24px' }}>
              {t('tagline')}
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              {[
                {
                  svg: <svg viewBox="0 0 24 24" fill="white" style={{ width: '15px', height: '15px' }}><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"/></svg>,
                  href: SOCIAL_LINKS.googleBusiness,
                  label: 'Arillasoft Google Business Profile',
                },
                {
                  svg: <svg viewBox="0 0 24 24" fill="white" style={{ width: '15px', height: '15px' }}><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.475-2.236-1.986-2.236-1.081 0-1.722.731-2.004 1.437-.103.249-.129.597-.129.946v5.422h-3.554s.05-8.736 0-9.646h3.554v1.364c.429-.647 1.194-1.569 2.898-1.569 2.117 0 3.704 1.385 3.704 4.362v5.489zM5.337 9.433c-1.144 0-1.915-.758-1.915-1.709 0-.968.779-1.708 1.959-1.708 1.18 0 1.914.74 1.939 1.708 0 .951-.759 1.709-1.983 1.709zm1.581 11.019H3.656V9.807h3.262v10.645zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z"/></svg>,
                  href: SOCIAL_LINKS.linkedin,
                  label: 'Arillasoft LinkedIn',
                },
                {
                  svg: <svg viewBox="0 0 24 24" fill="white" style={{ width: '15px', height: '15px' }}><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zM5.838 12a6.162 6.162 0 1 1 12.324 0 6.162 6.162 0 0 1-12.324 0zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm4.965-10.322a1.44 1.44 0 1 1 2.881.001 1.44 1.44 0 0 1-2.881-.001z"/></svg>,
                  href: SOCIAL_LINKS.instagram,
                  label: 'Arillasoft Instagram',
                },
              ].map(({ svg, href, label }) => (
                <a
                  key={href}
                  href={href}
                  aria-label={label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 border border-white/20 text-white transition-all duration-200 hover:text-home-primary hover:border-home-primary/50 hover:bg-home-primary/10"
                >
                  {svg}
                </a>
              ))}
            </div>
          </div>

          {/* Services */}
          <div>
            <h3 className="font-home-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-home-text-inverse" style={{ marginBottom: '16px' }}>
              {t('servicesHeading')}
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {serviceLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    locale={linkLocaleFor(item.href)}
                    className="font-home-sans text-[14px] text-home-text-inverse-secondary no-underline transition-colors duration-200 hover:text-home-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-home-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-home-text-inverse" style={{ marginBottom: '16px' }}>
              {t('companyHeading')}
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { key: 'about' as const, href: '/kurumsal/hakkimizda' },
                { key: 'blog' as const, href: '/kurumsal/blog' },
                { key: 'antalya' as const, href: '/yazilim-firmasi/antalya' },
                { key: 'career' as const, href: '/kurumsal/kariyer' },
                { key: 'contact' as const, href: '/kurumsal/iletisim' },
              ].map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    locale="tr"
                    className="font-home-sans text-[14px] text-home-text-inverse-secondary no-underline transition-colors duration-200 hover:text-home-primary"
                  >
                    {t(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 lg:col-span-1">
            <h3 className="font-home-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-home-text-inverse" style={{ marginBottom: '16px' }}>
              {t('contactHeading')}
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <svg viewBox="0 0 24 24" fill="white" style={{ width: '14px', height: '14px', marginTop: '2px', flexShrink: 0 }}><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>
                <a href={`mailto:${COMPANY_CONTACT.email}`} className="font-home-sans text-[14px] text-home-text-inverse-secondary no-underline transition-colors duration-200 hover:text-home-primary">
                  {COMPANY_CONTACT.email}
                </a>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <svg viewBox="0 0 24 24" fill="white" style={{ width: '14px', height: '14px', marginTop: '2px', flexShrink: 0 }}><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.67-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.076 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421-7.403h-.004c-1.052 0-2.082.354-2.906.986l-.208.156-2.155-.564.574 2.068-.134.214a4.908 4.908 0 00-.639 2.921c0 2.6 2.123 4.723 4.723 4.723 1.262 0 2.45-.504 3.337-1.417.887-.913 1.417-2.075 1.417-3.337 0-2.6-2.123-4.723-4.723-4.723m3.636-2.882c-1.327-.682-2.905-1.084-4.309-1.084-4.47 0-8.268 3.798-8.268 8.268 0 1.454.379 2.891 1.104 4.157l.175.28-.742 2.711 2.752-.723.282.177A8.25 8.25 0 008 24c4.47 0 8.268-3.798 8.268-8.268 0-2.205-.844-4.27-2.379-5.833"/></svg>
                <a
                  href={whatsappUrl('Merhaba, hizmetlerinizle ilgili detaylı bilgi almak istiyorum.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-home-sans text-[14px] text-home-text-inverse-secondary no-underline transition-colors duration-200 hover:text-home-primary"
                >
                  WhatsApp
                </a>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <svg viewBox="0 0 24 24" fill="white" style={{ width: '14px', height: '14px', marginTop: '2px', flexShrink: 0 }}><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5z"/></svg>
                <a
                  href={COMPANY_CONTACT.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-home-sans text-[14px] text-home-text-inverse-secondary no-underline transition-colors duration-200 hover:text-home-primary"
                  style={{ lineHeight: 1.6 }}
                >
                  {COMPANY_CONTACT.locationShort}
                </a>
              </li>
            </ul>
            <div style={{ marginTop: '20px' }}>
              <Link
                href="/kurumsal/iletisim"
                locale="tr"
                className="inline-flex items-center gap-1.5 px-4.5 py-2 rounded-lg bg-home-primary text-home-primary-foreground no-underline transition-colors duration-200 hover:bg-home-primary-hover font-home-sans text-[15px] font-medium"
              >
                {t('contactCta')}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '24px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <p className="font-home-sans text-[12.5px] text-[#858580]">
            © {currentYear} Arillasoft. {t('copyright')}
          </p>
          <nav aria-label="Hukuki" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {LEGAL_PAGES_VISIBLE && ([
              ['privacyPolicy', LEGAL_PATHS.privacy],
              ['kvkkNotice', LEGAL_PATHS.kvkk],
              ['cookiePolicy', LEGAL_PATHS.cookies],
            ] as const).map(([key, href]) => (
              <Link
                key={key}
                href={href}
                locale="tr"
                className="font-home-sans text-[12.5px] text-[#858580] no-underline transition-colors duration-150 hover:text-home-primary"
              >
                {t(key)}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => setPreferencesOpen(true)}
              className="font-home-sans text-[12.5px] text-[#858580]"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--home-text-muted-on-dark)',
                padding: '0',
                transition: 'color 0.15s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = 'var(--home-primary)')}
              onMouseOut={(e) => (e.currentTarget.style.color = 'var(--home-text-muted-on-dark)')}
            >
              {t('cookiePrefs')}
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
}
