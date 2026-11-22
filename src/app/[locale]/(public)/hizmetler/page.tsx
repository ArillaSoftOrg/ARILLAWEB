import type { Metadata } from "next";
import { getTranslations } from 'next-intl/server';
import { permanentRedirect } from "next/navigation";
import { SITE_URL } from "@/lib/constants";
import { buildAlternates } from "@/lib/seo/alternates";
import ServicesHubContent from "../services/HubContent";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
      const { locale } = await params;
      if (locale !== "tr") return {};
      const t = await getTranslations({ locale, namespace: 'pages.hizmetler' });
      return {
              title: t('title'),
              description: t('description'),
              alternates: buildAlternates({ trPath: '/hizmetler', enPath: '/services', locale }),
              openGraph: {
                        title: t('title'),
                        description: t('description'),
                        url: `${SITE_URL}/${locale}/hizmetler`,
                        type: 'website',
                        locale: 'tr_TR',
              },
              twitter: {
                        card: 'summary_large_image',
                        title: t('title'),
                        description: t('description'),
              },
      };
}

export default async function ServicesPage({ params }: Props) {
      const { locale } = await params;
      if (locale !== "tr") {
              permanentRedirect("/en/services");
      }

  return <ServicesHubContent locale="tr" />;
}
