'use client';

import { LazyMotion } from 'framer-motion';
import type { ReactNode } from 'react';

/**
 * framer-motion's slim mode: components use `m.*` instead of `motion.*`, and only the
 * DOM animation features (variants, animate/exit, AnimatePresence, hover/tap/inView)
 * are bundled — no layout animations or drag. `strict` throws if a full `motion.*`
 * component is rendered inside, so a missed conversion is caught immediately.
 * Every `m.*` component must render inside this provider (the public layout wraps
 * the whole site in it); outside it, `m.*` elements would not animate.
 */
// Loaded as a separate chunk after hydration so the animation features stay off the critical path.
const loadFeatures = () => import('./motionFeatures').then((mod) => mod.default);

export default function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      {children}
    </LazyMotion>
  );
}
