'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

import { toolLinks } from '@/lib/designTools';

const serviceMenuLinks = [
  { label: 'Residential Interiors', href: '/services/residential' },
  { label: 'Commercial Interiors', href: '/services/commercial' },
  { label: 'Turnkey Interior Solutions', href: '/services/turnkey' },
  { label: 'Modular Kitchen Design', href: '/services/kitchen' },
  { label: 'Bedroom Interiors', href: '/services/bedroom' },
  { label: 'Living Room Design', href: '/services/living-room' },
  { label: 'Bathroom Design', href: '/services/bathroom' },
  { label: 'Hospitality Interiors', href: '/services/hospitality' },
  { label: 'Office Interiors', href: '/services/office' },
  { label: 'Vastu-Based Interior Design', href: '/services/vastu' },
];

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [dropdown, setDropdown] = useState<string | null>(null);
  const [inProcess, setInProcess] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const processSection = pathname === '/' ? document.getElementById('process') : null;
    const handleScroll = () => {
      const bounds = processSection?.getBoundingClientRect();
      const marker = window.innerHeight * 0.35;
      setInProcess(!!bounds && bounds.top <= marker && bounds.bottom > marker);
      setIsScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pathname]);

  const isStudio = pathname.startsWith('/studio');
  if (isStudio) return null;

  const isHome = pathname === '/';
  const transparentTop = isHome && !isScrolled;
  const aboutTop = pathname === '/about' && !isScrolled;

  const navigation = [
    { label: 'Home', href: '/', active: isHome && !inProcess },
    { label: 'Projects', href: '/projects', active: pathname.startsWith('/projects') },
    { label: 'Services', active: pathname.startsWith('/services'), items: [
      ...serviceMenuLinks, { label: 'All Services', href: '/services' },
    ] },
    { label: 'About Us', href: '/about', active: pathname === '/about' },
    { label: 'Our Process', href: '/#process', active: isHome && inProcess },
    { label: 'Contact', href: '/contact', active: pathname === '/contact' },
    { label: 'Design Tools', active: toolLinks.some(t => pathname === t.href),
      items: toolLinks.map(t => ({ label: t.name, href: t.href })) },
  ];

  return (
    <header
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen) {
          setIsOpen(false);
          event.currentTarget.querySelector<HTMLButtonElement>('[aria-label="Toggle Navigation"]')?.focus();
        }
      }}
      className={cn(
        'liquid-navbar sticky top-0 z-50 w-full transition-shadow duration-300',
        isScrolled && 'liquid-navbar--scrolled',
        transparentTop && 'liquid-navbar--hero',
        aboutTop && 'liquid-navbar--about'
      )}
    >
      <div className="site-width site-header__bar flex items-center justify-between gap-3 lg:gap-6">
        {/* Left: LHASA INTERIORS Logo */}
        {isHome && <a href="#home-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>}
        <Link href="/" className="flex items-center gap-3.5 group shrink-0" aria-label="Lhasa Interiors Home">
          <div className="relative size-11 sm:size-[52px] shrink-0 transition-transform duration-300 group-hover:scale-105">
            <Image
              src="/lhasa-interiors-logo.png"
              alt="Lhasa Interiors Emblem"
              fill
              className="object-contain"
              priority
            />
          </div>

          <span className="h-6 w-px bg-sand-beige hidden sm:block" />

          <div className="leading-none">
            <span className="block font-sans text-[20px] font-semibold tracking-[0.06em] text-dark-walnut uppercase sm:text-[22px]">
              Lhasa
            </span>
            <span className="block text-[9.5px] font-sans uppercase tracking-[0.28em] text-coffee-brown mt-0.5">
              Interiors
            </span>
          </div>
        </Link>

        {/* Centre: Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden xl:flex items-center whitespace-nowrap gap-[clamp(1.25rem,2vw,2.25rem)] text-[clamp(.9375rem,1.1vw,1.0625rem)] text-dark-walnut"
        >
          {navigation.map(({ label, href, active, items }) => {
            const open = dropdown === label;
            const style = 'flex items-center gap-1 py-2 transition-colors hover:text-coffee-brown';
            if (!items) return (
              <Link key={label} href={href} aria-current={active ? 'location' : undefined} className={style}>
                {label}
              </Link>
            );
            return (
              <div key={label} className="relative"
                onPointerEnter={e => { if (e.pointerType === 'mouse') setDropdown(label); }}
                onPointerLeave={e => { if (e.pointerType === 'mouse') setDropdown(null); }}
                onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDropdown(null); }}
                onKeyDown={e => {
                  if (e.key === 'Escape') {
                    setDropdown(null);
                    e.currentTarget.querySelector('button')?.focus();
                  }
                }}>
                <button type="button" className={style} aria-expanded={open}
                  aria-current={active ? 'location' : undefined}
                  onClick={e => setDropdown(open && (!e.detail || !window.matchMedia('(hover: hover)').matches) ? null : label)}>
                  {label}
                  <ChevronDown size={14} className={cn('text-natural-wood transition-transform', open && 'rotate-180')} />
                </button>
                {open && (
                  <div className={cn('absolute top-full z-50 w-72 pt-2', label === 'Services' ? '-left-4' : 'right-0')}>
                    <div className="max-h-[calc(100dvh-100px)] overflow-y-auto rounded-2xl border border-sand-beige bg-soft-cream p-2 shadow-lg">
                      {items.map(item => (
                        <Link key={item.href} href={item.href} onClick={() => setDropdown(null)}
                          className="block rounded-xl px-4 py-2.5 text-[15px] transition-colors hover:bg-sand-beige/50 hover:text-coffee-brown">
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right: Primary Get a Quote CTA + Mobile Menu Toggle */}
        <div className="flex items-center gap-3">
          <Link
            href="/get-a-quote"
            className="hidden sm:inline-flex items-center gap-2 bg-coffee-brown text-soft-cream min-h-12 px-6 py-2.5 rounded-full text-[13px] font-medium hover:bg-dark-walnut transition-colors"
          >
            <span>Get a Quote</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="xl:hidden p-2 rounded-full border border-sand-beige bg-soft-cream text-dark-walnut hover:border-coffee-brown transition-colors"
            aria-label="Toggle Navigation"
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div className="xl:hidden max-h-[calc(100dvh-90px)] overflow-y-auto bg-warm-ivory border-b border-sand-beige px-6 py-6 space-y-4 shadow-lg text-dark-walnut">
          <div className="grid grid-cols-1 gap-3 text-[15px] font-medium">
            {navigation.map(({ label, active, href, items }) => items ? (
              <details key={label}>
                <summary aria-current={active ? 'location' : undefined} className="cursor-pointer py-2">{label}</summary>
                {items.map(item => (
                  <Link key={item.href} href={item.href} onClick={() => setIsOpen(false)} className="block py-2 pl-4 text-sm">
                    {item.label}
                  </Link>
                ))}
              </details>
            ) : (
              <Link key={label} href={href} aria-current={active ? 'location' : undefined}
                onClick={() => setIsOpen(false)} className="py-1 hover:text-coffee-brown">
                {label}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-sand-beige flex flex-col gap-2.5">
            <Link
              href="/get-a-quote"
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center justify-center w-full gap-2 bg-coffee-brown text-soft-cream py-3 rounded-full text-sm font-medium"
            >
              Get a Quote <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              href="/consultation"
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center justify-center w-full gap-2 border border-coffee-brown/40 text-coffee-brown py-2.5 rounded-full text-xs font-medium"
            >
              Book a Consultation
            </Link>
            <Link
              href="/studio/dashboard"
              onClick={() => setIsOpen(false)}
              className="text-center text-xs text-dark-walnut/65 pt-1 hover:text-coffee-brown"
            >
              Studio CRM Portal
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
