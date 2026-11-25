import type { Metadata } from 'next';
import LocalizedNotFound from '@/components/layout/LocalizedNotFound';

export const metadata: Metadata = {
  title: '404',
  robots: { index: false, follow: false },
};

// Rendered inside the public layout (navbar + footer) when a page calls notFound().
export default function PublicNotFound() {
  return <LocalizedNotFound />;
}
