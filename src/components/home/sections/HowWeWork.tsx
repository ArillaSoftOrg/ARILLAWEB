"use client";

import { useTranslations } from "next-intl";
import { m } from "framer-motion";
import { AnimatedSection } from "@/components/home/ui/AnimatedSection";
import { fadeUp, fadeUpItem } from "@/components/home/motion";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { HOW_WE_WORK_STEP_ICONS } from "@/components/home/sections/data";
import "@/lib/home-fonts";

// `id` is a stable slug (unrelated to display order or locale) so this data
// shape can later be matched 1:1 against a real customer project-status
// system without renumbering — number/title/description/deliverables are
// display-only.
type Step = { id: string; number: string; title: string; description: string; deliverables: string[] };

export default function HowWeWork() {
  const t = useTranslations("pages.home.sections.howWeWork");
  const steps = t.raw("steps") as Step[];
  return (
    <section className="bg-home-surface-warm py-14 sm:py-16 lg:py-24">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6 lg:px-8">
        <AnimatedSection className="mx-auto mb-8 max-w-2xl text-center sm:mb-10 lg:mb-12">
          <m.h2
            variants={fadeUp}
            className="font-home-sans text-[32px] font-semibold leading-[1.16] tracking-[-0.02em] text-home-fg sm:text-[44px] sm:leading-[1.14] sm:tracking-[-0.025em]"
          >
            {t("heading")}
          </m.h2>
          <m.p
            variants={fadeUp}
            className="font-home-sans mx-auto mt-5 max-w-2xl text-[17px] leading-7 text-home-text-secondary"
          >
            {t("body")}
          </m.p>
        </AnimatedSection>

        {/* Desktop: all steps at a glance. */}
        <ol className="hidden grid-cols-3 gap-4 lg:grid">
          {steps.map((step) => {
            const Icon = HOW_WE_WORK_STEP_ICONS[step.id];
            return (
              <li key={step.id} className="rounded-home-xl border border-home-border bg-home-bg p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-home-md bg-home-primary-soft text-home-fg">
                    {Icon && <Icon size={20} strokeWidth={1.75} />}
                  </span>
                  <span className="font-home-sans text-sm font-semibold tabular-nums text-home-text-subtle">{step.number}</span>
                </div>
                <h3 className="font-home-sans mt-4 text-lg font-semibold text-home-fg">{step.title}</h3>
                <p className="font-home-sans mt-2 text-[15px] leading-6 text-home-text-secondary">{step.description}</p>
                <p className="font-home-sans mt-3 text-xs leading-5 text-home-text-subtle">{step.deliverables.join(" · ")}</p>
              </li>
            );
          })}
        </ol>

        {/* Mobile / tablet: compact accordion timeline — titles always
            readable, tapping one opens its description + deliverables;
            type="single" collapsible keeps at most one open at a time. */}
        <Accordion type="single" collapsible className="flex flex-col lg:hidden">
          {steps.map((step, index) => {
            const Icon = HOW_WE_WORK_STEP_ICONS[step.id];
            return (
              <AnimatedSection key={step.id} variants={fadeUpItem}>
                <AccordionItem value={step.id} className="border-none">
                  <div className="flex gap-4 pb-6 last:pb-0">
                    <div className="flex flex-col items-center">
                      <span className="font-home-sans flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-home-full bg-home-primary text-sm font-semibold text-home-primary-foreground">
                        {step.number}
                      </span>
                      {index < steps.length - 1 && (
                        <span className="mt-2 w-px flex-1 bg-home-border" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <AccordionTrigger className="focus-ring-lime w-full py-0 font-home-sans text-lg font-semibold text-home-fg hover:text-home-fg [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0 [&>svg]:text-home-text-subtle">
                        <span className="flex items-center gap-2.5">
                          {Icon && <Icon size={16} strokeWidth={2} className="text-home-text-subtle" />}
                          {step.title}
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="pb-0 text-home-text-secondary">
                        <p className="font-home-sans mt-1.5 text-[15px] leading-6 text-home-text-secondary">
                          {step.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {step.deliverables.map((item) => (
                            <span
                              key={item}
                              className="font-home-sans rounded-home-full border border-home-border bg-home-surface px-2.5 py-1 text-xs font-medium text-home-fg"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </AccordionContent>
                    </div>
                  </div>
                </AccordionItem>
              </AnimatedSection>
            );
          })}
        </Accordion>
      </div>
    </section>
  );
}
