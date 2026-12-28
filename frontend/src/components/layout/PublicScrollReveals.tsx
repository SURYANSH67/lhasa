'use client';

import { useEffect } from 'react';

// Animate stable groups so changing a slide or opening an answer never replays the entrance.
const groups = [
  '#work-tour > .site-width',
  '#studio-stats > dl > div',
  '#selected-projects > .site-width > *',
  '#services > .site-width > :not(.services-showcase)',
  '#services .services-showcase > div',
  '#about > .site-width > :first-child',
  '#about > .site-width > :last-child > *',
  '#process h2',
  '#process ol > li',
  '#design-tools > .site-width > :not(#explore-tools)',
  '#explore-tools > a',
  '#testimonials > .site-width > div > div',
  '#faq header',
  '#faq header + div > div',
  '#consultation-cta > .site-width > *',
];

export function PublicScrollReveals() {
  useEffect(() => {
    const home = document.getElementById('home-content');
    if (!home || !('IntersectionObserver' in window)) return;

    const targets = [
      ...Array.from(home.querySelectorAll(groups.join(','))),
      ...Array.from(document.querySelectorAll('.site-footer > .site-width > div, .site-footer > .site-width > nav')),
    ];
    function finish(event: Event) {
      if (event.target instanceof Element) {
        event.target.closest('[data-scroll-reveal]')?.removeAttribute('data-scroll-reveal');
      }
    }
    const observer = new IntersectionObserver(entries => {
      // Stagger only neighbours arriving together. A long scroll never queues a backlog.
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (entry.target.matches(':focus-within')) continue;
        entry.target.setAttribute('data-scroll-reveal', String(Math.min(order++, 4)));
      }
    });

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function reset() {
      observer.disconnect();
      targets.forEach(target => target.removeAttribute('data-scroll-reveal'));
    }
    function start() {
      reset();
      if (motion.matches) return;
      targets.forEach(target => {
        if (target.getBoundingClientRect().top < window.innerHeight) return;
        target.setAttribute('data-scroll-reveal', 'pending');
        observer.observe(target);
      });
    }
    start();
    document.addEventListener('focusin', finish);
    motion.addEventListener('change', start);
    return () => {
      document.removeEventListener('focusin', finish);
      motion.removeEventListener('change', start);
      reset();
    };
  }, []);

  return null;
}
