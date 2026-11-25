'use client';

import { usePathname } from 'next/navigation';
import NotFoundContent from '@/components/layout/NotFoundContent';

// Not-found boundaries are rendered as part of every page's server tree, so reading the
// locale on the server (headers()) would make every page dynamic. The URL prefix is
// enough: /en/... -> English, everything else -> Turkish.
export default function LocalizedNotFound() {
  const pathname = usePathname() ?? '/';
  const locale = pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'tr';
  return <NotFoundContent locale={locale} />;
}
