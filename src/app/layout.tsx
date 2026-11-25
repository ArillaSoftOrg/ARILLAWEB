import './globals.css';
import '@/lib/typography-fonts';
import { headers } from 'next/headers';

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const hl = await headers();
  const locale = hl.get('x-locale') ?? 'tr';

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
