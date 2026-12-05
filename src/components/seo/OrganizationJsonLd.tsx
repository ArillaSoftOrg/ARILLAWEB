import { ENGLISH_ENABLED } from '@/i18n/english';
import { SITE_NAME, SITE_DESCRIPTION, SITE_URL } from '@/lib/constants';
import { SOCIAL_LINKS, COMPANY_CONTACT } from '@/lib/constants/company';

interface Props {
  contactUrl?: string;
  name?: string;
}

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const BUSINESS_ID = `${SITE_URL}/#localbusiness`;

export default function OrganizationJsonLd({
  contactUrl = `${SITE_URL}/tr/kurumsal/iletisim`,
  name = SITE_NAME,
}: Props = {}) {
  // City/district/country only — no street address, postal code, geo or opening
  // hours. The supplied Google location link didn't resolve to a verifiable street
  // address; do not add those fields until confirmed (see src/lib/constants/company.ts).
  const address = {
    '@type': 'PostalAddress',
    addressLocality: 'Konyaaltı',
    addressRegion: 'Antalya',
    addressCountry: 'TR',
  };
  const logo = {
    '@type': 'ImageObject',
    url: `${SITE_URL}/logoarilla.png`,
  };
  const sameAs = Object.values(SOCIAL_LINKS);

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORGANIZATION_ID,
        name,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        logo,
        image: logo.url,
        email: COMPANY_CONTACT.email,
        telephone: COMPANY_CONTACT.phone,
        address,
        sameAs,
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'Customer Service',
          email: COMPANY_CONTACT.email,
          telephone: COMPANY_CONTACT.phone,
          url: contactUrl,
          availableLanguage: ENGLISH_ENABLED ? ['tr', 'en'] : ['tr'],
        },
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: SITE_URL,
        name,
        inLanguage: ENGLISH_ENABLED ? ['tr', 'en'] : ['tr'],
        publisher: { '@id': ORGANIZATION_ID },
      },
      {
        '@type': 'ProfessionalService',
        '@id': BUSINESS_ID,
        name,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        image: logo.url,
        email: COMPANY_CONTACT.email,
        telephone: COMPANY_CONTACT.phone,
        address,
        areaServed: [
          { '@type': 'City', name: 'Antalya' },
          { '@type': 'Country', name: 'Türkiye' },
        ],
        priceRange: '$$',
        parentOrganization: { '@id': ORGANIZATION_ID },
        sameAs,
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
