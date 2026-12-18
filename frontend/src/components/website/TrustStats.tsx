'use client';

import React from 'react';
import { CalendarDays, House, ShieldCheck, Infinity as InfinityIcon } from 'lucide-react';
import { CountUp } from '@/components/ui/CountUp';

const trustMetrics = [
  { icon: CalendarDays, figure: '12+', count: 12, suffix: '+', label: 'Years of Experience' },
  { icon: House, figure: '2,000+', count: 2000, suffix: '+', label: 'Happy Homes' },
  { icon: ShieldCheck, figure: '146+', count: 146, suffix: '+', label: 'Quality Checks' },
  { icon: InfinityIcon, figure: 'End-to-End', label: 'Design & Execution' },
];

export function TrustStats() {
  return (
    <section className="home-trust-wave relative z-20 -mt-20 px-5 pb-14 pt-14 sm:px-8 sm:pt-16 lg:-mt-24 lg:px-12 lg:pb-20 lg:pt-20" aria-label="Lhasa Interiors studio credentials">
      <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[-2px] h-[170px] w-full" viewBox="0 0 1600 180" preserveAspectRatio="none">
        <path d="M0 72C240 4 445 8 690 48c248 40 440 47 650 14 102-16 186-39 260-62v180H0Z" fill="#fbf8fc" />
      </svg>
      <div className="relative mx-auto grid max-w-[1440px] grid-cols-2 overflow-hidden border-y border-[#c5a9cb]/55 bg-[#fbf8fc]/70 py-3 sm:py-4 lg:grid-cols-4 lg:border-y-0 lg:bg-transparent lg:py-2">
        {trustMetrics.map((item, index) => {
          const Icon = item.icon;
          return (
            <article key={item.label} className={`group relative flex min-h-[92px] items-center justify-center gap-3 rounded-2xl px-2 py-4 transition-all duration-300 hover:-translate-y-1 hover:bg-white/70 hover:shadow-[0_15px_35px_-20px_rgba(57,24,64,.42)] sm:min-h-[112px] sm:gap-4 sm:px-6 sm:py-5 ${index < 2 ? 'border-b border-[#c5a9cb]/55 lg:border-b-0' : ''} ${index % 2 === 0 ? 'border-r border-[#c5a9cb]/55' : ''} ${index < 3 ? 'lg:border-r lg:border-[#c5a9cb]/65' : ''}`}>
              <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#d8c3df]/70 bg-gradient-to-br from-[#fffdfd] via-[#f9f1fb] to-[#e8d8ec] text-[#54145f] shadow-[inset_0_1px_0_rgba(255,255,255,.95),0_7px_16px_-10px_rgba(55,24,63,.45)] transition-all duration-300 group-hover:scale-105 group-hover:shadow-[0_10px_20px_-10px_rgba(84,20,95,.4)] sm:h-14 sm:w-14">
                <Icon className="h-5 w-5 transition-transform duration-300 group-hover:rotate-3 sm:h-7 sm:w-7" strokeWidth={1.55} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="whitespace-nowrap text-lg font-semibold leading-tight tracking-[-0.045em] text-dark-walnut transition-colors duration-300 group-hover:text-[#54145f] sm:text-[1.7rem]">
                  {item.count !== undefined ? <CountUp end={item.count} suffix={item.suffix} /> : item.figure}
                </div>
                <span aria-hidden="true" className="mt-1.5 block h-[2px] w-6 rounded-full bg-gradient-to-r from-[#a76539] to-[#e6c9a7] transition-all duration-300 group-hover:w-10" />
                <p className="mt-1 text-[9px] leading-snug text-dark-walnut/70 sm:text-xs">{item.label}</p>
              </div>
            </article>
          );
        })}
      </div>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full" viewBox="0 0 1600 70" preserveAspectRatio="none">
        <path d="M0 30C260 5 430 9 680 31c260 23 468 25 690 3 90-9 164-21 230-34v70H0Z" fill="#f1e8f3" />
      </svg>
    </section>
  );
}
