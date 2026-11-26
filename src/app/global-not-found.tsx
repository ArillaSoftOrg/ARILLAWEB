import './globals.css';
import '@/lib/typography-fonts';
import type { Metadata } from 'next';
import LocalizedNotFound from '@/components/layout/LocalizedNotFound';

export const metadata: Metadata = {
  title: '404 | Arillasoft',
  robots: { index: false, follow: false },
};

// Fallback for URLs that match no route at all (no locale layout, so no navbar/footer).
export default function GlobalNotFound() {
  return (
    <html lang="tr">
      <body>
        <LocalizedNotFound />
      </body>
    </html>
  );
}
