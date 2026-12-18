import React from 'react';
import { QuoteWizard } from '@/components/quote-wizard/QuoteWizard';
import { ShieldCheck, Clock, Award, FileSpreadsheet } from 'lucide-react';

export default function GetAQuotePage() {
  return (
    <main className="min-h-screen bg-[#f8f5ef] px-0 pb-14 pt-10 sm:pb-20 sm:pt-14">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="mx-auto mb-8 max-w-3xl text-center sm:mb-9">
          <p className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-coffee-brown">
            Project estimate
          </p>
          <h1 className="mb-3 font-serif text-3xl font-medium leading-[1.12] tracking-[-0.035em] text-dark-walnut sm:text-[2.75rem]">
            What would your{' '}
            <em className="font-medium italic text-coffee-brown">interiors cost?</em>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-dark-walnut/75 sm:text-[15px]">
            Verify your contact details, then choose rooms and finishes for a room-by-room PDF estimate. A floor plan is optional.
          </p>
        </div>

        <div className="mb-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-dark-walnut/75 sm:mb-9 sm:text-xs">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-coffee-brown" />
            <span>Room-wise breakdown</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-coffee-brown" />
            <span>Studio rates</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-coffee-brown" />
            <span>30-day quote reference</span>
          </div>
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-coffee-brown" />
            <span>146 quality checks</span>
          </div>
        </div>

        <QuoteWizard />
      </div>
    </main>
  );
}
