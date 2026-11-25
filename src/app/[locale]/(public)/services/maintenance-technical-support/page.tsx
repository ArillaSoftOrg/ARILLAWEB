import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SITE_URL } from '@/lib/constants';
import MaintenanceTechnicalSupportContent from './Content';
import { serviceLanguages } from '@/lib/seo/alternates';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const title = 'Maintenance & Technical Support';
  const description =
    'Ongoing maintenance, updates, and technical support for existing websites, applications, and custom software — whether we built it or not.';
  return {
    title,
    description,
    alternates: { canonical: `/${locale}/services/maintenance-technical-support`, languages: serviceLanguages('maintenance-technical-support') },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/services/maintenance-technical-support`,
      type: 'website',
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function MaintenanceTechnicalSupportPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (locale !== 'en') notFound();

  return <MaintenanceTechnicalSupportContent locale="en" />;
}
