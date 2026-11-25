import './globals.css';
import '@/lib/typography-fonts';

// No request APIs here (headers/cookies): they would make every page dynamic.
// `lang` defaults to the default locale; [locale]/layout.tsx corrects it for /en.
export default function RootLayout({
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
