'use client';

import { useEffect } from 'react';

// Animate stable groups so changing a slide or opening an answer never replays the entrance.
const groups = [
  'section > dl > div',
  '#selected-projects > .site-width > *',
  '#services > .site-width > *',
  '#about > .site-width > :first-child',
  '#about > .site-width > :last-child > *',
  '#process h2',
  '#process ol > li',
  '#design-tools > .site-width > :not(#explore-tools)',
  '#explore-tools > a',
  '#testimonials > .site-width > div > div',
  '#faq > .site-width > *',
  '#consultation-cta > .site-width > *',
];

export function PublicScrollReveals() {
  useEffect(() => {
    const home = document.getElementById('home-content');
    if (!home || !('IntersectionObserver' in window)) return;

    const targets = home.querySelectorAll(groups.join(','));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        entry.target.setAttribute('data-scroll-reveal', 'visible');
      }
    }, { rootMargin: '0px 0px -32px 0px' });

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
    motion.addEventListener('change', start);
    return () => {
      motion.removeEventListener('change', start);
      reset();
    };
  }, []);

  return null;
}
