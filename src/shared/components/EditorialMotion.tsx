import React from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { cn } from '@/src/shared/lib/cn';

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Subtle, compositor-only scroll reveal that settles quickly and runs once.
 * Automatically disables transform motion when prefers-reduced-motion is active.
 */
export function EditorialReveal({
  children,
  className,
  delay = 0,
  y = 18,
}: EditorialRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.65, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface HairlineRuleProps {
  className?: string;
  gold?: boolean;
  delay?: number;
}

/**
 * Architectural hairline divider that smoothly scales across on reveal.
 */
export function HairlineRule({ className, gold = false, delay = 0 }: HairlineRuleProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      aria-hidden="true"
      initial={prefersReduced ? false : { scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.8, delay, ease: EDITORIAL_EASE }}
      className={cn(
        'h-px origin-right ltr:origin-left',
        gold ? 'bg-[#C9A24B]' : 'bg-white/10',
        className,
      )}
    />
  );
}

/**
 * Razor-thin gold scroll indicator anchored beneath the site header.
 */
export function ScrollProgressBar() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="h-[1.5px] w-full bg-[#C9A24B] origin-right ltr:origin-left pointer-events-none"
    />
  );
}

interface PageHeroBannerProps {
  indexLabel?: string;
  title: string;
  subtitle?: string;
  aside?: React.ReactNode;
  className?: string;
}

/**
 * Unified Editorial Luxury page header for inner public pages.
 */
export function PageHeroBanner({
  indexLabel,
  title,
  subtitle,
  aside,
  className,
}: PageHeroBannerProps) {
  const prefersReduced = useReducedMotion();

  return (
    <header className={cn('relative pb-10 sm:pb-14 mb-12 sm:mb-16 border-b border-white/10', className)}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center gap-4">
            <motion.span
              aria-hidden="true"
              initial={prefersReduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
              className="block w-12 h-px bg-[#C9A24B] origin-right ltr:origin-left"
            />
            {indexLabel ? (
              <span className="text-xs tracking-[0.22em] text-[#C9A24B] tabular-nums">
                {indexLabel}
              </span>
            ) : null}
          </div>

          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.06, ease: EDITORIAL_EASE }}
            className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-[#F5F1E6] leading-[1.12] text-balance"
          >
            {title}
          </motion.h1>

          {subtitle ? (
            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: EDITORIAL_EASE }}
              className="text-sm sm:text-base text-[#A8A39A] leading-relaxed max-w-2xl"
            >
              {subtitle}
            </motion.p>
          ) : null}
        </div>

        {aside ? (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18, ease: EDITORIAL_EASE }}
            className="lg:col-span-4 lg:text-end"
          >
            {aside}
          </motion.div>
        ) : null}
      </div>
    </header>
  );
}

/**
 * Formats a zero-padded 2-digit editorial index (e.g. "01", "02").
 */
export function formatEditorialIndex(idx: number): string {
  return String(idx + 1).padStart(2, '0');
}
