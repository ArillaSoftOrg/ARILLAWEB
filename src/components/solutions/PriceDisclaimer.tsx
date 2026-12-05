import type { Locale } from "@/lib/solutions";
import "@/lib/home-fonts";

const COPY: Record<Locale, string> = {
  tr: "Gösterilen fiyatlar başlangıç fiyatlarıdır; kesin teklif, teslim süresi ve revizyon hakkı proje kapsamına göre birlikte belirlenir.",
  en: "Prices shown are starting prices; the final quote, delivery time, and revision count are set together based on project scope.",
};

export function PriceDisclaimer({ locale, className = "" }: { locale: Locale; className?: string }) {
  return (
    <p className={`font-home-sans text-xs leading-5 text-home-text-muted ${className}`}>{COPY[locale]}</p>
  );
}
