import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { HomeButton } from "@/components/home/ui/HomeButton";
import "@/lib/home-fonts";

type Option = { id: string; title: string; items: string[] };
type Step = { title: string; description: string };

// Turkish only (English is switched off). No entrance animation: plain content in the HTML.
export default function DecisionGuide() {
  const locale = useLocale();
  const t = useTranslations("pages.home.sections");
  if (locale !== "tr") return null;

  const options = t.raw("decisionGuide.options") as Option[];
  const steps = t.raw("decisionGuide.steps") as Step[];
  const factors = t.raw("decisionGuide.priceFactors") as string[];

  return (
    <section className="font-home-sans bg-home-surface-warm py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-[1080px] px-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-[32px] font-semibold leading-[1.16] tracking-[-0.02em] text-home-fg sm:text-[44px]">
            {t("decisionGuide.heading")}
          </h2>
          <p className="mt-5 text-[17px] leading-7 text-home-text-secondary">{t("decisionGuide.body")}</p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {options.map((option) => (
            <div key={option.id} className="rounded-home-xl border border-home-border bg-home-bg p-6 sm:p-7">
              <h3 className="text-xl font-semibold text-home-fg">{option.title}</h3>
              <ul className="mt-4 flex flex-col gap-3">
                {option.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[15px] leading-6 text-home-text-secondary">
                    <Check size={16} strokeWidth={2.5} aria-hidden="true" className="mt-1 shrink-0 text-home-fg" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <h3 className="mt-12 text-center text-2xl font-semibold text-home-fg">{t("decisionGuide.stepsHeading")}</h3>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-home-xl border border-home-border bg-home-bg p-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-home-full bg-home-primary text-sm font-semibold text-home-primary-foreground">
                {index + 1}
              </span>
              <p className="mt-4 font-semibold text-home-fg">{step.title}</p>
              <p className="mt-2 text-[15px] leading-6 text-home-text-secondary">{step.description}</p>
            </li>
          ))}
        </ol>

        <div className="mt-12 flex flex-col items-center text-center">
          <h3 className="text-2xl font-semibold text-home-fg">{t("decisionGuide.priceHeading")}</h3>
          <ul className="mt-5 flex flex-wrap justify-center gap-2">
            {factors.map((factor) => (
              <li key={factor} className="rounded-home-full border border-home-border bg-home-bg px-4 py-2 text-sm font-medium text-home-fg">
                {factor}
              </li>
            ))}
          </ul>
          <HomeButton variant="dark" asChild className="mt-8 w-full px-8 sm:w-auto">
            <Link href="/teklif-al">
              {t("decisionGuide.cta")}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </HomeButton>
        </div>
      </div>
    </section>
  );
}
