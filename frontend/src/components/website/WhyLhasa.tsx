'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

const reasons = [
  {
    q: 'Design tailored to your routines',
    a: 'We ask how you cook, work and host guests. Your answers guide where we place storage, furniture and lighting.',
  },
  {
    q: 'Materials and finishes you can compare',
    a: 'Review stone, fabric and wood samples together in our studio. We explain how each choice affects the look, upkeep and cost of your space.',
  },
  {
    q: 'Clear room-by-room estimates',
    a: 'Your estimate lists materials, hardware and finishes by room. You can compare costs before approving the work.',
    link: { href: '/get-a-quote', label: 'Get a project estimate' },
  },
  {
    q: 'Site supervision and quality checks',
    a: 'Our team coordinates contractors and checks the work against your plans, from moisture protection to cabinet alignment. You can also review decisions with us online.',
  },
  {
    q: 'An agreed handover schedule',
    a: 'We confirm the scope, materials and site requirements with you before setting a handover date. We explain which approvals and payments keep work on schedule and walk through the finished space with you.',
    link: { href: '/terms#delivery', label: 'View delivery conditions' },
  },
];

export function WhyLhasa() {
  const [selected, setSelected] = useState(0);

  return (
    <div id="why-lhasa" className="my-5 scroll-mt-24">
      <div role="group" aria-label="Why choose Lhasa Interiors" className="divide-y divide-coffee-brown/15 border-y border-coffee-brown/15">
        {reasons.map(({ q }, i) => (
          <button
            key={q}
            type="button"
            aria-pressed={selected === i}
            aria-controls="studio-answer"
            onClick={() => setSelected(i)}
            className="group flex min-h-12 w-full items-center gap-3 py-2 text-left leading-snug tracking-tight hover:text-coffee-brown aria-pressed:bg-coffee-brown/5 aria-pressed:text-coffee-brown sm:text-lg"
          >
            <span className="w-8 shrink-0 text-center text-sm tabular-nums text-coffee-brown/70">0{i + 1}</span>
            <span className="grow">{q}</span>
            <ChevronRight size={18} aria-hidden className="mr-2 shrink-0 group-aria-pressed:rotate-90" />
          </button>
        ))}
      </div>
      {/* The longest answer sizes this shared row at every viewport width. */}
      <div id="studio-answer" aria-live="polite" aria-atomic="true" className="mt-4 grid border-l-2 border-natural-wood pl-4">
        {reasons.map(({ q, a, link }, i) => (
          <div key={q} aria-hidden={selected !== i}
            className={`col-start-1 row-start-1 leading-relaxed text-dark-walnut/80 ${selected === i ? 'visible' : 'invisible'}`}>
            <p>{a}</p>
            {link && <Link href={link.href} className="mt-1 block w-fit text-coffee-brown underline underline-offset-4">{link.label}</Link>}
          </div>
        ))}
      </div>
    </div>
  );
}
