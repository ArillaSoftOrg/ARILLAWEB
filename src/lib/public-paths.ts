import { routing } from '@/i18n/routing';

/** `/tr/kurumsal/blog/` -> `/kurumsal/blog`; `/tr` -> `/`. Safe on server and client. */
export function stripLocale(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);
  const first = segments[0];

  if (routing.locales.includes(first as (typeof routing.locales)[number])) {
    const withoutLocale = `/${segments.slice(1).join('/')}`;
    return withoutLocale === '/' ? '/' : withoutLocale.replace(/\/$/, '');
  }

  return pathname.replace(/\/$/, '') || '/';
}

/** FAQ admin page key (see FAQ_PAGES) for a locale-stripped public path, or null. */
export function publicPathToSlug(publicPath: string): string | null {
  if (publicPath === '/' || publicPath === '') return 'home';
  if (publicPath.startsWith('/sektorel-yazilimlar/randevu-sistemi/klinik')) return 'klinik-randevu';
  if (publicPath.startsWith('/sektorel-yazilimlar/randevu-sistemi/kuafor')) return 'kuafor-randevu';
  if (publicPath.startsWith('/sektorel-yazilimlar/randevu-sistemi/guzellik')) return 'guzellik-merkezi';
  if (publicPath.startsWith('/sektorel-yazilimlar/randevu-sistemi')) return 'randevu';
  if (publicPath.startsWith('/sektorel-yazilimlar/qr-menu')) return 'qr-menu';
  if (publicPath.startsWith('/teklif-al')) return 'teklif-al';
  if (publicPath.startsWith('/kurumsal/iletisim')) return 'iletisim';
  return null;
}

/**
 * Ad / conversion landing pages: no newsletter, FAQ block or full footer under the form, only the
 * slim legal bar, so nothing competes with the single call to action.
 */
export function isLeanLandingPath(publicPath: string): boolean {
  return publicPath === '/teklif-al';
}

export function isBlogPublicPath(publicPath: string): boolean {
  return publicPath === '/kurumsal/blog' || publicPath.startsWith('/kurumsal/blog/');
}
