'use client';

import { useState, useEffect, useSyncExternalStore, startTransition, type Ref } from 'react';
import { usePathname, Link } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Menu, X, ArrowRight, MessageSquare } from 'lucide-react';
import BrandLockup from '@/components/BrandLockup';
import '@/lib/home-fonts';
import MegaMenuNav from '@/components/layout/MegaMenuNav';
import MobileNavAccordion from '@/components/layout/MobileNavAccordion';
import type { Locale } from '@/lib/en-site-data';
import { isTrOnlyPath } from '@/lib/seo/alternates';
import {
  getSupportChatIsOpen,
  requestSupportChatOpen,
  subscribeSupportChatIsOpen,
} from '@/lib/supportChatBridge';

function useSupportChatIsOpen() {
  return useSyncExternalStore(subscribeSupportChatIsOpen, getSupportChatIsOpen, () => false);
}

type NavbarProps = {
  brandIntroActive?: boolean;
  brandLogoRef?: Ref<HTMLSpanElement>;
  developerLoginOnly?: boolean;
};

export default function Navbar({
  brandIntroActive = false,
  brandLogoRef,
  developerLoginOnly = false,
}: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const locale = useLocale() as Locale;
  const t = useTranslations('nav');
  const tChat = useTranslations('chat');
  const supportChatOpen = useSupportChatIsOpen();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', handleScroll, { capture: true });
  }, []);

  useEffect(() => {
    startTransition(() => {
      setIsOpen(false);
    });
  }, [pathname]);

  const otherLocale = locale === 'tr' ? 'en' : 'tr';
  const showLocaleSwitcher =
    !pathname.startsWith('/site-ornekleri') &&
    !pathname.startsWith('/demo-siteler') &&
    !pathname.startsWith('/services') &&
    !pathname.startsWith('/sectoral-software') &&
    !pathname.startsWith('/web-design-examples') &&
    !pathname.startsWith('/hizmetler') &&
    !pathname.startsWith('/sektorel-yazilimlar') &&
    !isTrOnlyPath(pathname);
  const isHomePath = pathname === '/';
  const isHomeTop = isHomePath && !scrolled;
  // Same light, translucent header on every page (transparent only at the top of the home page),
  // so mobile and desktop no longer switch between dark and white bars.
  const publicHeaderClassName = '';
  const publicHeaderStyle = {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    backgroundColor: isHomeTop ? 'transparent' : 'rgba(255,255,255,0.84)',
    backdropFilter: isHomeTop ? 'none' : 'blur(14px)',
    WebkitBackdropFilter: isHomeTop ? 'none' : 'blur(14px)',
    borderBottom: isHomeTop ? '1px solid transparent' : '1px solid rgba(15,23,42,0.08)',
    boxShadow: isHomeTop ? 'none' : '0 10px 30px rgba(15,23,42,0.06)',
    transition: 'background-color 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease, backdrop-filter 0.28s ease',
  };

  if (developerLoginOnly) {
    return (
      <header
        className="bg-white"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderBottom: '1px solid rgba(15,23,42,0.08)',
          boxShadow: scrolled ? '0 10px 30px rgba(15,23,42,0.06)' : 'none',
          transition: 'box-shadow 0.3s ease, border-color 0.3s ease',
        }}
      >
        <div className="max-w-[1440px] mx-auto px-4 lg:px-10 xl:px-14">
          <div className="flex items-center justify-between h-14 lg:h-[84px]">
            <Link href="/" aria-label="Arilla Yazılım" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
              <span
                ref={brandLogoRef}
                data-brand-logo-target=""
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  opacity: brandIntroActive ? 0 : 1,
                  transition: brandIntroActive ? 'none' : 'opacity 180ms ease',
                }}
              >
                <BrandLockup variant="maintenance" rotationEnabled={!brandIntroActive} />
              </span>
            </Link>

            {/* Desktop: Blog + Dev Login buttons */}
            <div className="hidden lg:flex items-center" style={{ gap: '10px' }}>
              <Link
                href="/kurumsal/blog"
                locale="tr"
                className="font-home-sans text-[14.5px] font-medium"
                style={{
                  padding: '10px 16px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  color: '#101010',
                  background: '#F7F7F7',
                  border: '1px solid #E8E7E3',
                  boxShadow: 'none',
                  transition: 'color 0.2s ease, border-color 0.2s ease, background 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#101010';
                  e.currentTarget.style.borderColor = '#D4D3CE';
                  e.currentTarget.style.background = '#E8E7E3';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#101010';
                  e.currentTarget.style.borderColor = '#E8E7E3';
                  e.currentTarget.style.background = '#F7F7F7';
                }}
              >
                Blog
              </Link>
              <a
                href="/admin/login"
                className="inline-flex items-center font-home-sans text-[15px] font-medium"
                style={{
                  gap: '6px',
                  padding: '10px 18px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  color: '#101010',
                  background: '#C7F36B',
                  boxShadow: 'none',
                  transition: 'transform 0.2s ease, background 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#B9E85A';
                  const arrow = e.currentTarget.querySelector('[data-arrow]') as HTMLElement;
                  if (arrow) arrow.style.transform = 'translateX(3px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#C7F36B';
                  const arrow = e.currentTarget.querySelector('[data-arrow]') as HTMLElement;
                  if (arrow) arrow.style.transform = 'translateX(0)';
                }}
              >
                Geliştirici Girişi
                <span data-arrow="" style={{ display: 'inline-flex', transition: 'transform 0.2s ease' }}>
                  <ArrowRight size={14} />
                </span>
              </a>
            </div>

            {/* Mobile: hamburger */}
            <button
              className="flex items-center justify-center lg:hidden navbar-menu-toggle"
              onClick={() => setIsOpen(!isOpen)}
              style={{ background: 'transparent', border: 'none', padding: '12px', margin: '-12px', cursor: 'pointer' }}
              aria-label="Menü"
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile panel */}
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="lg:hidden"
            style={{
              position: 'absolute',
              top: '100%',
              left: '12px',
              right: '12px',
              zIndex: 100,
              background: '#181818',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '16px',
              boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
              padding: '12px',
              maxHeight: 'calc(100dvh - 72px)',
              overflowY: 'auto',
            }}
          >
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <Link
                href="/kurumsal/blog"
                locale="tr"
                onClick={() => setIsOpen(false)}
                className="font-home-sans text-[14.5px] font-medium"
                style={{
                  display: 'block',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  color: '#FFFFFF',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  transition: 'color 0.2s ease, background 0.2s ease',
                }}
              >
                Blog
              </Link>
              <a
                href="/admin/login"
                onClick={() => setIsOpen(false)}
                className="font-home-sans text-[15px] font-medium"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  color: '#101010',
                  background: '#C7F36B',
                }}
              >
                Geliştirici Girişi
                <ArrowRight size={14} />
              </a>
            </nav>
          </motion.div>
        )}
      </header>
    );
  }

  return (
    <header
      className={publicHeaderClassName}
      style={publicHeaderStyle}
    >
      <div className="max-w-[1440px] mx-auto px-4 lg:px-10 xl:px-14">
        <div className="flex items-center h-14 lg:h-[84px]">

          {/* Logo */}
          <div style={{ flex: 1 }}>
            <Link href="/" aria-label="Arilla Yazılım" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
              <span
                ref={brandLogoRef}
                data-brand-logo-target=""
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  opacity: brandIntroActive ? 0 : 1,
                  transition: brandIntroActive ? 'none' : 'opacity 180ms ease',
                }}
              >
                <BrandLockup
                  rotationEnabled={!brandIntroActive}
                  variant="surface"
                />
              </span>
            </Link>
          </div>

          {/* Nav links — center */}
          <nav className="hidden lg:flex items-center" style={{ gap: '2px' }}>
            <MegaMenuNav locale={locale} pathname={pathname} />
          </nav>

          {/* CTA + locale switcher + mobile toggle — right */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
            {/* Locale switcher */}
            {showLocaleSwitcher && (
              <Link
                href={pathname}
                locale={otherLocale}
                className="navbar-locale hidden lg:inline-flex items-center font-home-sans text-[12px] font-medium"
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  textTransform: 'uppercase',
                }}
              >
                {otherLocale.toUpperCase()}
              </Link>
            )}

            <Link
              href="/teklif-al"
              className="navbar-cta hidden lg:inline-flex items-center font-home-sans text-[15px] font-medium"
              style={{
                gap: '6px',
                padding: '10px 24px',
                borderRadius: '8px',
                textDecoration: 'none',
              }}
            >
              {t('teklifAl')}{' '}
              <span data-arrow="" style={{ display: 'inline-flex', transition: 'transform 180ms ease' }}>
                <ArrowRight size={14} />
              </span>
            </Link>

            <button
              type="button"
              className="navbar-support-mobile-btn md:hidden flex items-center justify-center navbar-menu-toggle"
              onClick={() => requestSupportChatOpen()}
              style={{ background: 'transparent', border: 'none', padding: '12px', cursor: 'pointer' }}
              aria-label={tChat('toggleAriaLabel')}
              aria-expanded={supportChatOpen}
            >
              <MessageSquare size={20} />
            </button>

            <button
              className="focus-ring-lime flex items-center justify-center lg:hidden navbar-menu-toggle"
              onClick={() => setIsOpen(!isOpen)}
              style={{ background: 'transparent', border: 'none', padding: '12px', margin: '-12px', cursor: 'pointer' }}
              aria-label={t('menuToggle')}
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            left: '12px',
            right: '12px',
            zIndex: 100,
            background: '#1a1a1a',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '16px',
            boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
            padding: '12px',
            maxHeight: 'calc(100dvh - 72px)',
            overflowY: 'auto',
          }}
          className="lg:hidden top-14 text-slate-100 md:bg-white md:border-slate-200 md:text-slate-900"
        >
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <MobileNavAccordion locale={locale} pathname={pathname} onNavigate={() => setIsOpen(false)} />

            {/* Locale switcher in mobile */}
            {showLocaleSwitcher && (
              <Link
                href={pathname}
                locale={otherLocale}
                onClick={() => setIsOpen(false)}
                className="navbar-locale-mobile font-home-sans text-[12px] font-medium"
                style={{
                  marginTop: '4px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  textAlign: 'center',
                  textTransform: 'uppercase',
                }}
              >
                {otherLocale.toUpperCase()}
              </Link>
            )}

            <Link
              href="/teklif-al"
              onClick={() => setIsOpen(false)}
              className="navbar-cta font-home-sans text-[15px] font-medium"
              style={{
                marginTop: '8px',
                padding: '11px 20px',
                borderRadius: '8px',
                textAlign: 'center',
                textDecoration: 'none',
              }}
            >
              {t('teklifAl')}
            </Link>
          </nav>
        </motion.div>
      )}
    </header>
  );
}
