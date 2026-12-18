'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Phone, Mail, MessageCircle, MapPin, ArrowUp, Instagram } from 'lucide-react';

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith('/studio')) return null;

  const scrollToTop = () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <footer className="site-footer mt-auto border-t border-white/10 bg-dark-walnut pb-12 pt-16 text-soft-cream">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-sand-beige">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-3.5">
              <div className="relative h-14 w-14 shrink-0">
                <Image
                  src="/lhasa-interiors-logo-light.png"
                  alt="Lhasa Interiors"
                  fill
                  className="object-contain"
                />
              </div>
              <div>
                <span className="block font-serif text-xl tracking-[0.06em] uppercase text-dark-walnut">
                  Lhasa Interiors
                </span>
                <span className="block text-[10px] uppercase tracking-[0.22em] text-coffee-brown">
                  Nature · People · Spaces
                </span>
              </div>
            </Link>

            <p className="text-sm text-dark-walnut/80 leading-relaxed max-w-sm">
              Thoughtful residential and commercial interior design studio based in Greater Noida
              West, Delhi NCR. Shaped around how you live and work since 2012.
            </p>

            {/* Social Media */}
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://www.instagram.com/lhasainteriors/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-sand-beige bg-soft-cream text-xs font-medium text-dark-walnut hover:border-coffee-brown hover:text-coffee-brown transition-colors"
                aria-label="Lhasa Interiors on Instagram"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>Instagram</span>
              </a>
              <a
                href="https://wa.me/918448333561"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-sand-beige bg-soft-cream text-xs font-medium text-muted-olive hover:border-muted-olive transition-colors"
                aria-label="Chat on WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-[11px] font-medium tracking-[0.18em] uppercase text-coffee-brown">
              Navigation
            </h4>
            <ul className="space-y-2 text-sm text-dark-walnut/80">
              <li>
                <Link href="/" className="hover:text-coffee-brown transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/projects" className="hover:text-coffee-brown transition-colors">
                  Projects
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-coffee-brown transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-coffee-brown transition-colors">
                  About Studio
                </Link>
              </li>
              <li>
                <Link href="/#process" className="hover:text-coffee-brown transition-colors">
                  Our Process
                </Link>
              </li>
              <li>
                <Link href="/consultation" className="hover:text-coffee-brown transition-colors">
                  Book Consultation
                </Link>
              </li>
              <li>
                <Link href="/get-a-quote" className="hover:text-coffee-brown transition-colors">
                  Get a Quote
                </Link>
              </li>
              <li>
                <Link href="/studio/dashboard" className="hover:text-coffee-brown transition-colors">
                  Studio CRM
                </Link>
              </li>
            </ul>
          </div>

          {/* Services List */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-[11px] font-medium tracking-[0.18em] uppercase text-coffee-brown">
              Services &amp; Coverage
            </h4>
            <ul className="grid grid-cols-1 gap-1.5 text-sm text-dark-walnut/80">
              <li>
                <Link href="/services/residential" className="hover:text-coffee-brown transition-colors">
                  Residential Interior Design
                </Link>
              </li>
              <li>
                <Link href="/services/commercial" className="hover:text-coffee-brown transition-colors">
                  Commercial Interior Design
                </Link>
              </li>
              <li>
                <Link href="/services/kitchen" className="hover:text-coffee-brown transition-colors">
                  Modular Kitchen Design
                </Link>
              </li>
              <li>
                <Link href="/services/bedroom" className="hover:text-coffee-brown transition-colors">
                  Bedroom &amp; Wardrobe Interiors
                </Link>
              </li>
              <li>
                <Link href="/services/living-room" className="hover:text-coffee-brown transition-colors">
                  Living Room &amp; Bathroom Design
                </Link>
              </li>
              <li>
                <Link href="/services/office" className="hover:text-coffee-brown transition-colors">
                  Office &amp; Hospitality Interiors
                </Link>
              </li>
              <li>
                <Link href="/services/vastu" className="hover:text-coffee-brown transition-colors">
                  Vastu-Based Interior Design
                </Link>
              </li>
            </ul>

            <p className="pt-2 text-xs text-dark-walnut/65 leading-relaxed">
              <strong className="font-medium text-dark-walnut">Service Locations:</strong> Noida,
              Greater Noida, Delhi, Gurugram, Ghaziabad, Faridabad &amp; online consultations worldwide.
            </p>
          </div>

          {/* Contact & Studio Location */}
          <div className="lg:col-span-3 space-y-3" id="location">
            <h4 className="text-[11px] font-medium tracking-[0.18em] uppercase text-coffee-brown">
              Contact &amp; Studio
            </h4>
            <div className="space-y-2.5 text-sm text-dark-walnut/85">
              <a
                href="tel:+918448333561"
                className="flex items-center gap-2.5 hover:text-coffee-brown transition-colors"
              >
                <Phone className="w-4 h-4 text-coffee-brown shrink-0" />
                <span>+91-8448333561</span>
              </a>
              <a
                href="mailto:care@lhasainteriors.com"
                className="flex items-center gap-2.5 hover:text-coffee-brown transition-colors"
              >
                <Mail className="w-4 h-4 text-coffee-brown shrink-0" />
                <span>care@lhasainteriors.com</span>
              </a>
              <div className="flex items-start gap-2.5 pt-1 text-xs text-dark-walnut/75 leading-relaxed">
                <MapPin className="w-4 h-4 text-coffee-brown shrink-0 mt-0.5" />
                <span>Golden I, T3-841, Techzone 4, Greater Noida West, Delhi NCR, India</span>
              </div>
            </div>

            <div className="mt-3 rounded-lg overflow-hidden border border-sand-beige h-24 bg-soft-cream">
              <iframe
                title="Lhasa Interiors Studio Location"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
                src="https://maps.google.com/maps?q=Lhasa%20Interiors%20Golden%20I%20T3-841%20Greater%20Noida%20West&z=13&output=embed"
              />
            </div>
          </div>
        </div>

        {/* Bottom Legal & Back to Top */}
        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between text-xs text-dark-walnut/65 gap-4">
          <p>© {new Date().getFullYear()} Lhasa Interiors. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy-policy" className="hover:text-coffee-brown transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-coffee-brown transition-colors">
              Terms &amp; Conditions
            </Link>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1 hover:text-coffee-brown transition-colors"
            >
              Back to top <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
