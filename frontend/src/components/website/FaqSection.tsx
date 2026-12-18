'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    q: 'Where do you take interior design projects?',
    a: 'Lhasa Interiors is headquartered in Delhi NCR with our design studio in Greater Noida West. We deliver on-site turnkey design and execution across Noida, Greater Noida, Delhi, Gurugram, Ghaziabad, and Faridabad. We also provide online spatial planning & 3D visualization for clients globally.',
  },
  {
    q: 'How is a project estimate prepared?',
    a: 'The online estimator uses your property configuration, area, rooms, finish selection, and location to prepare an indicative room-by-room estimate. A final proposal is prepared after the requirements and site measurements are reviewed.',
  },
  {
    q: 'What is your typical project timeline?',
    a: 'Modular kitchens and wardrobes typically take 3 to 4 weeks. Full residential interior turnkey projects range between 6 to 10 weeks depending on structural modifications and bespoke craftsmanship.',
  },
  {
    q: 'Do you incorporate Vastu Sastra principles?',
    a: 'Yes. Our senior architects and interior designers have specialized expertise in modern Vastu Sastra, harmonizing room orientations, color palettes, kitchen fire zones, and main entryway flow without sacrificing contemporary design aesthetics.',
  },
  {
    q: 'What is the 146-point quality assurance check?',
    a: 'Before project handover, our quality control engineers conduct 146 inspection points covering millwork alignment, hinge fatigue, stone edge chamfering, moisture barriers, electrical MEP safety, and premium finish polish.',
  },
  {
    q: 'Where can I review payment milestones and warranty terms?',
    a: 'The project proposal should document the agreed scope, payment milestones, exclusions, and applicable product or manufacturer warranty terms. Ask the studio to confirm these details for your selected materials before approving the quote.',
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section className="relative overflow-hidden border-b border-sand-beige bg-warm-ivory/45 py-20 lg:py-24" aria-labelledby="faq-heading">
      <div className="mx-auto max-w-3xl px-6">
        <div className="mb-10 text-center">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-coffee-brown">A few useful answers</p>
          <h2 id="faq-heading" className="font-sans text-3xl font-medium tracking-tight text-dark-walnut sm:text-4xl">
            Before we <span className="text-coffee-brown">begin.</span>
          </h2>
        </div>

        <div className="divide-y divide-sand-beige border-y border-sand-beige">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            const answerId = `faq-answer-${idx}`;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  onClick={() => toggle(idx)}
                  className="flex w-full items-center justify-between gap-5 py-5 text-left font-sans text-base font-medium text-dark-walnut transition-colors hover:text-coffee-brown sm:text-lg"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-coffee-brown transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <div id={answerId} hidden={!isOpen} className="pb-5 pr-8 text-sm leading-relaxed text-dark-walnut/75">
                  {faq.a}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
