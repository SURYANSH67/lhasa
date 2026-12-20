'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

import { toolLinks } from '@/lib/designTools';

const serviceMenuLinks = [
  { label: 'Residential Interior Design', href: '/services/residential' },
  { label: 'Commercial Interior Design', href: '/services/commercial' },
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
  const [toolsOpen,setToolsOpen]=useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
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
        transparentTop && 'liquid-navbar--hero',
        aboutTop && 'liquid-navbar--about'
      )}
    >
      <div className="site-width site-header__bar flex items-center justify-between gap-3 lg:gap-6">
        {/* Left: LHASA INTERIORS Logo */}
        {isHome && <a href="#home-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>}
        <Link href="/" className="flex items-center gap-3.5 group shrink-0" aria-label="Lhasa Interiors Home">
          <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 transition-transform duration-300 group-hover:scale-105">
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
          className="hidden lg:flex items-center gap-[clamp(1rem,1.7vw,2rem)] text-[clamp(.875rem,1vw,1rem)] font-sans text-dark-walnut"
        >
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={cn(
              'py-1 transition-colors relative',
              pathname === '/' ? 'text-coffee-brown font-medium' : 'hover:text-coffee-brown'
            )}
          >
            Home
          </Link>

          <Link
            href="/projects"
            aria-current={pathname === "/projects" ? "page" : undefined}
            className={cn(
              'py-1 transition-colors',
              pathname.startsWith('/projects') ? 'text-coffee-brown font-medium' : 'hover:text-coffee-brown'
            )}
          >
            Projects
          </Link>

          {/* Services Dropdown */}
          <div
            className="relative"
            onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setServicesOpen(false)}}
            onKeyDown={e=>{if(e.key==='Escape'){setServicesOpen(false);e.currentTarget.querySelector('button')?.focus()}}}
            onPointerEnter={e=>{if(e.pointerType==='mouse'){setToolsOpen(false);setServicesOpen(true)}}}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button
              type="button"
              onClick={e => setServicesOpen(e.detail && window.matchMedia('(hover: hover)').matches ? true : !servicesOpen)}
              aria-expanded={servicesOpen}
              className={cn(
                'flex items-center gap-1 py-1 transition-colors',
                pathname.startsWith('/services') ? 'text-coffee-brown font-medium' : 'hover:text-coffee-brown'
              )}
            >
              <span>Services</span>
              <ChevronDown className="w-3.5 h-3.5 text-natural-wood" />
            </button>

            {servicesOpen && (
              <div className="absolute top-full -left-4 pt-2 w-64 z-50">
                <div className="max-h-[calc(100dvh-88px)] overflow-y-auto bg-soft-cream border border-sand-beige rounded-xl py-2 shadow-[0_8px_24px_-18px_rgba(48,35,28,.2)]">
                  {serviceMenuLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setServicesOpen(false)}
                      className="block px-4 py-2 text-[13px] text-dark-walnut hover:bg-warm-ivory hover:text-coffee-brown transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <div className="border-t border-sand-beige/80 my-1.5 mx-3" />
                  <Link
                    href="/services"
                    onClick={() => setServicesOpen(false)}
                    className="block px-4 py-1.5 text-xs font-medium text-coffee-brown hover:underline"
                  >
                    Explore all 9 architectural services ↗
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/about"
            aria-current={pathname === "/about" ? "page" : undefined}
            className={cn(
              'py-1 transition-colors',
              pathname === '/about' ? 'text-coffee-brown font-medium' : 'hover:text-coffee-brown'
            )}
          >
            About
          </Link>

          <Link
            href="/contact"
            aria-current={pathname === "/contact" ? "page" : undefined}
            className={cn(
              'py-1 transition-colors',
              pathname === '/contact' ? 'text-coffee-brown font-medium' : 'hover:text-coffee-brown'
            )}
          >
            Contact
          </Link>
          <div className="relative" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setToolsOpen(false)}} onKeyDown={e=>{if(e.key==='Escape'){setToolsOpen(false);e.currentTarget.querySelector('button')?.focus()}}}>
            <button type="button" className="flex items-center gap-1 py-1 hover:text-coffee-brown" aria-expanded={toolsOpen} onClick={()=>setToolsOpen(!toolsOpen)}>Design Tools <ChevronDown size={14}/></button>
            {toolsOpen&&<div className="absolute right-0 top-full w-60 rounded-xl border border-sand-beige bg-white p-2 shadow-lg">
              {toolLinks.map(t=><Link key={t.href} href={t.href} onClick={()=>setToolsOpen(false)} className="block rounded-lg px-4 py-3 text-dark-walnut hover:bg-warm-ivory">{t.name}</Link>)}
            </div>}
          </div>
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
            className="lg:hidden p-2 rounded-full border border-sand-beige bg-soft-cream text-dark-walnut hover:border-coffee-brown transition-colors"
            aria-label="Toggle Navigation"
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div className="lg:hidden max-h-[calc(100dvh-90px)] overflow-y-auto bg-warm-ivory border-b border-sand-beige px-6 py-6 space-y-4 shadow-lg text-dark-walnut">
          <div className="grid grid-cols-1 gap-3 text-[15px] font-medium">
            <Link href="/" onClick={() => setIsOpen(false)} className="py-1 hover:text-coffee-brown">
              Home
            </Link>
            <Link href="/projects" onClick={() => setIsOpen(false)} className="py-1 hover:text-coffee-brown">
              Projects
            </Link>
            <Link href="/services" onClick={() => setIsOpen(false)} className="py-1 hover:text-coffee-brown">
              Services
            </Link>
            <Link href="/about" onClick={() => setIsOpen(false)} className="py-1 hover:text-coffee-brown">
              About
            </Link>
            <Link href="/contact" onClick={() => setIsOpen(false)} className="py-1 hover:text-coffee-brown">
              Contact
            </Link>
            <details><summary className="cursor-pointer py-2">Design Tools</summary>
              {toolLinks.map(t=><Link key={t.href} href={t.href} onClick={()=>setIsOpen(false)} className="block py-2 pl-4 text-sm">{t.name}</Link>)}
            </details>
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
