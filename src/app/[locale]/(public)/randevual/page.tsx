import { languageAlternates } from "@/lib/seo/alternates";
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SITE_URL } from '@/lib/constants';
import RandevualClient from './RandevualClient';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'pages.randevual' });
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `/${locale}/randevual`,
      languages: languageAlternates({ tr: '/tr/randevual', en: '/en/randevual', 'x-default': '/tr/randevual' }),
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: `${SITE_URL}/${locale}/randevual`,
      type: 'website',
    },
  };
}

export default async function RandevualPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'pages.randevual' });

  return (
    <main
      style={{
        background: '#F4FAF7',
        minHeight: '100svh',
        paddingTop: '88px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: '40px',
      }}
    >
      <div style={{ width: '100%', maxWidth: '1200px', padding: '0 16px' }}>
        <h1 className="sr-only">{t('title')}</h1>
        <RandevualClient />
      </div>
    </main>
  );
}
