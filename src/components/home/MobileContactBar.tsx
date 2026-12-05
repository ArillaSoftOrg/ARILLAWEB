"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FileText, MessageCircle, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useCookieConsentContext } from "@/components/cookie/CookieConsentProvider";
import { COMPANY_CONTACT, whatsappUrl } from "@/lib/constants/company";

const ITEM = "focus-ring-lime flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-home-full text-sm font-semibold";

/**
 * Phone/tablet quick-contact bar. Shown once the hero is scrolled past, never on top of the
 * cookie banner, and hidden near the page end so it does not cover the footer.
 * WhatsApp / phone clicks are measured by the document-level `contact_click` listener
 * (ConsentedScripts), so nothing is tracked here.
 */
export default function MobileContactBar() {
  const locale = useLocale();
  const t = useTranslations("pages.home.sections");
  const { isMounted, consentRecord } = useCookieConsentContext();
  const [inRange, setInRange] = useState(false);

  useEffect(() => {
    const update = () => {
      const rest = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
      setInRange(window.scrollY > window.innerHeight * 0.8 && rest > 480);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const visible = locale === "tr" && isMounted && consentRecord.hasDecided && inRange;

  // Lifts the chat button above the bar (see SupportChatWidget).
  useEffect(() => {
    if (!visible) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const root = document.documentElement.style;
    const apply = () => root.setProperty("--mbar-h", desktop.matches ? "0px" : "68px");
    apply();
    desktop.addEventListener("change", apply);
    return () => {
      desktop.removeEventListener("change", apply);
      root.removeProperty("--mbar-h");
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <nav
      aria-label={t("decisionGuide.mobileBar.label")}
      className="font-home-sans fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-home-border bg-home-bg px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] lg:hidden"
    >
      <Link href="/teklif-al" className={`${ITEM} bg-home-fg text-home-text-inverse`}>
        <FileText size={16} aria-hidden="true" />
        {t("decisionGuide.mobileBar.quote")}
      </Link>
      <a
        href={whatsappUrl(t("finalCta.whatsappMessage"))}
        target="_blank"
        rel="noopener noreferrer"
        className={`${ITEM} border border-home-border-strong text-home-fg`}
      >
        <MessageCircle size={16} aria-hidden="true" />
        {t("decisionGuide.mobileBar.whatsapp")}
      </a>
      <a href={`tel:${COMPANY_CONTACT.phone.replace(/\s/g, "")}`} className={`${ITEM} border border-home-border-strong text-home-fg`}>
        <Phone size={16} aria-hidden="true" />
        {t("decisionGuide.mobileBar.call")}
      </a>
    </nav>
  );
}
