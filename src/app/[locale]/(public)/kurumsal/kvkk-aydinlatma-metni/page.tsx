import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal/LegalPage';
import { guardLegalPage } from '@/lib/legal/guard';
import { legalMetadata } from '@/lib/legal/metadata';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return legalMetadata('kvkk', locale);
}

export default async function KvkkNoticePage({ params }: Props) {
  const { locale } = await params;
  guardLegalPage(locale, 'kvkk');
  return <LegalPage docId="kvkk" />;
}
