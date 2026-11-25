import type { ReactNode } from 'react';
import Navbar from '@/components/layout/Navbar';

type PublicShellProps = {
  children: ReactNode;
  developerLoginOnly?: boolean;
};

// Public-site frame: navbar + page column. Replaces BrandIntroShell — the
// first-visit logo intro hid page content (opacity 0) and delayed LCP.
export default function PublicShell({ children, developerLoginOnly = false }: PublicShellProps) {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar developerLoginOnly={developerLoginOnly} />
      <div className="flex flex-1 flex-col min-h-0">{children}</div>
    </div>
  );
}
