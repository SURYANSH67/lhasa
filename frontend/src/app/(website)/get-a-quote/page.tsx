import Link from 'next/link';
import { smsSettings } from '@/lib/estimateSms';
import Image from 'next/image';
import React from 'react';
import { QuoteWizard } from '@/components/quote-wizard/QuoteWizard';
import { ShieldCheck, Clock, FileSpreadsheet } from 'lucide-react';

// Provider credentials are supplied at runtime, after the release is built.
export const dynamic = 'force-dynamic';
export default function GetAQuotePage() {
  const available = process.env.NODE_ENV === 'development' || Boolean(smsSettings());
  return (
    <main className="min-h-screen bg-[#f5eef7] pb-16 sm:pb-20">
      <section className="relative isolate min-h-[340px] overflow-hidden bg-[#eaddef] sm:min-h-[445px]">
        <div className="absolute inset-0 z-0">
          <Image fill sizes="100vw" fetchPriority="high" loading="eager" src="/hero-plum-luxury-4k.webp" alt="" className="h-full w-full object-cover object-center" />
        </div>
        <div className="absolute inset-0 z-10" style={{ background: 'linear-gradient(90deg, rgba(251,248,252,.99) 0%, rgba(251,248,252,.97) 30%, rgba(251,248,252,.88) 49%, rgba(251,248,252,.58) 66%, rgba(251,248,252,.12) 100%)' }} />
        <div className="relative z-20 mx-auto max-w-7xl px-6 pb-24 pt-12 sm:px-10 sm:pb-28 sm:pt-16 lg:px-14">
          <div className="max-w-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#54145f] sm:text-[11px]">Project estimate <span className="ml-3 inline-block w-10 align-middle border-t border-[#a98552]" /></p>
            <h1 className="mt-4 max-w-lg font-serif text-4xl leading-[1.05] tracking-[-.04em] text-[#2d1733] sm:text-5xl lg:text-[3.5rem]">What would your <span className="block font-normal text-[#54145f]">interiors cost?</span></h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#4c3453]/85 sm:text-base">{available ? 'Choose your rooms, materials and finishes to get a personalised PDF estimate for each room. You can add a floor plan if you have one.' : 'Online estimates are temporarily unavailable. Share your project details with our studio to request a quote.'}</p>
            {available && <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[#4c3453]/90 sm:text-xs"><span className="inline-flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-[#54145f]"/> Room-wise breakdown</span><span className="hidden h-5 border-l border-[#a98552]/45 sm:block"/><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#54145f]"/> Studio rates</span><span className="hidden h-5 border-l border-[#a98552]/45 sm:block"/><span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-[#54145f]"/> 30-day quote reference</span></div>}
          </div>
        </div>
      </section>
      <div className="relative z-10 mx-auto -mt-12 max-w-5xl px-4 sm:px-6">
        {available ? <QuoteWizard /> : (
          <Link className="inline-flex rounded-full bg-[#501747] px-6 py-4 font-semibold text-white" href="/contact">
            Request a quote from the studio →
          </Link>
        )}
      </div>
    </main>
  );
}
