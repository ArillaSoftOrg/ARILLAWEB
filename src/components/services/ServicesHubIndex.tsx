import { ArrowUpRight, Globe, LayoutDashboard, LifeBuoy, Smartphone, Workflow, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import "@/lib/home-fonts";

export type HubIndexItem = {
  key: string;
  href: string;
  title: string;
  description: string;
};

export type HubIndexGroup = {
  key: string;
  title: string;
  items: HubIndexItem[];
};

// Keyed by the canonical service slug (ServiceSlug in en-site-data).
const ICONS: Record<string, LucideIcon> = {
  "website-web-application": Globe,
  "mobile-application": Smartphone,
  "custom-software-admin-panels": LayoutDashboard,
  "integrations-automation": Workflow,
  "maintenance-technical-support": LifeBuoy,
};

/**
 * Services index for the hub page: one wide, ruled row per service instead of a
 * grid of identical cards. The group name sits in a left column on desktop so the
 * rows get the full width; on hover a row fills lime and its arrow inverts.
 * Server component — hover is pure CSS, so no client JS is shipped for this block.
 */
export default function ServicesHubIndex({ groups, linkLabel }: { groups: HubIndexGroup[]; linkLabel: string }) {
  return (
    <section className="bg-home-bg pb-16 sm:pb-20 lg:pb-24">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6 lg:px-8">
        {groups.map((group) => (
          <div
            key={group.key}
            className="grid gap-6 border-t-2 border-home-fg pt-6 first:mt-0 [&:not(:first-child)]:mt-14 sm:pt-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:pt-10"
          >
            <h2 className="font-home-sans text-lg font-semibold tracking-[-0.01em] text-home-fg lg:sticky lg:top-28 lg:self-start">
              {group.title}
            </h2>

            <ul className="m-0 list-none border-t border-home-border p-0">
              {group.items.map((item) => {
                const Icon = ICONS[item.key];
                return (
                  <li key={item.key} className="border-b border-home-border">
                    <Link
                      href={item.href}
                      aria-label={`${item.title} — ${linkLabel}`}
                      className="focus-ring-lime group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-3 py-6 no-underline transition-colors duration-200 hover:bg-home-primary focus-visible:bg-home-primary sm:gap-x-6 sm:px-5 sm:py-8"
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-home-md border border-home-border-strong bg-home-bg text-home-fg transition-colors duration-200 group-hover:border-home-fg sm:h-14 sm:w-14">
                        {Icon && <Icon size={22} strokeWidth={1.75} aria-hidden="true" />}
                      </span>

                      <span className="min-w-0">
                        <span className="font-home-sans block text-[22px] font-semibold leading-[1.2] tracking-[-0.015em] text-home-fg sm:text-[28px]">
                          {item.title}
                        </span>
                        <span className="font-home-sans mt-1.5 block max-w-[60ch] text-[15px] leading-6 text-home-text-secondary transition-colors duration-200 group-hover:text-home-fg sm:text-base sm:leading-7">
                          {item.description}
                        </span>
                      </span>

                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 items-center justify-center rounded-home-full border border-home-fg text-home-fg transition-colors duration-200 group-hover:bg-home-fg group-hover:text-home-primary sm:h-12 sm:w-12"
                      >
                        <ArrowUpRight
                          size={20}
                          strokeWidth={1.75}
                          className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
