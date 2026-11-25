import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SITE_NAME, SITE_URL } from '@/lib/constants';
import HomeClient from './HomeClient';
import OrganizationJsonLd from '@/components/seo/OrganizationJsonLd';
import { hreflang } from '@/lib/seo/alternates';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'pages.home' });
  const ogLocale = locale === 'en' ? 'en_US' : 'tr_TR';

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}`,
      languages: hreflang('', ''),
    },
    openGraph: {
      type: 'website',
      locale: ogLocale,
      url: `${SITE_URL}/${locale}`,
      siteName: SITE_NAME,
      title: t('title'),
      description: t('description'),
      images: [{ url: '/og-default.png', width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
      images: ['/og-default.png'],
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <OrganizationJsonLd />
      <HomeClient />
    </>
  );
}
