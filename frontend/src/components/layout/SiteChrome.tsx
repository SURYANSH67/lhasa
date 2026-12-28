'use client';

import { usePathname } from 'next/navigation';
import { createContext, useEffect, useLayoutEffect, useState } from 'react';
import { ReactLenis, useLenis } from 'lenis/react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { WhatsAppFloat } from './WhatsAppFloat';
import { SiteChatbot } from './SiteChatbot';
import { LuxuryIntro } from '@/components/website/LuxuryIntro';

export const IntroVisible = createContext(false);

function PublicPageScroll({ introVisible }: { introVisible: boolean }) {
  const pathname = usePathname();
  const lenis = useLenis();

  useLayoutEffect(() => {
    function resetScroll() {
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // The tour's scroll stops are transient. Refresh starts at the hero again.
    if (pathname === '/' && introVisible && ['#work-tour', '#studio-stats'].includes(location.hash)) {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      if (navigation?.type === 'reload') {
        history.replaceState(history.state, '', location.pathname + location.search);
      }
    }
    // Recheck after the intro in case the browser restored the previous scroll position.
    if (!location.hash || location.hash === '#top') resetScroll();

    // Clicking the current page in the footer does not change the pathname.
    function handleSamePage(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('footer a[href]') : null;
      if (!link || link.target || link.origin !== location.origin || link.pathname !== location.pathname) return;
      if (!link.hash || link.hash === '#top') resetScroll();
    }

    document.addEventListener('click', handleSamePage, true);
    return () => document.removeEventListener('click', handleSamePage, true);
  }, [pathname, lenis, introVisible]);

  return null;
}

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [reducedMotion, setReducedMotion] = useState(false);
  const isStudio = pathname.startsWith('/studio/');
  const [showIntro, setShowIntro] = useState(() => !pathname.startsWith('/studio'));
  const isAuth = ['/studio/login', '/studio/register', '/studio/forgot-password'].includes(pathname);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setReducedMotion(query.matches);
      if (query.matches) setShowIntro(false);
    };
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('public-scrollbar-hidden', !isStudio && !isAuth);
    return () => document.documentElement.classList.remove('public-scrollbar-hidden');
  }, [isStudio, isAuth]);

  if (isAuth) return <>{children}</>;
  const page = <>
    {showIntro && !isStudio && <LuxuryIntro onFinish={() => setShowIntro(false)} />}
    {!isStudio && <PublicPageScroll introVisible={showIntro} />}
    <Navbar />
    <div className={isStudio ? 'flex-1 flex flex-col' : 'public-site-theme flex-1 flex flex-col'}><IntroVisible.Provider value={showIntro && !isStudio}>{children}</IntroVisible.Provider></div>
    <Footer />
    {!isStudio && <SiteChatbot />}
    {!isStudio && pathname !== '/contact' && <WhatsAppFloat />}
  </>;

  // Keep the data-entry CRM on native scrolling; smooth wheel scrolling is for the public site.
  if (isStudio || reducedMotion) return page;
  return (
    <ReactLenis root options={{ autoRaf: true, anchors: true, lerp: 0.17, smoothWheel: true }}>
      {page}
    </ReactLenis>
  );
}
