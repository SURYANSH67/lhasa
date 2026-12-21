'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ArrowUp,
  ArrowUpRight,
  LockKeyhole,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { toolLinks } from '@/lib/designTools';

const pages = [
  ['Home', '/'],
  ['Projects', '/projects'],
  ['All Services', '/services'],
  ['About Us', '/about'],
  ['Our Process', '/#process'],
  ['Contact', '/contact'],
  ['Book Consultation', '/consultation'],
  ['Get a Quote', '/get-a-quote'],
];
const heading = 'mb-4 text-[13px] uppercase tracking-[.18em] font-semibold text-[#dfc296]';
const link = 'flex py-1.5 text-base leading-6 text-white/90 hover:text-white hover:underline underline-offset-4';

function SocialMark({ brand }: { brand: 'instagram' | 'linkedin' | 'youtube' }) {
  if (brand === 'instagram') return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <defs>
        <linearGradient id="footer-instagram-gradient" x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#feda75" />
          <stop offset=".35" stopColor="#fa7e1e" />
          <stop offset=".65" stopColor="#d62976" />
          <stop offset="1" stopColor="#4f5bd5" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill="url(#footer-instagram-gradient)" />
      <rect x="4.5" y="4.5" width="15" height="15" rx="4.5" fill="none" stroke="white" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.5" fill="none" stroke="white" strokeWidth="1.8" />
      <circle cx="17" cy="7" r="1.1" fill="white" />
    </svg>
  );
  if (brand === 'linkedin') return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <rect width="24" height="24" rx="2" fill="#0A66C2" />
      <path fill="white" d="M4.6 9h3.2v10.4H4.6zM6.2 4.4a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM10 9h3.1v1.4h.1a3.5 3.5 0 0 1 3.1-1.7c3.3 0 3.9 2.1 3.9 4.9v5.8H17v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7v5.2H10z" />
    </svg>
  );
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#FF0000" d="M23.5 7.2a3 3 0 0 0-2.1-2.1C19.5 4.6 12 4.6 12 4.6s-7.5 0-9.4.5A3 3 0 0 0 .5 7.2C0 9 0 12 0 12s0 3 .5 4.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.8.5-4.8.5-4.8s0-3-.5-4.8z" />
      <path fill="white" d="M9.6 15.8V8.2l6.2 3.8z" />
    </svg>
  );
}

const studioMapUrl = "https://www.google.com/maps/search/?api=1&query=Lhasa+Interiors+Golden+I+Greater+Noida+West&query_place_id=ChIJBegiYjXvDDkRVZ8FVEMSuiU";

export function Footer() {
  const [mapReady, setMapReady] = useState(false);
  const pathname = usePathname();
  if (pathname.startsWith('/studio')) return null;
  return (
    <footer className="site-footer mt-auto overflow-hidden bg-[radial-gradient(ellipse_at_8%_0%,rgba(123,73,112,.48),transparent_32%),radial-gradient(ellipse_at_100%_100%,rgba(123,73,112,.28),transparent_30%),linear-gradient(135deg,#351735,#240d24_65%,#321332)] py-12 lg:pt-16">
      <div className="site-width">
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 border-b border-white/20 pb-6 lg:grid-cols-[1.2fr_.8fr_1fr_1.2fr] lg:gap-5 xl:gap-8">
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image src="/lhasa-interiors-logo-light.png" alt="" width={56} height={56} />
              <span className="text-lg font-medium uppercase tracking-[.09em]">Lhasa Interiors</span>
            </Link>
            <p className="mt-4 text-[13px] uppercase tracking-[.19em] text-[#dfc296]">
              Design · Plan · Transform
            </p>
            <p className="mt-5 max-w-xs text-base leading-relaxed text-white/90">
              Residential and commercial interiors in Delhi NCR since 2009.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-base text-white/90">
              Follow us on{' '}
              <span className="flex gap-3">
                {[
                  ['instagram', 'https://www.instagram.com/lhasainteriors/'],
                  ['linkedin', 'https://www.linkedin.com/company/lhasa-interiors/home/'],
                  ['youtube', 'https://www.youtube.com/@lhasainteriors/featured'],
                ].map(([brand, href], i) => (
                  <a
                    key={i}
                    className="grid size-10 shrink-0 place-items-center rounded-full border border-white/50 hover:bg-white/10"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={i === 0 ? 'Instagram' : i === 1 ? 'LinkedIn' : 'YouTube'}
                  >
                    <SocialMark brand={brand as 'instagram' | 'linkedin' | 'youtube'} />
                  </a>
                ))}
              </span>
            </div>
          </div>
          <nav aria-label="Footer" className="lg:border-l lg:border-white/20 lg:pl-5 xl:pl-8">
            <h2 className={heading}>Explore</h2>
            {pages.map(([name, href]) => (
              <Link className={link} key={href} href={href}>
                {name}
              </Link>
            ))}
          </nav>
          <div className="lg:border-l lg:border-white/20 lg:pl-5 xl:pl-8">
            <h2 className={heading}>Design Tools</h2>
            {toolLinks.map((tool) => (
              <Link className={link} key={tool.href} href={tool.href}>
                {tool.name}
              </Link>
            ))}
          </div>
          <div
            id="location"
            className="col-span-2 scroll-mt-24 lg:col-span-1 lg:border-l lg:border-white/20 lg:pl-5 xl:pl-8"
          >
            <h2 className={heading}>Contact &amp; studio</h2>
            <a className={link + ' items-center gap-3'} href="tel:+918448333561">
              <Phone size={17} className="text-[#dfc296]" /> +91 84483 33561
            </a>
            <a className={link + ' items-center gap-3 [overflow-wrap:anywhere]'} href="mailto:care@lhasainteriors.com">
              <Mail size={17} className="shrink-0 text-[#dfc296]" /> care@lhasainteriors.com
            </a>
            <address className="max-w-xs not-italic">
              <a
                className={link + ' items-start gap-3'}
                href={studioMapUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin size={17} className="mt-1 shrink-0 text-[#dfc296]" />
                <span>
                  Golden I, T3-841, Techzone 4, Greater Noida West, Delhi NCR, India
                  <ArrowUpRight size={15} className="ml-1 inline text-[#dfc296]" aria-hidden="true" />
                </span>
              </a>
            </address>
            <div className="relative mt-3 h-24 rounded-xl bg-white/10">
              {!mapReady && <a className="absolute inset-0 z-10 grid place-items-center rounded-xl bg-[#371b36] text-sm underline" href={studioMapUrl} target="_blank" rel="noopener noreferrer">Open studio in Google Maps ↗</a>}
              <iframe
                title="Lhasa Interiors Studio Location"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="relative h-full w-full rounded-xl border-0"
                onLoad={() => setMapReady(true)}
                src="https://maps.google.com/maps?q=Lhasa%20Interiors%20Golden%20I%20T3-841%20Greater%20Noida%20West&z=13&output=embed"
              />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 pt-6 pr-14 text-[15px] leading-6 text-white/90">
          <p className="mr-auto">© {new Date().getFullYear()} Lhasa Interiors. All rights reserved.</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2 underline-offset-4">
            <Link className="hover:underline" href="/privacy-policy">Privacy Policy</Link>
            <Link className="hover:underline" href="/terms">Terms &amp; Conditions</Link>
          </nav>
          <button
            type="button"
            className="inline-flex items-center gap-1 hover:underline underline-offset-4"
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
              })
            }
          >
            Back to top <ArrowUp size={15} />
          </button>
          <Link
            href="/studio/dashboard"
            aria-label="Studio CRM — staff access"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm text-[#f1d8b6] hover:bg-white/10"
          >
            <LockKeyhole size={15} aria-hidden="true" /> Studio CRM
          </Link>
        </div>
      </div>
    </footer>
  );
}
