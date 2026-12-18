'use client';

import React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/Button';

const pillars = [
  {
    code: '01',
    title: 'Spatial Architecture & Vastu',
    role: 'Planning & Zoning Desk',
    summary:
      'Calibrated floor layouts balancing daylight, functional storage circulation, and Vastu Shastra orientation.',
  },
  {
    code: '02',
    title: 'Materiality & Custom Millwork',
    role: 'Design & Finishes Studio',
    summary:
      'Warm walnut veneers, IS:710 Boiling Water Proof carcasses, quartz stone, linen textiles, and calibrated lighting.',
  },
  {
    code: '03',
    title: '146-Point Execution Craft',
    role: 'Site Engineering & Supervision',
    summary:
      'Disciplined civil coordination, electrical & MEP checks, factory modular installation, and thorough final handover.',
  },
];

export default function AboutPage() {
  return (
    <main className="py-16 sm:py-24 bg-soft-cream min-h-screen">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <p className="text-[11px] uppercase tracking-[0.22em] text-coffee-brown font-medium mb-2.5">
            About Lhasa Interiors
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl text-dark-walnut font-normal leading-[1.12] mb-5">
            Crafting spaces that feel{' '}
            <em className="italic font-normal text-coffee-brown">like you.</em>
          </h1>
          <p className="text-sm sm:text-base text-dark-walnut/80 leading-relaxed">
            Founded in 2012, Lhasa Interiors is an interior design studio based in Golden I,
            Greater Noida West (Delhi NCR). We create distinctive homes and commercial spaces
            shaped around the way people actually live and work.
          </p>
        </div>

        {/* Hero Photograph */}
        <div className="relative h-80 sm:h-[500px] w-full rounded-2xl overflow-hidden border border-sand-beige mb-20 bg-warm-ivory">
          <Image
            src="/luxury-arch-plum.webp"
            alt="Lhasa Interiors Archway Dining Space"
            fill
            className="object-cover"
            priority
          />
        </div>

        {/* Philosophy & Verified Credentials */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start mb-24">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-coffee-brown block">
              Our Philosophy
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-dark-walnut font-normal leading-snug">
              Good design is felt before it is seen.
            </h2>
            <p className="text-sm sm:text-base text-dark-walnut/80 leading-[1.75]">
              We craft interiors grounded in warm walnut timber, natural stone, breathable
              limewash, soft ambient light, and disciplined storage engineering. Every layout starts
              with attentive listening — aligning aesthetic warmth with functional practicality.
            </p>
            <p className="text-sm sm:text-base text-dark-walnut/80 leading-[1.75]">
              From our Greater Noida West studio, we provide on-site consultations across Noida,
              Greater Noida, New Delhi, Gurugram, Ghaziabad, and Faridabad, alongside structured
              online design services globally.
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="p-6 bg-white border border-sand-beige rounded-2xl">
              <span className="font-serif text-3xl sm:text-4xl text-dark-walnut block mb-1">12+</span>
              <span className="text-[11px] text-coffee-brown font-medium uppercase tracking-[0.16em] block mb-2">
                Years Experience
              </span>
              <p className="text-xs text-dark-walnut/75 m-0">
                Designing residential and commercial spaces across Delhi NCR since 2012.
              </p>
            </div>

            <div className="p-6 bg-white border border-sand-beige rounded-2xl">
              <span className="font-serif text-3xl sm:text-4xl text-dark-walnut block mb-1">2,000+</span>
              <span className="text-[11px] text-coffee-brown font-medium uppercase tracking-[0.16em] block mb-2">
                Happy Customers
              </span>
              <p className="text-xs text-dark-walnut/75 m-0">
                Homes and commercial properties transformed across NCR &amp; online.
              </p>
            </div>

            <div className="p-6 bg-white border border-sand-beige rounded-2xl">
              <span className="font-serif text-3xl sm:text-4xl text-dark-walnut block mb-1">146</span>
              <span className="text-[11px] text-coffee-brown font-medium uppercase tracking-[0.16em] block mb-2">
                Quality Checks
              </span>
              <p className="text-xs text-dark-walnut/75 m-0">
                Multi-point inspection protocol verifying joinery, finishes &amp; utilities.
              </p>
            </div>

            <div className="p-6 bg-white border border-sand-beige rounded-2xl">
              <span className="font-serif text-3xl sm:text-4xl text-dark-walnut block mb-1">End-to-End</span>
              <span className="text-[11px] text-coffee-brown font-medium uppercase tracking-[0.16em] block mb-2">
                Turnkey Delivery
              </span>
              <p className="text-xs text-dark-walnut/75 m-0">
                From discovery and 3D renders through supervised handover.
              </p>
            </div>
          </div>
        </div>

        {/* Studio Practice Disciplines */}
        <div className="mb-24">
          <div className="max-w-2xl mb-10">
            <p className="text-[11px] uppercase tracking-[0.22em] text-coffee-brown font-medium mb-2">
              Studio Practice
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-dark-walnut font-normal">
              Multidisciplinary architects, designers &amp; site engineers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pillars.map((pillar) => (
              <div
                key={pillar.code}
                className="bg-white border border-sand-beige rounded-2xl p-8 space-y-3"
              >
                <span className="font-mono text-xs text-coffee-brown block">{pillar.code}</span>
                <h3 className="font-serif text-2xl text-dark-walnut font-normal">{pillar.title}</h3>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-coffee-brown">
                  {pillar.role}
                </span>
                <p className="text-xs sm:text-sm text-dark-walnut/75 leading-relaxed m-0">
                  {pillar.summary}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Studio Consultation CTA */}
        <div className="p-8 sm:p-12 bg-dark-walnut text-soft-cream rounded-2xl text-center">
          <h3 className="font-serif text-2xl sm:text-4xl text-soft-cream mb-3">
            Visit Lhasa Interiors at Golden I, Greater Noida West
          </h3>
          <p className="text-sm text-warm-ivory/80 max-w-xl mx-auto mb-7">
            Explore material swatches and discuss your residential or commercial space with our design team.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button href="/consultation" variant="light" size="md">
              Book a Consultation ↗
            </Button>
            <Button href="/get-a-quote" variant="bronze" size="md">
              Get a Free Quote
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
