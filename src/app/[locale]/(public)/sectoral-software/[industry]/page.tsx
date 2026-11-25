import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SITE_URL } from '@/lib/constants';
import { getCatalogSectorBySlug } from '@/lib/project-actions';
import { getIndustryMeta, getServicesForIndustry, industryHref, t } from '@/lib/en-site-data';
import IndustryContent from './IndustryContent';
import { industryLanguages } from '@/lib/seo/alternates';

// Prerendered and refreshed hourly; admin writes revalidate immediately (revalidatePath("/", "layout")).
export const revalidate = 3600;
// Paths are rendered on first request, then served from the cache.
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; industry: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, industry: slug } = await params;
  const industry = getIndustryMeta(slug);
  if (!industry || locale !== 'en') return {};

  const title = `Software for ${t(industry.title, 'en')} Businesses`;
  const description = t(industry.summary, 'en');
  return {
    title,
    description,
    alternates: { canonical: `/${locale}${industryHref('en', industry)}`, languages: industryLanguages(industry) },
    openGraph: { title, description, url: `${SITE_URL}/${locale}${industryHref('en', industry)}`, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function IndustryPage({ params }: Props) {
  const { locale, industry: slug } = await params;
  setRequestLocale(locale);
  if (locale !== 'en') notFound();

  const industry = getIndustryMeta(slug);
  if (!industry) notFound();

  const relatedServices = getServicesForIndustry(industry);
  const catalogSector = industry.catalogSectorSlug ? await getCatalogSectorBySlug(industry.catalogSectorSlug) : null;
  const exampleProjects = (catalogSector?.projects.slice(0, 3) ?? []).map((project) => ({
    ...project,
    category: { name: catalogSector!.name, slug: catalogSector!.slug },
  }));

  return (
    <IndustryContent locale="en" industry={industry} relatedServices={relatedServices} exampleProjects={exampleProjects} />
  );
}
