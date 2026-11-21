import ServiceHero from '@/components/services/ServiceHero';
import ServiceLinkGrid from '@/components/services/ServiceLinkGrid';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import ProductCTASection from '@/components/sections/ProductCTASection';
import {
  INDUSTRY_GROUPS,
  INDUSTRIES,
  industriesHubHref,
  industryHref,
  t,
  type Locale,
} from '@/lib/en-site-data';

const COPY = {
  en: {
    eyebrow: 'Sectoral Software',
    breadcrumb: 'Sectoral Software',
    h1: 'Software built around how your industry actually works',
    intro:
      'Every industry below can combine the same building blocks — a website, an appointment system, a management panel, CRM, a mobile app, and automation — into the mix that fits how the business actually runs. Pick your industry to see which solutions apply.',
    explore: 'Explore',
    ctaTitle: "Don't see your industry listed?",
    ctaDescription:
      "We build sectoral software for businesses outside this list too. Tell us how your business runs and we'll tell you what fits.",
    ctaPrimary: 'Book a Free Discovery Call',
    ctaSecondary: 'Contact Us',
    ctaBadge: 'Free Discovery Call',
  },
  tr: {
    eyebrow: 'Sektörel Yazılımlar',
    breadcrumb: 'Sektörel Yazılımlar',
    h1: 'Sektörünüzün gerçekten nasıl çalıştığına göre kurulan yazılımlar',
    intro:
      'Aşağıdaki her sektör aynı yapı taşlarını — bir web sitesi, randevu sistemi, yönetim paneli, CRM, mobil uygulama ve otomasyonu — işletmenizin gerçek işleyişine uyacak şekilde birleştirebilir. İşletmenizin bulunduğu sektörü seçerek hangi çözümlerin size uygun olduğunu görün.',
    explore: 'İncele',
    ctaTitle: 'Sektörünüzü listede bulamadınız mı?',
    ctaDescription:
      'Bu listede yer almayan işletmeler için de sektörel yazılımlar geliştiriyoruz. İşletmenizin nasıl çalıştığını anlatın, size neyin uygun olduğunu söyleyelim.',
    ctaPrimary: 'Ücretsiz Keşif Görüşmesi Alın',
    ctaSecondary: 'Bize Ulaşın',
    ctaBadge: 'Ücretsiz Keşif Görüşmesi',
  },
} as const;

export default function SectoralHubContent({ locale }: { locale: Locale }) {
  const copy = COPY[locale];

  return (
    <main className="bg-home-bg">
      <BreadcrumbJsonLd items={[{ label: copy.breadcrumb, href: `/${locale}${industriesHubHref(locale)}` }]} />
      <ServiceHero
        breadcrumbs={[{ label: copy.breadcrumb }]}
        heading={copy.h1}
        intro={copy.intro}
        primary={{ label: copy.ctaPrimary, href: '/teklif-al' }}
        secondary={{ label: copy.ctaSecondary, href: '/kurumsal/iletisim' }}
      />

      {INDUSTRY_GROUPS.map((group, index) => (
        <ServiceLinkGrid
          key={group.key}
          title={t(group.label, locale)}
          items={INDUSTRIES.filter((industry) => industry.group === group.key).map((industry) => ({
            key: industry.slug,
            href: industryHref(locale, industry),
            title: t(industry.title, locale),
            description: t(industry.summary, locale),
          }))}
          linkLabel={copy.explore}
          columns={3}
          tone={index % 2 === 0 ? 'bg' : 'warm'}
          size="md"
        />
      ))}

      <ProductCTASection
        title={copy.ctaTitle}
        description={copy.ctaDescription}
        primaryButton={{ label: copy.ctaPrimary, href: '/teklif-al' }}
        secondaryButton={{ label: copy.ctaSecondary, href: '/kurumsal/iletisim' }}
        badgeLabel={copy.ctaBadge}
      />
    </main>
  );
}
