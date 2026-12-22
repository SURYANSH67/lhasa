'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  distance?: 'sm' | 'md' | 'lg';
  scale?: boolean;
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  onReveal?: () => void;
}

export function ScrollReveal({
  children,
  className,
  delay = 0,
  direction = 'up',
  distance = 'md',
  scale = true,
  once = true,
  threshold = 0.08,
  rootMargin = '0px 0px -40px 0px',
  onReveal,
}: ScrollRevealProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [hasTriggered, setHasTriggered] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setIsVisible(true);
      setHasTriggered(true);
      onReveal?.();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (!hasTriggered) {
            setHasTriggered(true);
            onReveal?.();
          }
          if (once) {
            observer.unobserve(entry.target);
          }
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, threshold, rootMargin, hasTriggered, onReveal]);

  const offsetMap = {
    sm: { up: 'translate-y-4', down: '-translate-y-4', left: 'translate-x-4', right: '-translate-x-4' },
    md: { up: 'translate-y-7', down: '-translate-y-7', left: 'translate-x-7', right: '-translate-x-7' },
    lg: { up: 'translate-y-12', down: '-translate-y-12', left: 'translate-x-12', right: '-translate-x-12' },
  };

  const getTransform = () => {
    if (isVisible) return 'translate-x-0 translate-y-0 scale-100 opacity-100 blur-0';
    const scaleClass = scale ? 'scale-[0.985]' : '';
    if (direction === 'none') return `${scaleClass} opacity-0`;
    return `${offsetMap[distance][direction]} ${scaleClass} opacity-0 blur-[1.5px]`;
  };

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={cn(
        'transition-all duration-[850ms] will-change-transform',
        getTransform(),
        className
      )}
    >
      {children}
    </div>
  );
}

// Staggered children reveal
interface StaggerRevealProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  distance?: 'sm' | 'md' | 'lg';
  scale?: boolean;
  threshold?: number;
  rootMargin?: string;
}

export function StaggerReveal({
  children,
  className,
  staggerDelay = 100,
  direction = 'up',
  distance = 'md',
  scale = true,
  threshold = 0.08,
  rootMargin = '0px 0px -40px 0px',
}: StaggerRevealProps) {
  const childArray = React.Children.toArray(children);
  const [visibleIndices, setVisibleIndices] = useState<number[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setVisibleIndices(childArray.map((_, i) => i));
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          childArray.forEach((_, i) => {
            setTimeout(() => {
              setVisibleIndices(prev => [...prev, i]);
            }, i * staggerDelay);
          });
          observer.unobserve(entry.target);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [childArray.length, staggerDelay, threshold, rootMargin]);

  const offsetMap = {
    sm: { up: 'translate-y-4', down: '-translate-y-4', left: 'translate-x-4', right: '-translate-x-4', none: 'translate-y-0' },
    md: { up: 'translate-y-6', down: '-translate-y-6', left: 'translate-x-6', right: '-translate-x-6', none: 'translate-y-0' },
    lg: { up: 'translate-y-10', down: '-translate-y-10', left: 'translate-x-10', right: '-translate-x-10', none: 'translate-y-0' },
  };

  return (
    <div ref={ref} className={cn('grid', className)}>
      {childArray.map((child, index) => {
        const isVisible = visibleIndices.includes(index);
        const transform = isVisible
          ? 'translate-x-0 translate-y-0 scale-100 opacity-100 blur-0'
          : `${offsetMap[distance][direction]} ${scale ? 'scale-[0.985]' : ''} opacity-0 blur-[1.5px]`;

        return (
          <div
            key={index}
            style={{
              transitionDelay: `${index * staggerDelay}ms`,
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className={cn(
              'transition-all duration-[850ms] will-change-transform',
              transform
            )}
          >
            {child}
          </div>
        );
      })}
    </div>
  );
}

// Parallax scroll effect
interface ParallaxProps {
  children: React.ReactNode;
  className?: string;
  speed?: number;
  direction?: 'vertical' | 'horizontal';
  offset?: number;
}

export function Parallax({
  children,
  className,
  speed = 0.3,
  direction = 'vertical',
  offset = 0,
}: ParallaxProps) {
  const [transform, setTransform] = useState('translateY(0px)');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let rafId = 0;

    const updateTransform = () => {
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      // Element center relative to viewport center
      const elementCenter = rect.top + rect.height / 2;
      const viewportCenter = viewportHeight / 2;
      const distanceFromCenter = elementCenter - viewportCenter;

      const translateValue = distanceFromCenter * speed + offset;

      if (direction === 'vertical') {
        setTransform(`translateY(${translateValue}px)`);
      } else {
        setTransform(`translateX(${translateValue}px)`);
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateTransform);
    };

    updateTransform();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [speed, direction, offset]);

  return (
    <div
      ref={ref}
      className={cn('will-change-transform', className)}
      style={{ transform }}
    >
      {children}
    </div>
  );
}

// Mouse-follow effect
interface MouseFollowProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  lerp?: number;
}

export function MouseFollow({
  children,
  className,
  strength = 20,
  lerp = 0.1,
}: MouseFollowProps) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      setMousePos({ x, y });
    };

    const animate = () => {
      setCurrentPos(prev => ({
        x: prev.x + (mousePos.x - prev.x) * lerp,
        y: prev.y + (mousePos.y - prev.y) * lerp,
      }));
      rafRef.current = requestAnimationFrame(animate);
    };

    el.addEventListener('mousemove', handleMouseMove);
    animate();

    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(rafRef.current!);
    };
  }, [lerp]);

  const rotateX = (currentPos.y / (ref.current?.offsetHeight || 1)) * strength;
  const rotateY = -(currentPos.x / (ref.current?.offsetWidth || 1)) * strength;

  return (
    <div
      ref={ref}
      className={cn('transition-transform duration-300 will-change-transform', className)}
      style={{
        transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
      }}
    >
      {children}
    </div>
  );
}

// Text reveal by word/char
interface TextRevealProps {
  children: React.ReactNode;
  className?: string;
  splitBy?: 'word' | 'char' | 'line';
  delay?: number;
  stagger?: number;
  threshold?: number;
  rootMargin?: string;
}

export function TextReveal({
  children,
  className,
  splitBy = 'word',
  delay = 0,
  stagger = 50,
  threshold = 0.1,
  rootMargin = '0px 0px -20px 0px',
}: TextRevealProps) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const text = typeof children === 'string' ? children : String(children);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setIsVisible(true), delay);
          observer.unobserve(entry.target);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [delay, threshold, rootMargin]);

  const splitText = () => {
    if (splitBy === 'word') return text.split(' ');
    if (splitBy === 'char') return text.split('');
    if (splitBy === 'line') return text.split('\n');
    return [text];
  };

  const parts = splitText();

  return (
    <div ref={ref} className={cn('inline-block', className)}>
      {parts.map((part, index) => (
        <span
          key={index}
          style={{
            transitionDelay: `${delay + index * stagger}ms`,
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className={cn(
            'inline-block transition-all duration-[800ms] will-change-transform',
            isVisible
              ? 'translate-y-0 opacity-100 blur-0'
              : 'translate-y-4 opacity-0 blur-[1px]',
            splitBy === 'word' && 'pr-1',
            splitBy === 'line' && 'block'
          )}
        >
          {part}
          {splitBy === 'word' && index < parts.length - 1 && ' '}
        </span>
      ))}
    </div>
  );
}

// Magnetic hover effect
interface MagneticProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  lerp?: number;
  bounds?: number;
}

export function Magnetic({
  children,
  className,
  strength = 0.3,
  lerp = 0.15,
  bounds = 100,
}: MagneticProps) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      // Clamp to bounds
      const clampedX = Math.max(-bounds, Math.min(bounds, x));
      const clampedY = Math.max(-bounds, Math.min(bounds, y));

      setOffset({ x: clampedX * strength, y: clampedY * strength });
    };

    const handleMouseLeave = () => {
      setOffset({ x: 0, y: 0 });
    };

    el.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      el.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [strength, bounds]);

  return (
    <div
      ref={ref}
      className={cn('transition-transform duration-300 will-change-transform', className)}
      style={{
        transform: `translate(${offset.x}px, ${offset.y}px)`,
      }}
    >
      {children}
    </div>
  );
}

// Scroll progress indicator
export function ScrollProgressIndicator() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setProgress(pct);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3px] bg-transparent pointer-events-none z-[100] overflow-hidden"
    >
      <div
        className="h-full bg-gradient-to-r from-[#925232] via-[#B87B56] to-[#231C18] transition-[width] duration-100 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

// Viewport size indicator for debugging
export function ViewportDebug() {
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const update = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-[100] glass-panel px-3 py-1.5 rounded-full text-xs font-mono text-[#6B5E55]">
      {size.w} × {size.h}
    </div>
  );
}
