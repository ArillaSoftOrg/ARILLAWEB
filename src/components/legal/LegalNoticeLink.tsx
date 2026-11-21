'use client';

import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { LEGAL_PAGES_VISIBLE, LEGAL_PATHS } from '@/lib/legal/config';
import { cn } from '@/lib/utils';

/**
 * Reusable one-line notice that points to the KVKK Aydınlatma Metni.
 * Place it directly under a form's submit button.
 *
 * - Information only: it is NOT a consent checkbox and adds no form state.
 * - Renders nothing while the legal pages are not reachable (see
 *   LEGAL_PAGES_VISIBLE), so it can never create a broken link.
 * - Inherits the surrounding text colour; pass `className` to adjust it
 *   (e.g. `text-white/60` on dark forms).
 */
export function LegalNoticeLink({ className }: { className?: string }) {
  const locale = useLocale();
  if (!LEGAL_PAGES_VISIBLE) return null;

  const isTurkish = locale === 'tr';

  return (
    <p className={cn('mt-3 text-xs leading-5 opacity-75', className)}>
      {isTurkish ? 'Kişisel verileriniz ' : 'Your personal data is processed as described in the '}
      <Link href={LEGAL_PATHS.kvkk} locale="tr" className="underline underline-offset-2">
        {isTurkish ? 'KVKK Aydınlatma Metni' : 'KVKK Notice (Turkish)'}
      </Link>
      {isTurkish ? ' kapsamında işlenir.' : '.'}
    </p>
  );
}
