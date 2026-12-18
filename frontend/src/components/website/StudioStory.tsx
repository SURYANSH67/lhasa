'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';

export function StudioStory() {
  return (
    <section
      className="bg-soft-cream py-20 lg:py-28 border-b border-sand-beige"
      id="about"
      aria-labelledby="about-heading"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Split Image Composition */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-12 gap-4 sm:gap-6 items-end">
              <div className="col-span-7 relative aspect-[3/4] rounded-2xl overflow-hidden border border-sand-beige bg-warm-ivory">
                <Image
                  src="/studio-material-library-plum.webp"
                  alt="Lhasa Interiors design studio material library with stone, fabric, and walnut samples"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 58vw, 28vw"
                />
              </div>
              <div className="col-span-5 space-y-4">
                <div className="relative aspect-[4/5] rounded-t-[100px] rounded-b-xl overflow-hidden border border-sand-beige bg-warm-ivory">
                  <Image
                    src="/designer-kitchen-plum.webp"
                    alt="Walnut and plum kitchen with a marble island and champagne brass lighting"
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 40vw, 20vw"
                  />
                </div>
                <div className="p-4 sm:p-5 bg-warm-ivory border border-sand-beige rounded-xl">
                  <span className="block font-serif text-xl sm:text-2xl text-dark-walnut">
                    Est. 2012
                  </span>
                  <span className="block text-[11px] uppercase tracking-[0.16em] text-coffee-brown mt-1">
                    Golden I · Greater Noida West
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Editorial Story */}
          <div className="lg:col-span-6 space-y-6">
            <p className="text-[11px] font-sans uppercase tracking-[0.22em] text-coffee-brown font-medium">
              About Lhasa Interiors
            </p>

            <h2
              id="about-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.9rem] font-normal text-dark-walnut leading-[1.12]"
            >
              Good design is felt{' '}
              <em className="italic font-normal text-coffee-brown">before it is seen.</em>
            </h2>

            <div className="space-y-4 text-[15px] sm:text-base text-dark-walnut/80 leading-[1.75]">
              <p>
                Since 2012, our Delhi NCR studio has shaped homes and workspaces around natural
                materials, warm architecture, and the way people live every day.
              </p>
              <p>
                From our Greater Noida West studio, we work across Delhi NCR and offer virtual design
                consultations for projects further afield.
              </p>
            </div>

            <div className="pt-4 border-t border-sand-beige flex flex-wrap items-center gap-6">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 bg-coffee-brown text-soft-cream px-6 py-3 rounded-full text-sm font-medium hover:bg-dark-walnut transition-colors"
              >
                <span>Meet Our Studio</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>

              <Link
                href="/consultation"
                className="text-sm font-medium text-coffee-brown underline underline-offset-4 decoration-natural-wood hover:text-dark-walnut transition-colors"
              >
                Book a Studio Visit →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
