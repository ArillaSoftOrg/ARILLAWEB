import { languageAlternates } from "@/lib/seo/alternates";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SITE_URL } from "@/lib/constants";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import ServiceJsonLd from "@/components/seo/ServiceJsonLd";
import { SolutionDetailContent } from "@/components/solutions/SolutionDetailContent";
import { getAllSolutionSlugs, getSolutionBySlug, getCategoryById } from "@/lib/solutions";

type Props = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return getAllSolutionSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const solution = getSolutionBySlug(slug);
  if (!solution) return {};

  // "Paketi" distinguishes this priced-package page's <title> from the
  // capability/informational page for the same topic elsewhere on the site
  // (e.g. /cozumler/online-randevu-sistemi vs /sektorel-yazilimlar/randevu-sistemi
  // otherwise render the identical literal title — caught by
  // scripts/seo/validate-urls.mjs's duplicate-title check).
  const title = `${solution.title.tr} Paketi`;
  const description = solution.shortDescription.tr;

  return {
    title,
    description,
    alternates: {
      canonical: `/tr/cozumler/${slug}`,
      languages: languageAlternates({ tr: `/tr/cozumler/${slug}`, en: `/en/solutions/${slug}`, "x-default": `/tr/cozumler/${slug}` }),
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/cozumler/${slug}`,
      type: "website",
      locale: "tr_TR",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CozumlerDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (locale !== "tr") notFound();

  const solution = getSolutionBySlug(slug);
  if (!solution) notFound();

  const t = await getTranslations({ locale, namespace: "pages.solutions" });
  const category = getCategoryById(solution.category);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { label: "Anasayfa", href: "/" },
          { label: t("title"), href: "/cozumler" },
          { label: solution.title.tr },
        ]}
      />
      <ServiceJsonLd
        name={solution.title.tr}
        description={solution.shortDescription.tr}
        url={`/cozumler/${slug}`}
      />
      <SolutionDetailContent
        solution={solution}
        locale="tr"
        basePath="/cozumler"
        categoryName={category.name.tr}
        copy={{
          featuresHeading: t("detail.featuresHeading"),
          extrasHeading: t("detail.extrasHeading"),
          requirementsHeading: t("detail.requirementsHeading"),
          suitableForHeading: t("detail.suitableForHeading"),
          processHeading: t("detail.processHeading"),
          deliverablesHeading: t("detail.deliverablesHeading"),
          faqHeading: t("detail.faqHeading"),
          tiersHeading: t("detail.tiersHeading"),
          ctaHeading: t("detail.ctaHeading"),
          ctaBody: t("detail.ctaBody"),
          backToCatalog: t("backToCatalog"),
          otherSolutionsCta: t("detail.otherSolutionsCta"),
        }}
      />
    </>
  );
}
