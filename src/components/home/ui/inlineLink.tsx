import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

/** Renderer for a `<tag>…</tag>` inside a translated sentence (next-intl `t.rich`). */
export function inlineLink(href: string) {
  return function InlineLink(chunks: ReactNode) {
    return (
      <Link href={href} className="focus-ring-lime font-medium text-home-fg underline underline-offset-4">
        {chunks}
      </Link>
    );
  };
}
