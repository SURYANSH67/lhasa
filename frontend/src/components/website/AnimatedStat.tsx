'use client';

import { useEffect, useRef, useState } from 'react';

/** Count up once when a published statistic enters the viewport. */
export function AnimatedStat({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState<number | null>(null);
  const match = /^(\d[\d,]*)([+%]?)$/.exec(value);
  const target = match ? Number(match[1].replace(/,/g, '')) : null;
  const suffix = match?.[2] || '';

  useEffect(() => {
    const element = ref.current;
    if (!element || target === null || !('IntersectionObserver' in window)) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        if (reduced.matches) { setCount(null); return; }
        const progress = Math.min((now - start) / 1800, 1);
        setCount(Math.round(target * (1 - Math.pow(1 - progress, 2))));
        if (progress < 1) frame = requestAnimationFrame(tick);
        else setCount(null);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.35 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [target]);

  return <span ref={ref} className="tabular-nums">
    <span className="sr-only">{value}</span>
    <span aria-hidden="true">{count === null ? value : count.toLocaleString('en-IN') + suffix}</span>
  </span>;
}
