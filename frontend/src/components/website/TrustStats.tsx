'use client';

import React from 'react';
import { Gem, House, ShieldCheck, Infinity as InfinityIcon } from 'lucide-react';
import { CountUp } from '@/components/ui/CountUp';

const trustMetrics = [
  { icon: Gem, figure: '12+', count: 12, suffix: '+', label: 'Years of Experience' },
  { icon: House, figure: '2,000+', count: 2000, suffix: '+', label: 'Happy Homes' },
  { icon: ShieldCheck, figure: '146+', count: 146, suffix: '+', label: 'Quality Checks' },
  { icon: InfinityIcon, figure: 'End-to-End', label: 'Design & Execution' },
];

export function TrustStats() {
  return (
    <section
      aria-label="Lhasa Interiors studio credentials"
      className="relative z-10 flex items-center justify-center gap-3 border-t border-white/40 bg-[#fff6f5]/75 pl-1 pr-[72px] py-3 sm:px-[2%] sm:pr-20 md:min-h-[100px] lg:absolute lg:inset-x-0 lg:bottom-0 lg:min-h-[clamp(76px,5.3vw,112px)] lg:py-2 lg:pr-20 lg:bg-[#fff6f5]/80"
    >
      <span
        aria-hidden="true"
        className="hidden h-px w-[5vw] bg-gradient-to-r from-[#54145f] to-[#54145f]/10 lg:block"
      />
      <div className="grid w-full max-w-[1620px] grid-cols-2 md:grid-cols-4">
        {trustMetrics.map(({ icon: Icon, count, suffix, figure, label }, index) => (
          <article
            key={label}
            className={`flex flex-col items-center justify-center gap-1 text-center sm:flex-row sm:text-left border-[#54145f]/35 py-3 sm:gap-2 md:py-1 lg:gap-[1.8vw] ${index % 2 ? 'border-l' : ''} ${index === 2 ? 'md:border-l' : ''} ${index < 2 ? 'border-b md:border-b-0' : ''}`}
          >
            <Icon
              aria-hidden="true"
              strokeWidth={1.45}
              className="size-6 shrink-0 text-[#51134f] sm:size-8 lg:size-[clamp(34px,2.7vw,50px)]"
            />
            <div className="min-w-0">
              <div className="text-base font-semibold leading-tight tracking-tight sm:text-xl lg:text-[clamp(20px,1.5vw,29px)]">
                {count !== undefined ? <CountUp end={count} suffix={suffix} /> : figure}
              </div>
              <p className="mt-1 text-[10px] leading-snug text-dark-walnut/80 sm:text-xs lg:text-[clamp(12px,.9vw,17px)]">
                {label}
              </p>
            </div>
          </article>
        ))}
      </div>
      <span
        aria-hidden="true"
        className="hidden h-px w-[5vw] bg-gradient-to-l from-[#54145f] to-[#54145f]/10 lg:block"
      />
    </section>
  );
}
