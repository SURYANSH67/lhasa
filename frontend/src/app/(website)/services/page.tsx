'use client';

import React from 'react';
import Image from 'next/image';
import { Check, Sparkles } from 'lucide-react';
import { servicesData } from '@/lib/servicesData';
import { Button } from '@/components/ui/Button';

export default function ServicesPage() {
  return (
    <main className="py-16 sm:py-24 bg-soft-cream min-h-screen">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Header */}
        <div className="max-w-3xl mb-16">
          <p className="text-[11px] uppercase tracking-[0.22em] text-coffee-brown font-medium mb-2.5">
            Interior Design &amp; Turnkey Services
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl text-dark-walnut font-normal leading-[1.12] mb-4">
            Comprehensive design,{' '}
            <em className="italic font-normal text-coffee-brown">turnkey craftsmanship.</em>
          </h1>
          <p className="text-sm sm:text-base text-dark-walnut/80 leading-relaxed">
            Nine focused disciplines across residential, commercial, hospitality, modular kitchens,
            bedrooms, living rooms, bathrooms, executive offices, and Vastu-based interiors.
          </p>
        </div>

        {/* All 9 Editorial Service Bands */}
        <div className="space-y-12">
          {servicesData.map((service, idx) => (
            <section
              key={service.slug}
              id={service.slug}
              className="bg-white border border-sand-beige rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center p-6 sm:p-10 shadow-[0_12px_32px_-20px_rgba(56,37,27,0.14)]"
            >
              <div
                className={`lg:col-span-5 relative h-72 sm:h-96 w-full rounded-t-[140px] rounded-b-xl overflow-hidden border border-sand-beige bg-warm-ivory ${
                  idx % 2 === 1 ? 'lg:order-2' : ''
                }`}
              >
                <Image
                  src={service.heroImage}
                  alt={service.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
              </div>

              <div className={`lg:col-span-7 space-y-5 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-coffee-brown block mb-2">
                    Discipline 0{idx + 1}
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-dark-walnut font-normal mb-2.5">
                    {service.title}
                  </h2>
                  <p className="text-sm sm:text-[15px] text-dark-walnut/80 leading-relaxed">
                    {service.tagline}
                  </p>
                </div>

                <div className="pt-2 border-t border-sand-beige/80 space-y-2.5">
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-coffee-brown">
                    What&apos;s Included
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-[13px] text-dark-walnut/85">
                    {service.inclusions.slice(0, 4).map((inc, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-muted-olive shrink-0 mt-1" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 flex flex-wrap items-center gap-3.5">
                  <Button href={`/services/${service.slug}`} variant="bronze" size="sm">
                    View Details ↗
                  </Button>
                  <Button href="/get-a-quote" variant="outline" size="sm">
                    Estimate Scope Cost
                  </Button>
                </div>
              </div>
            </section>
          ))}
        </div>

        {/* 146 Quality Assurance Banner */}
        <div className="mt-20 p-8 sm:p-12 bg-dark-walnut text-soft-cream rounded-2xl">
          <div className="flex items-center gap-2 text-natural-wood text-xs uppercase tracking-[0.2em] mb-3">
            <Sparkles className="w-4 h-4" />
            <span>Standard on Every Turnkey Project</span>
          </div>
          <h3 className="font-serif text-3xl text-soft-cream mb-3">
            The Lhasa 146-Point Quality Protocol
          </h3>
          <p className="text-sm text-warm-ivory/80 max-w-3xl leading-relaxed mb-7">
            Every residential and commercial project undergoes standardized moisture checks,
            calibrated IS:710 plywood verification, hardware cycle inspection, laser alignment, and
            electrical load testing prior to handover.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href="/consultation" variant="light" size="md">
              Book a Consultation ↗
            </Button>
            <Button href="/consultation?type=site" variant="outline" size="md" className="!border-sand-beige !text-soft-cream hover:!bg-white/10">
              Schedule a Site Visit ↗
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
