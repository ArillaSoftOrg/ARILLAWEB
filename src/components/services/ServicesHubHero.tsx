"use client";

import { motion } from "framer-motion";
import { Link } from "@/i18n/navigation";
import { linkLocaleFor } from '@/lib/seo/alternates';
import { HomeButton } from "@/components/home/ui/HomeButton";
import { AnimatedSection } from "@/components/home/ui/AnimatedSection";
import { fadeUp } from "@/components/home/motion";
import "@/lib/home-fonts";

type Action = { label: string; href: string };

/**
 * Hub hero: the headline is the whole first screen, set large on the left;
 * intro and actions sit in a narrower right column, aligned to the headline's
 * baseline on desktop and stacked below it on mobile.
 */
export default function ServicesHubHero({
  heading,
  intro,
  primary,
  secondary,
}: {
  heading: string;
  intro: string;
  primary: Action;
  secondary: Action;
}) {
  return (
    <section
      className="bg-home-bg pb-12 sm:pb-16 lg:pb-20"
      style={{ paddingTop: "calc(var(--header-h) + 40px)" }}
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6 lg:px-8">
        <AnimatedSection className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end lg:gap-16">
          <motion.h1
            variants={fadeUp}
            className="font-home-sans text-[40px] font-semibold leading-[1.04] tracking-[-0.03em] text-home-fg sm:text-[56px] lg:text-[68px]"
          >
            {heading}
          </motion.h1>

          <motion.div variants={fadeUp} className="lg:pb-2">
            <p className="font-home-sans max-w-[48ch] text-[17px] leading-[27px] text-home-text-secondary sm:text-[18px] sm:leading-[29px]">
              {intro}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <HomeButton variant="primary" asChild className="w-full sm:w-auto">
                <Link href={primary.href} locale={linkLocaleFor(primary.href)}>{primary.label}</Link>
              </HomeButton>
              <HomeButton variant="outline" asChild className="w-full sm:w-auto">
                <Link href={secondary.href} locale={linkLocaleFor(secondary.href)}>{secondary.label}</Link>
              </HomeButton>
            </div>
          </motion.div>
        </AnimatedSection>
      </div>
    </section>
  );
}
