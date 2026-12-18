'use client';

import React from 'react';
import {
  MessageSquare,
  ClipboardList,
  Compass,
  FileSpreadsheet,
  Layers,
  Hammer,
  KeyRound,
} from 'lucide-react';

const stages = [
  {
    num: '01',
    title: 'Discovery & Consultation',
    description: 'Initial dialogue at our Greater Noida studio, via video call, or at your site.',
    icon: MessageSquare,
  },
  {
    num: '02',
    title: 'Requirement Understanding',
    description: 'Measuring space, assessing daylight, storage habits, Vastu preferences, and budget.',
    icon: ClipboardList,
  },
  {
    num: '03',
    title: 'Concept & Design',
    description: '2D spatial planning, circulation studies, and bespoke 3D room visualizations.',
    icon: Compass,
  },
  {
    num: '04',
    title: 'Planning & Quotation',
    description: 'Transparent itemized Bill of Quantities (BOQ), clear milestones, and fixed pricing.',
    icon: FileSpreadsheet,
  },
  {
    num: '05',
    title: 'Material Selection',
    description: 'Handpicking marine ply grades, walnut veneers, quartz, stone, hardware, and fabrics.',
    icon: Layers,
  },
  {
    num: '06',
    title: 'Execution & Supervision',
    description: 'Coordinated civil, electrical, lighting, kitchen, and custom carpentry supervision.',
    icon: Hammer,
  },
  {
    num: '07',
    title: 'Final Handover',
    description: '146-point quality audit, thorough cleaning, documentation, and key handover.',
    icon: KeyRound,
  },
];

export function ProcessWalkthrough() {
  return (
    <section
      className="bg-warm-ivory/60 py-20 lg:py-28 border-b border-sand-beige"
      id="process"
      aria-labelledby="process-heading"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Heading Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 mb-14 border-b border-sand-beige">
          <div className="max-w-xl">
            <p className="text-[11px] font-sans uppercase tracking-[0.22em] text-coffee-brown font-medium mb-2.5">
              Our 7-Stage Design Process
            </p>
            <h2
              id="process-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.9rem] font-normal text-dark-walnut leading-[1.12]"
            >
              From first sketch to{' '}
              <em className="italic font-normal text-coffee-brown">final handover.</em>
            </h2>
          </div>

          <p className="text-sm text-dark-walnut/75 max-w-md leading-relaxed">
            Seven disciplined stages ensuring material clarity, predictable costs, and calm site
            delivery without last-minute surprises.
          </p>
        </div>

        {/* A connected desktop timeline becomes a vertical sequence on smaller screens. */}
        <ol className="relative grid grid-cols-1 gap-y-0 sm:grid-cols-2 sm:gap-x-8 xl:grid-cols-7 xl:gap-x-0">
          {stages.map((stage) => {
            const Icon = stage.icon;
            return (
              <li key={stage.num} className="group relative border-l border-natural-wood/45 py-5 pl-7 sm:border-l-0 sm:border-t sm:border-natural-wood/45 sm:pl-0 sm:pt-6 xl:px-3">
                <div className="absolute -left-[17px] top-5 flex h-8 w-8 items-center justify-center rounded-full border border-sand-beige bg-soft-cream text-coffee-brown transition-colors group-hover:border-coffee-brown sm:left-0 sm:top-[-17px] xl:left-1/2 xl:-translate-x-1/2">
                  <Icon className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
                </div>
                <div className="mb-2 flex items-center gap-3 sm:mb-4 xl:justify-between">
                  <span className="font-mono text-[11px] font-medium tracking-[0.16em] text-coffee-brown">
                    STAGE {stage.num}
                  </span>
                  <span className="hidden h-px flex-1 bg-sand-beige sm:block lg:hidden" />
                  <span className="hidden font-serif text-xl font-normal text-coffee-brown/60 xl:block">
                    {stage.num}
                  </span>
                </div>
                <div>
                  <h3 className="mb-2 font-sans text-base font-medium leading-snug text-dark-walnut sm:text-lg">
                    {stage.title}
                  </h3>
                  <p className="m-0 text-xs leading-relaxed text-dark-walnut/75 sm:text-[13px]">
                    {stage.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
