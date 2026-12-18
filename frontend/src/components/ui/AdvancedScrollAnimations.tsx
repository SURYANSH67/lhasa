'use client';

import React, { useRef, useEffect, useState } from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
  useMotionValue,
  useSpring,
} from 'framer-motion';
import { cn } from '@/lib/utils';

interface ScrollRevealMotionProps {
  children: React.ReactNode;
  className?: string;
  direction?: 'up' | 'down' | 'left' | 'right' | 'scale' | 'rotate';
  distance?: number;
  delay?: number;
  duration?: number;
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  staggerChildren?: number;
  staggerDirection?: number;
}

export function ScrollRevealMotion({
  children,
  className,
  direction = 'up',
  distance = 36,
  delay = 0,
  duration = 0.75,
  once = true,
  threshold = 0.02,
  rootMargin = '120px 0px 120px 0px',
}: ScrollRevealMotionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setIsInView(true);
      return;
    }

    // Reveal immediately if already near or inside viewport
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 120) {
      setIsInView(true);
      if (once) return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          if (once) observer.unobserve(entry.target);
        } else if (!once) {
          setIsInView(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, threshold, rootMargin]);

  const baseTransition = {
    duration,
    ease: [0.16, 1, 0.3, 1] as const,
    delay,
  };

  const getVariants = () => {
    switch (direction) {
      case 'up':
        return {
          hidden: { opacity: 0, y: distance },
          visible: { opacity: 1, y: 0, transition: baseTransition },
        };
      case 'down':
        return {
          hidden: { opacity: 0, y: -distance },
          visible: { opacity: 1, y: 0, transition: baseTransition },
        };
      case 'left':
        return {
          hidden: { opacity: 0, x: distance },
          visible: { opacity: 1, x: 0, transition: baseTransition },
        };
      case 'right':
        return {
          hidden: { opacity: 0, x: -distance },
          visible: { opacity: 1, x: 0, transition: baseTransition },
        };
      case 'scale':
        return {
          hidden: { opacity: 0, scale: 0.94 },
          visible: { opacity: 1, scale: 1, transition: baseTransition },
        };
      case 'rotate':
        return {
          hidden: { opacity: 0, rotate: -3, scale: 0.96 },
          visible: { opacity: 1, rotate: 0, scale: 1, transition: baseTransition },
        };
      default:
        return {
          hidden: { opacity: 0, y: distance },
          visible: { opacity: 1, y: 0, transition: baseTransition },
        };
    }
  };

  return (
    <motion.div
      ref={ref}
      className={cn('will-change-transform', className)}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      variants={getVariants()}
    >
      {children}
    </motion.div>
  );
}

// Parallax component using Framer Motion
interface ParallaxMotionProps {
  children: React.ReactNode;
  className?: string;
  speed?: number;
  offsetY?: number;
}

export function ParallaxMotion({
  children,
  className,
  speed = 0.25,
  offsetY = 0,
}: ParallaxMotionProps) {
  const { scrollY } = useScroll();
  const [viewportHeight, setViewportHeight] = useState(800);

  useEffect(() => {
    setViewportHeight(window.innerHeight || 800);
  }, []);

  const y = useTransform(scrollY, [0, viewportHeight * 2], [offsetY, offsetY + speed * 140]);

  return (
    <motion.div className={cn('will-change-transform', className)} style={{ y }}>
      {children}
    </motion.div>
  );
}

// Parallax with scroll progress
interface ParallaxProgressProps {
  children: React.ReactNode;
  className?: string;
  start?: number;
  end?: number;
  yRange?: [number, number];
  xRange?: [number, number];
  scaleRange?: [number, number];
  rotateRange?: [number, number];
  opacityRange?: [number, number];
}

export function ParallaxProgress({
  children,
  className,
  yRange = [0, 0],
  xRange = [0, 0],
  scaleRange = [1, 1],
  rotateRange = [0, 0],
  opacityRange = [1, 1],
}: ParallaxProgressProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], yRange);
  const x = useTransform(scrollYProgress, [0, 1], xRange);
  const scale = useTransform(scrollYProgress, [0, 1], scaleRange);
  const rotate = useTransform(scrollYProgress, [0, 1], rotateRange);
  const opacity = useTransform(scrollYProgress, [0, 1], opacityRange);

  return (
    <motion.div
      ref={ref}
      className={cn('will-change-transform', className)}
      style={{ y, x, scale, rotate, opacity }}
    >
      {children}
    </motion.div>
  );
}

// Text reveal by word/char with safe JSX child fallback
interface TextRevealMotionProps {
  children: React.ReactNode;
  className?: string;
  splitBy?: 'word' | 'char' | 'line';
  delay?: number;
  stagger?: number;
  threshold?: number;
  rootMargin?: string;
  as?: React.ElementType;
}

export function TextRevealMotion({
  children,
  className,
  splitBy = 'word',
  delay = 0,
  stagger = 0.04,
  threshold = 0.02,
  rootMargin = '100px 0px 100px 0px',
  as = 'span',
}: TextRevealMotionProps) {
  const ref = useRef<HTMLElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setIsInView(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 100) {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  const Tag = as;

  // If children contain JSX elements (e.g. <em>), reveal gracefully without String(children) corruption
  if (typeof children !== 'string') {
    return (
      <Tag ref={ref} className={cn('inline-block', className)}>
        <motion.span
          initial={{ opacity: 0, y: 14 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{
            delay,
            duration: 0.65,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="inline-block"
        >
          {children}
        </motion.span>
      </Tag>
    );
  }

  const parts =
    splitBy === 'char'
      ? children.split('')
      : splitBy === 'line'
      ? children.split('\n')
      : children.split(' ');

  return (
    <Tag ref={ref} className={cn('inline-block', className)}>
      {parts.map((part, index) => (
        <motion.span
          key={index}
          initial={{ opacity: 0, y: splitBy === 'line' ? 20 : 8 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={{
            delay: delay + Math.min(index, 24) * stagger,
            duration: 0.55,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{ display: splitBy === 'line' ? 'block' : 'inline-block' }}
        >
          {part === ' ' && splitBy === 'char' ? '\u00A0' : part}
          {splitBy === 'word' && index < parts.length - 1 ? '\u00A0' : null}
        </motion.span>
      ))}
    </Tag>
  );
}

// Magnetic hover effect with Framer Motion
interface MagneticMotionProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  bounds?: number;
}

export function MagneticMotion({
  children,
  className,
  strength = 0.25,
  bounds = 80,
}: MagneticMotionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 280, damping: 24 });
  const springY = useSpring(y, { stiffness: 280, damping: 24 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = Math.max(-bounds, Math.min(bounds, e.clientX - rect.left - rect.width / 2));
    const dy = Math.max(-bounds, Math.min(bounds, e.clientY - rect.top - rect.height / 2));
    x.set(dx * strength);
    y.set(dy * strength);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn('will-change-transform', className)}
      style={{ x: springX, y: springY }}
    >
      {children}
    </motion.div>
  );
}

// Mouse-follow tilt effect using motion values (zero rAF leak / zero re-render loop)
interface TiltMotionProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  perspective?: number;
  scale?: number;
}

export function TiltMotion({
  children,
  className,
  maxTilt = 4,
  perspective = 1000,
  scale = 1.01,
}: TiltMotionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawScale = useMotionValue(1);

  const rotateX = useSpring(rawX, { stiffness: 220, damping: 26 });
  const rotateY = useSpring(rawY, { stiffness: 220, damping: 26 });
  const smoothScale = useSpring(rawScale, { stiffness: 240, damping: 24 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    rawX.set(-py * maxTilt * 2);
    rawY.set(px * maxTilt * 2);
    rawScale.set(scale);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    rawScale.set(1);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn('will-change-transform', className)}
      style={{
        transformPerspective: perspective,
        rotateX,
        rotateY,
        scale: smoothScale,
      }}
    >
      {children}
    </motion.div>
  );
}

// Scroll progress bar with Framer Motion
export function ScrollProgressBarMotion() {
  const { scrollYProgress } = useScroll();

  return (
    <div className="fixed top-0 left-0 right-0 h-[3px] bg-transparent pointer-events-none z-[100] overflow-hidden">
      <motion.div
        className="h-full bg-gradient-to-r from-[#925232] via-[#B87B56] to-[#231C18]"
        style={{ originX: 0, scaleX: scrollYProgress }}
      />
    </div>
  );
}

// Scroll-triggered counter
interface CountUpMotionProps {
  end: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  formatter?: (val: number) => string;
  className?: string;
  threshold?: number;
}

export function CountUpMotion({
  end,
  suffix = '',
  prefix = '',
  duration = 1600,
  formatter,
  className,
  threshold = 0.1,
}: CountUpMotionProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState(end);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setCount(end);
      setHasAnimated(true);
      return;
    }

    const runAnimation = () => {
      setHasAnimated(true);
      const startTime = performance.now();
      const tick = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        setCount(Math.round(eased * end));
        if (t < 1) {
          requestAnimationFrame(tick);
        }
      };
      setCount(0);
      requestAnimationFrame(tick);
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && !hasAnimated) {
      runAnimation();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          runAnimation();
          observer.unobserve(entry.target);
        }
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [end, duration, hasAnimated, threshold]);

  const display = formatter ? formatter(count) : count.toLocaleString('en-IN');

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

// Reveal on scroll with non-collapsing sizing and safe visibility fallback
interface ClipRevealProps {
  children: React.ReactNode;
  className?: string;
  direction?: 'left' | 'right' | 'top' | 'bottom' | 'center';
  delay?: number;
  duration?: number;
  threshold?: number;
  once?: boolean;
}

export function ClipReveal({
  children,
  className,
  direction = 'bottom',
  delay = 0,
  duration = 0.85,
  threshold = 0.02,
  once = true,
}: ClipRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setIsInView(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 120) {
      setIsInView(true);
      if (once) return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          if (once) observer.unobserve(entry.target);
        } else if (!once) {
          setIsInView(false);
        }
      },
      { threshold, rootMargin: '120px 0px 120px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, threshold]);

  const getInitialClip = () => {
    switch (direction) {
      case 'left':
        return 'inset(0 18% 0 0)';
      case 'right':
        return 'inset(0 0 0 18%)';
      case 'top':
        return 'inset(18% 0 0 0)';
      case 'bottom':
        return 'inset(0 0 18% 0)';
      case 'center':
        return 'inset(10% 10% 10% 10%)';
      default:
        return 'inset(0 0 18% 0)';
    }
  };

  return (
    <motion.div
      ref={ref}
      className={cn('w-full h-full overflow-hidden', className)}
      initial={{ opacity: 0.01, clipPath: getInitialClip(), scale: 1.04 }}
      animate={
        isInView
          ? { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }
          : { opacity: 0.01, clipPath: getInitialClip(), scale: 1.04 }
      }
      transition={{
        delay,
        duration,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

// Viewport reduced motion hook
export function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return reducedMotion;
}

// Scroll direction hook
export function useScrollDirection() {
  const [scrollDir, setScrollDir] = useState<'up' | 'down'>('down');
  const { scrollY } = useScroll();
  const prevRef = useRef<number>(0);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    if (latest > prevRef.current) setScrollDir('down');
    else if (latest < prevRef.current) setScrollDir('up');
    prevRef.current = latest;
  });

  return scrollDir;
}
