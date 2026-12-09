import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { cn } from '@/src/shared/lib/cn';

export const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Smooth compositor-only scroll reveal that settles cleanly once in view.
 */
export function EditorialReveal({
  children,
  className,
  delay = 0,
  y = 24,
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
      transition={{ duration: 0.75, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MaskedHeadlineRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}

/**
 * Luxury magazine headline reveal: text glides up smoothly from behind an overflow mask.
 */
export function MaskedHeadlineReveal({
  children,
  className,
  delay = 0,
  immediate = false,
}: MaskedHeadlineRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={cn('overflow-hidden pb-1', className)}>
      <motion.div
        initial={{ y: '105%', opacity: 0.001 }}
        animate={immediate ? { y: '0%', opacity: 1 } : undefined}
        whileInView={immediate ? undefined : { y: '0%', opacity: 1 }}
        viewport={immediate ? undefined : { once: true, amount: 0.25 }}
        transition={{ duration: 0.85, delay, ease: EDITORIAL_EASE }}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface CurtainImageRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Editorial photographic reveal with subtle clip-path curtain & gentle settle zoom.
 */
export function CurtainImageReveal({
  children,
  className,
  delay = 0,
}: CurtainImageRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, clipPath: 'inset(8% 0% 0% 0%)', scale: 1.04 }}
      whileInView={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.95, delay, ease: EDITORIAL_EASE }}
      className={cn('overflow-hidden', className)}
    >
      {children}
    </motion.div>
  );
}

interface ParallaxFrameProps {
  children: React.ReactNode;
  className?: string;
  offsetPercent?: number;
}

/**
 * Scroll-linked vertical parallax frame using GPU-accelerated transform only.
 */
export function ParallaxFrame({
  children,
  className,
  offsetPercent = 7,
}: ParallaxFrameProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [`-${offsetPercent}%`, `${offsetPercent}%`]);

  return (
    <div ref={ref} className={cn('relative overflow-hidden', className)}>
      {prefersReduced ? (
        <div className="w-full h-full">{children}</div>
      ) : (
        <motion.div style={{ y }} className="w-full h-[116%] -mt-[8%] will-change-transform">
          {children}
        </motion.div>
      )}
    </div>
  );
}

/**
 * Architectural gold corner accents that draw into view on parent .group hover.
 */
export function CornerBrackets({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 z-10', className)}>
      <span className="absolute top-2.5 start-2.5 w-4 h-4 border-t border-s border-[#C9A24B] opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300 ease-out" />
      <span className="absolute bottom-2.5 end-2.5 w-4 h-4 border-b border-e border-[#C9A24B] opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300 ease-out" />
    </div>
  );
}

interface HairlineRuleProps {
  className?: string;
  gold?: boolean;
  delay?: number;
}

/**
 * Architectural hairline divider that glides open across on scroll reveal.
 */
export function HairlineRule({ className, gold = false, delay = 0 }: HairlineRuleProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      aria-hidden="true"
      initial={prefersReduced ? false : { scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.85, delay, ease: EDITORIAL_EASE }}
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

interface LuxuryMarqueeProps {
  items: string[];
  className?: string;
}

/**
 * Slow, continuous 5-star hospitality marquee ribbon with gold diamond separators.
 */
export function LuxuryMarquee({ items, className }: LuxuryMarqueeProps) {
  if (items.length === 0) return null;
  const doubled = [...items, ...items];

  return (
    <div
      aria-hidden="true"
      className={cn(
        'luxury-marquee-group overflow-hidden border-b border-white/10 bg-[#11100E] py-4 select-none',
        className,
      )}
    >
      <div className="flex w-max animate-luxury-marquee">
        {doubled.map((item, idx) => (
          <div key={`${item}-${idx}`} className="flex items-center shrink-0">
            <span className="px-7 text-xs sm:text-[13px] tracking-[0.14em] text-[#D5CFC2] whitespace-nowrap">
              {item}
            </span>
            <span className="text-[10px] text-[#C9A24B]">✦</span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface PageTransitionProps {
  children: React.ReactNode;
  routeKey: string;
}

/**
 * Subtle route entrance animation for public pages.
 */
export function PageTransition({ children, routeKey }: PageTransitionProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <>{children}</>;
  }

  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
    >
      {children}
    </motion.div>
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
 * Unified 5-Star Editorial Luxury page header for inner public pages.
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
              transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
              className="block w-14 h-px bg-[#C9A24B] origin-right ltr:origin-left"
            />
            {indexLabel ? (
              <motion.span
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="text-xs tracking-[0.24em] text-[#C9A24B] tabular-nums"
              >
                {indexLabel}
              </motion.span>
            ) : null}
          </div>

          <MaskedHeadlineReveal immediate delay={0.05}>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-bold text-[#F5F1E6] leading-[1.12] text-balance">
              {title}
            </h1>
          </MaskedHeadlineReveal>

          {subtitle ? (
            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.18, ease: EDITORIAL_EASE }}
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
            transition={{ duration: 0.65, delay: 0.22, ease: EDITORIAL_EASE }}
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
