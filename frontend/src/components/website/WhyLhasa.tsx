'use client';

import React from 'react';
import Image from 'next/image';

const differentiators = [
  {
    num: '01',
    title: 'Design Shaped Around Daily Routines',
    detail:
      'Every floor plan begins with how you cook, host, rest, and store belongings — pairing timeless proportions with Vastu harmony when requested.',
  },
  {
    num: '02',
    title: 'Transparent & Understandable Quotations',
    detail:
      'Detailed room-by-room Bill of Quantities (BOQ) specifying exact BWP plywood grades, hardware brands, finishes, and milestones before work begins.',
  },
  {
    num: '03',
    title: '146 Quality Assurance Checks',
    detail:
      'Every project undergoes calibrated alignment checks, moisture verification, soft-close hardware load testing, and finishing inspection prior to handover.',
  },
  {
    num: '04',
    title: 'In-Person NCR Supervision & Global Online Care',
    detail:
      'Dedicated site engineers across Noida, Greater Noida, Delhi, Gurugram, Ghaziabad, and Faridabad, plus structured virtual design execution globally.',
  },
  {
    num: '05',
    title: 'Complete Accountability Under One Roof',
    detail:
      'Civil modifications, electrical & lighting, modular kitchens, wardrobes, bathroom fittings, and soft styling orchestrated cleanly by one studio.',
  },
];

export function WhyLhasa() {
  return (
    <section
      className="bg-soft-cream py-20 lg:py-28 border-b border-sand-beige"
      aria-labelledby="why-lhasa-heading"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Sticky Manifesto Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
            <div>
              <p className="text-[11px] font-sans uppercase tracking-[0.22em] text-coffee-brown font-medium mb-2.5">
                Why Choose Lhasa Interiors
              </p>
              <h2
                id="why-lhasa-heading"
                className="font-serif text-3xl sm:text-4xl lg:text-[2.9rem] font-normal text-dark-walnut leading-[1.12] mb-4"
              >
                Thoughtful craft,{' '}
                <em className="italic font-normal text-coffee-brown">honest delivery.</em>
              </h2>
              <p className="text-sm sm:text-[15.5px] text-dark-walnut/80 leading-relaxed max-w-md">
                Built on over 12 years of site discipline across Delhi NCR, our difference rests in
                quiet attention to detail rather than loud surface styling.
              </p>
            </div>

            <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-sand-beige bg-warm-ivory">
              <Image
                src="/luxury-bathroom-plum.webp"
                alt="Minimalist travertine and walnut bathroom vanity detailing by Lhasa Interiors"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>
          </div>

          {/* Right Typographic Hairline Rows */}
          <div className="lg:col-span-7 border-t border-sand-beige divide-y divide-sand-beige">
            {differentiators.map((item) => (
              <article key={item.num} className="py-7 sm:py-8 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                <span className="sm:col-span-2 font-mono text-xs tracking-[0.2em] text-coffee-brown font-medium">
                  {item.num}
                </span>
                <div className="sm:col-span-10 space-y-2">
                  <h3 className="font-serif text-2xl sm:text-[1.65rem] text-dark-walnut font-normal leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-dark-walnut/75 leading-[1.7] m-0">
                    {item.detail}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
