import ServiceHero from '@/components/services/ServiceHero';
import ServiceLinkGrid from '@/components/services/ServiceLinkGrid';
import ServicePromo from '@/components/services/ServicePromo';
import ServiceSection from '@/components/services/ServiceSection';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import ServiceJsonLd from '@/components/seo/ServiceJsonLd';
import FAQJsonLd from '@/components/seo/FAQJsonLd';
import FAQSection from '@/components/sections/FAQSection';
import ProductCTASection from '@/components/sections/ProductCTASection';
import SiteExampleCard, { type CatalogCardProject } from '@/components/site-examples/SiteExampleCard';
import { Link } from '@/i18n/navigation';
import {
  INDUSTRIES,
  designExamplesHref,
  industriesHubHref,
  industryHref,
  serviceHref,
  t,
  type IndustryMeta,
  type Locale,
  type ServiceMeta,
} from '@/lib/en-site-data';
import SolutionsFeatureGrid from './SolutionsFeatureGrid';

const COPY = {
  en: {
    eyebrow: 'Sectoral Software',
    breadcrumbHub: 'Sectoral Software',
    h1: (title: string) => `Software for ${title} Businesses`,
    serviceJsonName: (title: string) => `Software for ${title}`,
    serviceType: 'Sectoral Software',
    relatedServices: 'Related services',
    relatedIndustries: 'Related industries',
    learnMore: 'Learn more',
    designExamplesFor: (title: string) => `Design examples for ${title}`,
    viewAllDesignExamples: 'View all design examples',
    faqHeading: 'Frequently Asked Questions',
    ctaTitle: (title: string) => `Ready to talk about software for your ${title.toLowerCase()} business?`,
    ctaDescription: "Book a free discovery call and we'll walk through what fits your business.",
    ctaPrimary: 'Book a Free Discovery Call',
    ctaSecondary: 'Contact Us',
    ctaBadge: 'Free Discovery Call',
  },
  tr: {
    eyebrow: 'Sektörel Yazılımlar',
    breadcrumbHub: 'Sektörel Yazılımlar',
    h1: (title: string) => `${title} İşletmeleri İçin Yazılım`,
    serviceJsonName: (title: string) => `${title} İçin Yazılım`,
    serviceType: 'Sektörel Yazılım',
    relatedServices: 'İlgili hizmetler',
    relatedIndustries: 'İlgili sektörler',
    learnMore: 'Detayları incele',
    designExamplesFor: (title: string) => `${title} için tasarım örnekleri`,
    viewAllDesignExamples: 'Tüm tasarım örneklerini gör',
    faqHeading: 'Sıkça Sorulan Sorular',
    ctaTitle: (title: string) => `${title.toLocaleLowerCase('tr-TR')} işletmeniz için yazılımı konuşmaya hazır mısınız?`,
    ctaDescription: 'Ücretsiz bir keşif görüşmesi ayarlayalım, işletmenize neyin uygun olduğunu birlikte belirleyelim.',
    ctaPrimary: 'Ücretsiz Keşif Görüşmesi Alın',
    ctaSecondary: 'Bize Ulaşın',
    ctaBadge: 'Ücretsiz Keşif Görüşmesi',
  },
} as const;

export default function IndustryContent({
  locale,
  industry,
  relatedServices,
  exampleProjects,
}: {
  locale: Locale;
  industry: IndustryMeta;
  relatedServices: ServiceMeta[];
  exampleProjects: CatalogCardProject[];
}) {
  const copy = COPY[locale];
  const title = t(industry.title, locale);
  const summary = t(industry.summary, locale);
  const relatedIndustries = INDUSTRIES.filter(
    (other) => other.group === industry.group && other.slug !== industry.slug
  );
  const faqForJsonLd = (industry.faq ?? []).map((item) => ({
    question: t(item.question, locale),
    answer: t(item.answer, locale),
  }));

  const learnMore = locale === 'tr' ? 'Detayları incele' : 'Learn more';

  return (
    <main className="bg-home-bg">
      <BreadcrumbJsonLd
        items={[
          { label: copy.breadcrumbHub, href: `/${locale}${industriesHubHref(locale)}` },
          { label: title, href: `/${locale}${industryHref(locale, industry)}` },
        ]}
      />
      <ServiceJsonLd
        name={copy.serviceJsonName(title)}
        description={summary}
        url={`/${locale}${industryHref(locale, industry)}`}
        serviceType={copy.serviceType}
      />
      {faqForJsonLd.length > 0 && <FAQJsonLd faqs={faqForJsonLd} />}
      <ServiceHero
        breadcrumbs={[
          { label: copy.breadcrumbHub, href: industriesHubHref(locale) },
          { label: title },
        ]}
        heading={copy.h1(title)}
        intro={summary}
        primary={{ label: copy.ctaPrimary, href: '/teklif-al' }}
        secondary={{ label: copy.ctaSecondary, href: '/kurumsal/iletisim' }}
      />

      <SolutionsFeatureGrid locale={locale} solutions={industry.applicableSolutions} />

      {relatedServices.length > 0 && (
        <ServiceLinkGrid
          title={copy.relatedServices}
          items={relatedServices.map((service) => ({
            key: service.slug,
            href: serviceHref(locale, service),
            title: t(service.title, locale),
            description: t(service.shortDescription, locale),
          }))}
          linkLabel={learnMore}
          columns={2}
          tone="warm"
          size="md"
        />
      )}

      {locale === 'tr' && industry.dedicatedAppointmentPageHref && (
        <ServicePromo
          heading={`${title} için özel randevu sistemini inceleyin`}
          body="Bu sektöre özel geliştirilmiş randevu sistemi sayfamızda özellikleri detaylıca görün."
          label="Sistemi incele"
          href={industry.dedicatedAppointmentPageHref}
        />
      )}

      {relatedIndustries.length > 0 && (
        <ServiceSection title={copy.relatedIndustries} size="md" tone="warm">
          <div className="flex flex-wrap justify-center gap-3">
            {relatedIndustries.map((other) => (
              <Link
                key={other.slug}
                href={industryHref(locale, other)}
                className="font-home-sans rounded-home-full border border-home-border-strong bg-home-bg px-4 py-2 text-sm text-home-fg no-underline transition-colors hover:border-home-primary hover:bg-home-primary hover:text-home-primary-foreground"
              >
                {t(other.title, locale)}
              </Link>
            ))}
          </div>
        </ServiceSection>
      )}

      {industry.faq && industry.faq.length > 0 && (
        <FAQSection
          title={copy.faqHeading}
          faqs={industry.faq.map((item) => ({ question: t(item.question, locale), answer: t(item.answer, locale) }))}
          darkMode={false}
          columns={1}
        />
      )}

      {exampleProjects.length > 0 && (
        <ServiceSection title={copy.designExamplesFor(title)} size="md" tone="warm">
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {exampleProjects.map((project) => (
              <SiteExampleCard key={project.id} project={project} linkLocale={locale === 'en' ? 'tr' : undefined} />
            ))}
          </div>
          <p className="mt-8 text-center">
            <Link
              href={designExamplesHref(locale)}
              className="font-home-sans text-[15px] font-medium text-home-fg underline decoration-home-border-strong underline-offset-4 hover:decoration-home-fg"
            >
              {copy.viewAllDesignExamples}
            </Link>
          </p>
        </ServiceSection>
      )}

      {locale === 'tr' && (
        <p className="py-4 text-center">
          <Link
            href="/yazilim-firmasi"
            className="font-home-sans text-sm text-home-text-secondary underline decoration-home-border-strong underline-offset-4 hover:text-home-fg"
          >
            ArillaSoft hakkında ve diğer hizmetlerimiz →
          </Link>
        </p>
      )}

      <ProductCTASection
        title={copy.ctaTitle(title)}
        description={copy.ctaDescription}
        primaryButton={{ label: copy.ctaPrimary, href: '/teklif-al' }}
        secondaryButton={{ label: copy.ctaSecondary, href: '/kurumsal/iletisim' }}
        badgeLabel={copy.ctaBadge}
      />
    </main>
  );
}
