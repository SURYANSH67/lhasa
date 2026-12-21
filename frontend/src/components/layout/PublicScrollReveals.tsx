'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const candidates = 'main h2, main h3, main p, main .about-practice__card, main .lhasa-tool-card, footer h2';
const excluded = '#faq, form, dialog, [role="dialog"], [aria-live], .service-carousel, .studio-workspace, [data-editor]';

export function PublicScrollReveals() {
  const pathname = usePathname();

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observed = new Set<Element>();
    const clear = () => {
      observed.forEach((element) => element.removeAttribute('data-scroll-reveal'));
      observed.clear();
    };
    if (!('IntersectionObserver' in window)) return;

    const intersection = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.setAttribute('data-scroll-reveal', 'visible');
          intersection.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.06 });

    const scan = () => {
      if (motion.matches) return;
      document.querySelectorAll<HTMLElement>(candidates).forEach((element) => {
        if (observed.has(element) || element.closest(excluded) || !element.getClientRects().length) return;
        if (element.parentElement?.closest('[data-scroll-reveal]')) return;
        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.95 || rect.width === 0) return;
        observed.add(element);
        element.setAttribute('data-scroll-reveal', 'pending');
        intersection.observe(element);
      });
    };
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; scan(); });
    };
    const mutations = new MutationObserver(schedule);
    mutations.observe(document.body, { childList: true, subtree: true });
    const onMotionChange = () => {
      if (motion.matches) {
        intersection.disconnect();
        clear();
      } else {
        schedule();
      }
    };
    motion.addEventListener('change', onMotionChange);
    schedule();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      mutations.disconnect();
      intersection.disconnect();
      motion.removeEventListener('change', onMotionChange);
      clear();
    };
  }, [pathname]);

  return null;
}
