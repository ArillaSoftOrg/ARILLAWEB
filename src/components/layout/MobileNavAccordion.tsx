'use client';

import { Link } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { CORPORATE_LINKS, getServicesMenu, type Locale } from '@/lib/en-site-data';

/**
 * Mobile nav shared by both locales: the same groups, headings and links as the desktop
 * mega menu, as expandable accordion sections on the same light surface (shadcn accordion
 * primitive, driven by `locale`).
 */
export default function MobileNavAccordion({
  locale,
  pathname,
  onNavigate,
}: {
  locale: Locale;
  pathname: string;
  onNavigate: () => void;
}) {
  const tNav = useTranslations('nav');
  const servicesMenu = getServicesMenu(locale);

  const linkStyle: React.CSSProperties = {
    display: 'block',
    padding: '10px 12px',
    borderRadius: '8px',
    textDecoration: 'none',
    fontSize: '14.5px',
    lineHeight: 1.4,
  };

  const groupHeadingStyle: React.CSSProperties = {
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: '#94a3b8',
    margin: '12px 0 6px 12px',
  };

  return (
    <Accordion type="single" collapsible className="border-none">
      <AccordionItem value="services" className="border-b border-black/10">
        <AccordionTrigger className="focus-ring-lime font-home-sans text-[#1a1a18] hover:text-[#101010] px-3 py-3.5 text-[16px] font-medium no-underline hover:no-underline">
          {servicesMenu.label}
        </AccordionTrigger>
        <AccordionContent className="text-slate-700 pb-2">
          {servicesMenu.groups.map((group) => (
            <div key={group.heading}>
              <p style={groupHeadingStyle}>{group.heading}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className="navmenu-item font-home-sans font-medium"
                    data-active={pathname === item.href}
                    style={linkStyle}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(0,0,0,0.08)' }}>
            <Link
              href={servicesMenu.viewAllHref}
              onClick={onNavigate}
              className="navmenu-item font-home-sans font-medium"
              data-active={pathname === servicesMenu.viewAllHref}
              style={{ ...linkStyle, display: 'flex', alignItems: 'center', minHeight: '44px', border: '1px solid #101010', marginTop: '4px' }}
            >
              {servicesMenu.viewAllLabel}
            </Link>
            <Link href={servicesMenu.secondaryHref} onClick={onNavigate} className="navmenu-item font-home-sans font-medium" style={{ ...linkStyle, fontWeight: 600 }}>
              {servicesMenu.secondaryLabel}
            </Link>
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="corporate" className="border-b-0">
        <AccordionTrigger className="focus-ring-lime font-home-sans text-[#1a1a18] hover:text-[#101010] px-3 py-3.5 text-[16px] font-medium no-underline hover:no-underline">
          {tNav('kurumsal')}
        </AccordionTrigger>
        <AccordionContent className="text-slate-700 pb-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
            {CORPORATE_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                locale="tr"
                onClick={onNavigate}
                className="navmenu-item font-home-sans font-medium"
                data-active={pathname === item.href}
                style={linkStyle}
              >
                {tNav(item.navKey)}
              </Link>
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
