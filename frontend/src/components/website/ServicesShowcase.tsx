'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Check } from 'lucide-react';
import { servicesData } from '@/lib/servicesData';

export function ServicesShowcase() {
  const [selectedSlug, setSelectedSlug] = useState<string>(servicesData[0].slug);

  const activeService =
    servicesData.find((s) => s.slug === selectedSlug) || servicesData[0];

  return (
    <section
      className="bg-warm-ivory/50 py-20 lg:py-28 border-b border-sand-beige"
      id="services"
      aria-labelledby="services-heading"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Heading Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div className="max-w-xl">
            <p className="text-[11px] font-sans uppercase tracking-[0.22em] text-coffee-brown font-medium mb-2.5">
              Design &amp; Turnkey Scopes
            </p>
            <h2
              id="services-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.9rem] font-normal text-dark-walnut leading-[1.12]"
            >
              Nine tailored disciplines,{' '}
              <em className="italic font-normal text-coffee-brown">one cohesive craft.</em>
            </h2>
          </div>

          <div className="flex flex-col sm:items-end gap-2">
            <p className="text-sm text-dark-walnut/75 max-w-md lg:text-right leading-relaxed">
              Every residential, commercial, and Vastu interior project is shaped with dedicated
              architects and our 146-check execution standard.
            </p>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-coffee-brown hover:text-dark-walnut transition-colors"
            >
              <span>Compare all 9 service scopes</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Interactive Split Architectural Spotlight + Quick Directory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Clean Editorial Discipline Selector */}
          <div className="lg:col-span-5 divide-y divide-sand-beige border-t border-b border-sand-beige">
            {servicesData.map((service, idx) => {
              const isSelected = service.slug === activeService.slug;
              return (
                <button
                  key={service.slug}
                  type="button"
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') setSelectedSlug(service.slug);
                  }}
                  onFocus={() => setSelectedSlug(service.slug)}
                  onClick={() => setSelectedSlug(service.slug)}
                  className={`w-full text-left py-4 px-3 flex items-center justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'bg-soft-cream text-dark-walnut'
                      : 'text-dark-walnut/75 hover:bg-soft-cream/60 hover:text-dark-walnut'
                  }`}
                >
                  <div className="flex items-baseline gap-4">
                    <span className="text-[11px] font-mono text-coffee-brown font-medium tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="font-serif text-xl sm:text-[1.35rem] font-normal leading-snug">
                      {service.title}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 transition-transform ${
                      isSelected ? 'text-coffee-brown translate-x-0.5' : 'text-natural-wood'
                    }`}
                  >
                    {isSelected ? 'Active →' : 'Inspect'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right: Active Service Architectural Feature Sheet */}
          <div className="lg:col-span-7 bg-soft-cream border border-sand-beige rounded-2xl p-6 sm:p-8 lg:p-10 shadow-[0_18px_45px_-26px_rgba(56,37,27,0.2)]">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-5">
                <div className="relative aspect-[4/5] w-full rounded-t-[110px] rounded-b-xl overflow-hidden border border-sand-beige bg-warm-ivory">
                  <Image
                    src={activeService.heroImage}
                    alt={activeService.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 24vw"
                  />
                </div>
              </div>

              <div className="md:col-span-7 space-y-5">
                <div>
                  <span className="text-[10.5px] font-sans uppercase tracking-[0.2em] text-coffee-brown font-medium block mb-1.5">
                    Featured Scope
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl text-dark-walnut font-normal leading-tight mb-2">
                    {activeService.title}
                  </h3>
                  <p className="text-sm text-dark-walnut/80 leading-relaxed">
                    {activeService.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-sand-beige/80">
                  <h4 className="text-[10.5px] font-sans uppercase tracking-[0.18em] text-coffee-brown font-medium mb-3">
                    What&apos;s Included
                  </h4>
                  <ul className="space-y-2.5 text-xs sm:text-[13px] text-dark-walnut/85">
                    {activeService.inclusions.slice(0, 4).map((inc, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check className="w-3.5 h-3.5 text-muted-olive shrink-0 mt-1" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 flex flex-wrap items-center gap-3.5">
                  <Link
                    href={`/services/${activeService.slug}`}
                    className="inline-flex items-center gap-2 bg-coffee-brown text-soft-cream px-5 py-2.5 rounded-full text-xs sm:text-[13px] font-medium hover:bg-dark-walnut transition-colors"
                  >
                    <span>View Details</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/get-a-quote"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-xs sm:text-[13px] font-medium text-coffee-brown border border-natural-wood hover:border-coffee-brown hover:bg-warm-ivory transition-colors"
                  >
                    Get Scope Estimate
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
