'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Play } from 'lucide-react';

export function EditorialHero() {
  return (
    <section className="relative isolate min-h-[680px] overflow-hidden bg-[#f1e8f3] text-dark-walnut sm:min-h-[700px] lg:min-h-[720px]" aria-labelledby="hero-headline">
      <Image
        src="/hero-lhasa-final-4k.webp"
        alt="Luxury lavender living room with plum velvet seating, walnut shelves, and champagne brass lighting"
        fill
        priority
        sizes="100vw"
        className="home-camera absolute inset-0 z-0 object-cover object-center"
      />
      <div className="relative z-10 mx-auto flex min-h-[680px] max-w-[1600px] items-center px-6 pb-24 pt-24 sm:min-h-[700px] sm:px-10 lg:min-h-[720px] lg:px-14 lg:pb-20 lg:pt-16">
        <div className="home-intro relative z-10 max-w-[620px] lg:-mt-2">
          <p className="mb-5 flex items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#54145f] sm:text-[11px]">
            Design · Plan · Transform <span className="h-px w-16 bg-[#a98552]/80" />
          </p>
          <h1 id="hero-headline" className="mb-5 font-sans text-[2.8rem] font-medium leading-[0.98] tracking-[-0.055em] text-[#2d1733] sm:text-[3.35rem] lg:text-[4rem]">
            Transform Your<br />Space with<br /><span className="font-normal italic text-[#54145f]">Lhasa Interiors</span>
          </h1>
          <p className="mb-7 max-w-[500px] text-[15px] leading-[1.65] text-[#382b3d] sm:text-base">
            Premium interior design for modern homes, workspaces and commercial spaces.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/projects" className="group inline-flex items-center gap-2.5 rounded-lg bg-[#54145f] px-6 py-3.5 text-sm font-medium text-white shadow-[0_12px_22px_-14px_rgba(55,18,64,.55)] transition hover:bg-dark-walnut">
              Explore Our Work <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link href="/about" className="inline-flex items-center gap-2 rounded-lg border border-[#8a5892] bg-[#fbf8fc]/85 px-5 py-3.5 text-sm font-medium text-[#2d1733] transition hover:border-[#54145f] hover:bg-white/95">
              <Play className="h-4 w-4" /> Watch Our Story
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
