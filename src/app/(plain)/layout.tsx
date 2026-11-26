import '../globals.css';
import '@/lib/typography-fonts';

// Root layout for the non-localized areas (/admin, /last-hope). The public site's root
// layout is [locale]/layout.tsx, which sets <html lang> per locale.
export default function PlainRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
