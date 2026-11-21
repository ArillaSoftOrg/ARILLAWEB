import type { Variants } from 'framer-motion';

// Same easing/duration family as src/components/home/motion.ts, kept local so the
// hero fade-in has no travel on reduced-motion setups (framer-motion honours the OS setting
// for transforms when MotionConfig reducedMotion="user" is set; opacity-only fallback below).
export const heroStaggerGroup: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

export const heroFadeUpItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } },
};
