'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Calendar, MapPin, Phone, MessageCircle } from 'lucide-react';

export function CtaBanner() {
  return (
    <section
      className="relative bg-dark-walnut text-soft-cream py-24 lg:py-32 overflow-hidden"
      id="consultation-cta"
      aria-labelledby="cta-heading"
    >
      {/* Background Architectural Photograph + Calibrated Warm Dark Scrim */}
      <Image
        src="/luxury-forecourt-plum.webp"
        alt="Sunlit architectural courtyard entrance by Lhasa Interiors"
        fill
        className="object-cover object-center opacity-35"
        sizes="100vw"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-dark-walnut/95 via-dark-walnut/80 to-dark-walnut/75 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center space-y-6">
        <p className="text-[11px] font-sans uppercase tracking-[0.24em] text-natural-wood font-medium">
          Begin Your Project
        </p>

        <h2
          id="cta-heading"
          className="font-serif text-3xl sm:text-5xl lg:text-[3.4rem] text-soft-cream font-normal leading-[1.12]"
        >
          Let&apos;s Create a Space That Feels{' '}
          <em className="italic font-normal text-sand-beige">Like You.</em>
        </h2>

        <p className="text-sm sm:text-base text-warm-ivory/85 max-w-xl mx-auto leading-relaxed">
          Book a complimentary design consultation at our Greater Noida West studio, schedule an
          on-site NCR measurement visit, or calculate an instant room-by-room quote.
        </p>

        <div className="pt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <Link
            href="/consultation"
            className="group inline-flex min-h-[60px] items-center justify-center gap-2 rounded-lg bg-warm-ivory px-5 py-4 text-sm font-medium text-dark-walnut transition-colors hover:bg-soft-cream"
          >
            <Calendar className="w-4 h-4 text-coffee-brown" />
            <span>Book a Consultation</span>
          </Link>
          <Link
            href="/consultation?type=site"
            className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-lg border border-sand-beige/70 px-5 py-4 text-sm font-medium text-soft-cream transition-colors hover:border-sand-beige hover:bg-white/10"
          >
            <MapPin className="h-4 w-4 text-sand-beige" />
            <span>Schedule a Site Visit</span>
          </Link>
          <Link
            href="/get-a-quote"
            className="group inline-flex min-h-[60px] items-center justify-center gap-2 rounded-lg border border-sand-beige/70 px-5 py-4 text-sm font-medium text-soft-cream transition-colors hover:border-sand-beige hover:bg-white/10"
          >
            <span>Get a Project Estimate</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 pt-1 text-sm text-warm-ivory/85">
          <a href="tel:+918448333561" className="inline-flex items-center gap-2 transition-colors hover:text-white">
            <Phone className="h-4 w-4" /> +91 84483 33561
          </a>
          <a href="https://wa.me/918448333561" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition-colors hover:text-white">
            <MessageCircle className="h-4 w-4" /> WhatsApp the studio
          </a>
        </div>
      </div>
    </section>
  );
}
