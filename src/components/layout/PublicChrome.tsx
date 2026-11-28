'use client';

import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import Footer from '@/components/layout/Footer';

// Shown only on some pages: separate chunks, downloaded only where they render
// (still server-rendered, so the HTML is unchanged). Static imports here would ship
// them, plus the newsletter form and FAQ accordion code, to every page.
const FAQSection = dynamic(() => import('@/components/layout/FAQSection'));
const NewsletterSection = dynamic(() => import('@/components/layout/NewsletterSection'));
const LegalLinksBar = dynamic(() => import('@/components/legal/LegalLinksBar'));
import { LEGAL_PAGES_VISIBLE, isLegalPath } from '@/lib/legal/config';
import { isBlogPublicPath, isLeanLandingPath, publicPathToSlug, stripLocale } from '@/lib/public-paths';
import type { PublicFaq } from '@/lib/faq-actions';

type PublicChromeProps = {
  children: ReactNode;
  /** Announcement bar element (server-rendered by the layout). */
  announcement: ReactNode;
  /** Maintenance screen, or null when the site is live / an admin is previewing. */
  maintenance: ReactNode | null;
  faqs: PublicFaq[];
};

/**
 * Path-dependent parts of the public frame. The layout is prerendered once for every
 * path, so it cannot branch on the URL itself; usePathname() is available during SSR,
 * so the HTML is the same as when the layout read the x-pathname header.
 */
export default function PublicChrome({ children, announcement, maintenance, faqs }: PublicChromeProps) {
  const publicPath = stripLocale(usePathname() ?? '/');
  const isBlogPath = isBlogPublicPath(publicPath);
  const isHomePath = publicPath === '/';
  const isLegalPage = isLegalPath(publicPath);
  // Legal pages stay reachable during maintenance (only once they are published,
  // see LEGAL_PAGES_VISIBLE), so privacy information is never taken offline.
  const showMaintenance = maintenance !== null && !(isLegalPage && LEGAL_PAGES_VISIBLE);
  const isLeanPath = isLeanLandingPath(publicPath);
  const showPageExtras = !showMaintenance && !isBlogPath && !isHomePath && !isLegalPage && !isLeanPath;

  // Admin-managed FAQs are shown only on the pages the FAQ admin lets you pick (FAQ_PAGES).
  const faqSlug = showPageExtras ? publicPathToSlug(publicPath) : null;
  const pageFaqs = faqSlug
    ? faqs
        .filter((f) => f.page === faqSlug || f.page === 'global')
        .map(({ question, answer }) => ({ question, answer }))
    : [];

  return (
    <>
      {!showMaintenance && announcement}
      <main className="flex-1" style={{ paddingTop: 'var(--bar-h, 0px)' }}>
        {showMaintenance ? maintenance : children}
      </main>
      {showPageExtras && <FAQSection faqs={pageFaqs} />}
      {showPageExtras && <NewsletterSection />}
      {!showMaintenance && !isBlogPath && !isLeanPath && <Footer />}
      {/* Blog and lean landing pages hide the full Footer; keep cookie preferences and legal links reachable. */}
      {!showMaintenance && (isBlogPath || isLeanPath) && <LegalLinksBar />}
    </>
  );
}
