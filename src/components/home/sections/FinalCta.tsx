"use client";

import { Montserrat, Playfair_Display } from "next/font/google";
import { useTranslations } from "next-intl";
import { m } from "framer-motion";
import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { AnimatedSection } from "@/components/home/ui/AnimatedSection";
import { fadeUp } from "@/components/home/motion";
import { HomeButton } from "@/components/home/ui/HomeButton";
import { COMPANY_CONTACT, whatsappUrl } from "@/lib/constants/company";
import "@/lib/home-fonts";

// latin-ext is required for Turkish characters (ı, ş, ğ, İ).
const playfair = Playfair_Display({ weight: "700", subsets: ["latin", "latin-ext"], display: "swap" });

const montserrat = Montserrat({ weight: "700", subsets: ["latin", "latin-ext"], display: "swap" });

// Secondary actions sit on the lime surface, so their hover flips to ink instead of lime.
const SECONDARY_ON_LIME =
  "w-full border-home-fg/40 hover:border-home-fg hover:bg-home-fg hover:text-home-text-inverse focus-visible:border-home-fg focus-visible:bg-home-fg focus-visible:text-home-text-inverse focus-visible:ring-home-fg sm:w-auto";

export default function FinalCta() {
  const t = useTranslations("pages.home.sections.finalCta");

  return (
    <section className="relative overflow-hidden bg-home-primary">
      <AnimatedSection className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-8 px-5 py-14 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14 lg:px-8 lg:py-20">
        <m.h2
          variants={fadeUp}
          className={`${playfair.className} text-balance text-[36px] leading-[1.1] tracking-[-0.01em] text-home-primary-foreground sm:text-[48px] lg:text-[56px] xl:text-[64px]`}
        >
          {t("heading")}
        </m.h2>

        <div className="flex flex-col items-start">
          <m.p
            variants={fadeUp}
            className={`${montserrat.className} max-w-[48ch] text-[17px] leading-[28px] text-home-fg/80 sm:text-[19px] sm:leading-[30px]`}
          >
            {t("body")}
          </m.p>

          <m.div variants={fadeUp} className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            <HomeButton variant="dark" asChild className="w-full px-8 text-base sm:w-auto">
              <Link href="/kurumsal/iletisim" locale="tr">
                {t("cta")}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </HomeButton>
            <HomeButton variant="outline" asChild className={SECONDARY_ON_LIME}>
              <a href={whatsappUrl(t("whatsappMessage"))} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={16} aria-hidden="true" />
                {t("whatsapp")}
              </a>
            </HomeButton>
          </m.div>

          <m.a
            variants={fadeUp}
            href={`tel:${COMPANY_CONTACT.phone.replace(/\s/g, "")}`}
            className="font-home-sans mt-5 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-home-fg underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-home-fg focus-visible:ring-offset-2 focus-visible:ring-offset-home-primary"
          >
            <Phone size={16} aria-hidden="true" />
            {t("phoneLabel")} {COMPANY_CONTACT.phoneDisplay}
          </m.a>
        </div>
      </AnimatedSection>
    </section>
  );
}
