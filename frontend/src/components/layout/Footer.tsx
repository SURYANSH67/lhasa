'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ArrowUp,
  ArrowUpRight,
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
const heading = 'mb-4 text-[11px] uppercase tracking-[.18em] font-semibold text-[#dfc296]';
const link = 'block py-1.5 text-sm text-white/85 hover:text-white hover:underline underline-offset-4';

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

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith('/studio')) return null;
  return (
    <footer className="site-footer mt-auto overflow-hidden bg-[radial-gradient(ellipse_at_8%_0%,rgba(123,73,112,.48),transparent_32%),radial-gradient(ellipse_at_100%_100%,rgba(123,73,112,.28),transparent_30%),linear-gradient(135deg,#351735,#240d24_65%,#321332)] py-12 lg:pt-16">
      <div className="site-width">
        <div className="grid grid-cols-2 gap-x-4 gap-y-9 border-b border-white/20 pb-6 lg:grid-cols-[1.2fr_.75fr_1fr_1.1fr] lg:gap-8">
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image src="/lhasa-interiors-logo-light.png" alt="" width={56} height={56} />
              <span className="text-lg font-medium uppercase tracking-[.09em]">Lhasa Interiors</span>
            </Link>
            <p className="mt-4 text-[11px] uppercase tracking-[.19em] text-[#dfc296]">
              Design · Plan · Transform
            </p>
            <p className="mt-5 max-w-xs text-sm text-white/75">
              Residential and commercial interiors in Delhi NCR since 2012.
            </p>
            <div className={link + ' mt-4 inline-flex items-center gap-1'}>
              Follow us on{' '}
              <span className="ml-2 flex gap-3">
                {[
                  ['instagram', 'https://www.instagram.com/lhasainteriors/'],
                  ['linkedin', 'https://www.linkedin.com/company/lhasa-interiors/home/'],
                  ['youtube', 'https://www.youtube.com/@lhasainteriors/featured'],
                ].map(([brand, href], i) => (
                  <a
                    key={i}
                    className="grid size-9 place-items-center rounded-full border border-white/50 hover:bg-white/10"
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
          <nav aria-label="Footer" className="lg:border-l lg:border-white/20 lg:pl-8">
            <h2 className={heading}>Explore</h2>
            {pages.map(([name, href]) => (
              <Link className={link} key={href} href={href}>
                {name}
              </Link>
            ))}
          </nav>
          <div className="lg:border-l lg:border-white/20 lg:pl-8">
            <h2 className={heading}>Design Tools</h2>
            {toolLinks.map((tool) => (
              <Link className={link} key={tool.href} href={tool.href}>
                {tool.name}
              </Link>
            ))}
          </div>
          <div
            id="location"
            className="col-span-2 scroll-mt-24 lg:col-span-1 lg:border-l lg:border-white/20 lg:pl-8"
          >
            <h2 className={heading}>Contact &amp; studio</h2>
            <a className={link + ' flex items-center gap-3'} href="tel:+918448333561">
              <Phone size={17} className="text-[#dfc296]" /> +91 84483 33561
            </a>
            <a className={link + ' flex items-center gap-3 break-all'} href="mailto:care@lhasainteriors.com">
              <Mail size={17} className="shrink-0 text-[#dfc296]" /> care@lhasainteriors.com
            </a>
            <address className="mt-3 flex max-w-xs items-start gap-3 text-sm not-italic leading-relaxed text-white/75">
              <MapPin size={17} className="mt-1 shrink-0 text-[#dfc296]" /> Golden I, T3-841, Techzone 4,
              Greater Noida West, Delhi NCR, India
            </address>
            <iframe
              title="Lhasa Interiors Studio Location"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="mt-4 h-28 w-full rounded-xl border-0"
              src="https://maps.google.com/maps?q=Lhasa%20Interiors%20Golden%20I%20T3-841%20Greater%20Noida%20West&z=13&output=embed"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 pt-5 pr-14 text-xs text-white/80">
          <p className="mr-auto">© {new Date().getFullYear()} Lhasa Interiors</p>
          <Link href="/privacy-policy">Privacy Policy</Link>
          <Link href="/terms">Terms &amp; Conditions</Link>
          <Link href="/studio/dashboard">Studio CRM</Link>
          <button
            type="button"
            className="inline-flex items-center gap-1"
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
              })
            }
          >
            Back to top <ArrowUp size={15} />
          </button>
        </div>
      </div>
    </footer>
  );
}
