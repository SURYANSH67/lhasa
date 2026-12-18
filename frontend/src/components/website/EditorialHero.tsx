'use client';

import { TrustStats } from './TrustStats';
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Play } from 'lucide-react';

export function EditorialHero() {
  return (
    <section
      className="relative isolate flex flex-col pt-[76px] overflow-hidden bg-[#f4e6df] text-dark-walnut"
      aria-labelledby="hero-headline"
    >
      <div className="flex flex-col-reverse lg:grid">
        <Image
          src="/hero-plum-armchair.png"
          alt="Sunlit living room with a cream sofa, plum armchair, brass floor lamp and flowers on a marble coffee table"
          width={1672}
          height={941}
          priority
          sizes="100vw"
          className="block h-auto w-full lg:col-start-1 lg:row-start-1 lg:self-end"
        />
        <div className="relative z-10 mx-auto flex w-full max-w-[1800px] items-center px-[5.2%] py-9 lg:col-start-1 lg:row-start-1 lg:pt-8 lg:pb-[clamp(100px,7vw,144px)]">
          <div className="home-intro relative z-10 max-w-[620px] lg:-mt-2">
            <p className="mb-5 flex items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#54145f] sm:text-xs lg:text-[clamp(12px,.82vw,15px)]">
              Design · Plan · Transform <span className="h-px w-[9vw] bg-[#54145f]/35" />
            </p>
            <h1
              id="hero-headline"
              style={{ fontFamily: '"Times New Roman", Times, serif' }}
              className="mb-6 text-[clamp(2.4rem,12.6vw,4rem)] font-normal leading-[.96] tracking-[-.048em] text-[#2d1733] sm:text-[7.2vw] lg:text-[clamp(3.75rem,5.6vw,6.6rem)]"
            >
              Transform Your
              <br />
              Space with
              <br />
              <span className="font-normal italic text-[#54145f]">Lhasa Interiors</span>
            </h1>
            <p className="mb-8 max-w-[23em] text-[15px] leading-[1.45] text-[#382b3d] sm:text-base lg:text-[clamp(16px,1.23vw,22px)]">
              Premium interior design for modern homes, workspaces and commercial spaces.
            </p>
            <div className="flex flex-wrap items-center gap-2 sm:gap-5">
              <Link
                href="/projects"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#54145f] px-3 py-3 text-xs sm:px-7 sm:py-4 sm:text-sm lg:text-[clamp(14px,.95vw,17px)] font-medium text-white shadow-[0_12px_22px_-14px_rgba(55,18,64,.55)] transition hover:bg-dark-walnut"
              >
                Explore Our Work{' '}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full border border-[#8a5892] bg-[#fbf8fc]/85 px-3 py-3 text-xs sm:px-7 sm:py-4 sm:text-sm lg:text-[clamp(14px,.95vw,17px)] font-medium text-[#2d1733] transition hover:border-[#54145f] hover:bg-white/95"
              >
                <Play className="h-4 w-4" /> Watch Our Story
              </Link>
            </div>
          </div>
        </div>
      </div>
      <TrustStats />
    </section>
  );
}
