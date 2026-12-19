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
  Instagram,
  Linkedin,
  Youtube,
  House,
} from 'lucide-react';
import { toolLinks } from '@/lib/designTools';
import { servicesData } from '@/lib/servicesData';

const pages = [
  ['Home', '/'],
  ['Projects', '/projects'],
  ['Services', '/services'],
  ['About Us', '/about'],
  ['Our Process', '/#process'],
  ['Contact', '/contact'],
  ['Book Consultation', '/consultation'],
  ['Get a Quote', '/get-a-quote'],
];
const heading = 'mb-4 text-[11px] uppercase tracking-[.18em] font-semibold text-[#dfc296]';
const link = 'block py-1.5 text-sm text-white/85 hover:text-white hover:underline underline-offset-4';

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
                  [Instagram, 'https://www.instagram.com/lhasainteriors/'],
                  [Linkedin, 'https://www.linkedin.com/'],
                  [Youtube, 'https://www.youtube.com/'],
                ].map(([Icon, href], i) => (
                  <a
                    key={i}
                    className="grid size-9 place-items-center rounded-full border border-white/50 hover:bg-white/10"
                    href={href as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={i === 0 ? 'Instagram' : i === 1 ? 'LinkedIn' : 'YouTube'}
                  >
                    <Icon size={16} />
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
        <nav aria-label="All services" className="border-b border-white/20 py-5">
          <h2 className={heading}>All services</h2>
          <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {servicesData.map((service) => (
              <Link key={service.slug} href={'/services/' + service.slug} className={link}>
                {service.title}
              </Link>
            ))}
          </div>
        </nav>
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
