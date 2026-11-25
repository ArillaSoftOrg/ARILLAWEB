import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal/LegalPage';
import { guardLegalPage } from '@/lib/legal/guard';
import { legalMetadata } from '@/lib/legal/metadata';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return legalMetadata('privacy', locale);
}

export default async function PrivacyPolicyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  guardLegalPage(locale, 'privacy');
  return <LegalPage docId="privacy" />;
}
