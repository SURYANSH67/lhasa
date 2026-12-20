'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ReactLenis } from 'lenis/react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { WhatsAppFloat } from './WhatsAppFloat';
import { SiteChatbot } from './SiteChatbot';
import { PublicScrollReveals } from './PublicScrollReveals';

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [reducedMotion, setReducedMotion] = useState(false);
  const isStudio = pathname.startsWith('/studio/');
  const isAuth = ['/studio/login', '/studio/register', '/studio/forgot-password'].includes(pathname);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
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
    <Navbar />
    <div className={isStudio ? 'flex-1 flex flex-col' : 'public-site-theme flex-1 flex flex-col'}>{children}</div>
    <Footer />
    {!isStudio && <PublicScrollReveals />}
    {!isStudio && <SiteChatbot />}
    {!isStudio && <WhatsAppFloat />}
  </>;

  // Keep the data-entry CRM on native scrolling; smooth wheel scrolling is for the public site.
  if (isStudio || reducedMotion) return page;
  return (
    <ReactLenis root options={{ autoRaf: true, anchors: true, lerp: 0.1, smoothWheel: true }}>
      {page}
    </ReactLenis>
  );
}
