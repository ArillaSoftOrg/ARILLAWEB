'use client';

import { motion } from 'framer-motion';
import { Link } from '@/i18n/navigation';
import { linkLocaleFor } from '@/lib/seo/alternates';
import { ArrowRight } from 'lucide-react';
import { HomeButton } from '@/components/home/ui/HomeButton';
import { heroFadeUpItem, heroStaggerGroup } from '@/components/sections/product-hero-motion';
import '@/lib/home-fonts';

interface ProductHeroProps {
  badge?: string;
  title: string;
  description: string;
  primaryButton?: {
    label: string;
    href: string;
  };
  secondaryButton?: {
    label: string;
    href: string;
  };
  accentColor?: string; // legacy, ignored
  backgroundGradient?: string; // legacy, ignored
  image?: React.ReactNode;
}

/** Product / sector landing hero, built from the same tokens and type scale as the homepage hero. */
export default function ProductHero({
  badge,
  title,
  description,
  primaryButton,
  secondaryButton,
  image,
}: ProductHeroProps) {
  return (
    <section
      className="relative flex items-center overflow-x-hidden bg-home-surface-warm"
      style={{ minHeight: '100svh', overflowY: 'clip', paddingTop: 'var(--header-h)' }}
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center gap-10 px-5 py-12 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-16">
        <motion.div
          variants={heroStaggerGroup}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center gap-6 text-center lg:items-start lg:text-left"
        >
          {badge && (
            <motion.p
              variants={heroFadeUpItem}
              className="font-home-sans inline-flex rounded-home-full border border-home-border bg-home-bg px-3.5 py-1.5 text-xs font-medium text-home-fg"
            >
              {badge}
            </motion.p>
          )}

          <motion.h1
            variants={heroFadeUpItem}
            className="font-home-sans max-w-[560px] text-[36px] font-semibold leading-[40px] tracking-[-0.02em] text-home-fg sm:text-[48px] sm:leading-[52px] sm:tracking-[-0.03em]"
          >
            {title}
          </motion.h1>

          <motion.p
            variants={heroFadeUpItem}
            className="font-home-sans max-w-[52ch] text-[17px] leading-[26px] text-home-text-secondary sm:text-[18px] sm:leading-[28px]"
          >
            {description}
          </motion.p>

          {(primaryButton || secondaryButton) && (
            <motion.div variants={heroFadeUpItem} className="flex flex-col gap-3 sm:flex-row">
              {primaryButton && (
                <HomeButton variant="primary" asChild className="w-full sm:w-auto">
                  <Link href={primaryButton.href} locale={linkLocaleFor(primaryButton.href)}>
                    {primaryButton.label}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </HomeButton>
              )}
              {secondaryButton && (
                <HomeButton variant="outline" asChild className="w-full sm:w-auto">
                  <Link href={secondaryButton.href} locale={linkLocaleFor(secondaryButton.href)}>
                    {secondaryButton.label}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </HomeButton>
              )}
            </motion.div>
          )}
        </motion.div>

        {image && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full items-center justify-center"
          >
            {image}
          </motion.div>
        )}
      </div>
    </section>
  );
}
