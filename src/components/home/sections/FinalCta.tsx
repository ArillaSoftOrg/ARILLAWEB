"use client";

import { Montserrat, Playfair_Display } from "next/font/google";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Link } from "@/i18n/navigation";
import { AnimatedSection } from "@/components/home/ui/AnimatedSection";
import { fadeUp } from "@/components/home/motion";
import { HomeButton } from "@/components/home/ui/HomeButton";
import "@/lib/home-fonts";

// latin-ext is required for Turkish characters (ı, ş, ğ, İ).
const playfair = Playfair_Display({ weight: "700", subsets: ["latin", "latin-ext"], display: "swap" });

const montserrat = Montserrat({ weight: "700", subsets: ["latin", "latin-ext"], display: "swap" });

export default function FinalCta() {
  const t = useTranslations("pages.home.sections.finalCta");

  return (
    <section className="relative overflow-hidden bg-home-primary">
      <AnimatedSection className="relative z-10 mx-auto flex min-h-[440px] max-w-[1100px] flex-col items-center justify-center px-5 py-14 text-center sm:min-h-[500px] sm:px-6 sm:py-16 lg:min-h-[540px] lg:py-16">
        <motion.h2
          variants={fadeUp}
          className={`${playfair.className} text-[52px] leading-[1.06] tracking-[-0.01em] text-home-primary-foreground sm:text-[72px] lg:text-[96px]`}
        >
          {t("heading")}
        </motion.h2>
        <motion.p
          variants={fadeUp}
          className={`${montserrat.className} mx-auto mt-5 max-w-2xl text-[22px] leading-9 sm:text-[26px] sm:leading-10 text-home-fg/80`}
        >
          {t("body")}
        </motion.p>
        <motion.div variants={fadeUp} className="mt-9">
          <HomeButton variant="dark" asChild className="px-8 text-base">
            <Link href="/kurumsal/iletisim" locale="tr">{t("cta")}</Link>
          </HomeButton>
        </motion.div>
      </AnimatedSection>
    </section>
  );
}
