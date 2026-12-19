'use client';

import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export function HomeAccordion({
  items,
  numbered = false,
}: {
  items: { q: string; a: string }[];
  numbered?: boolean;
}) {
  const [active, setActive] = useState<number | null>(0);
  const id = useId();
  return (
    <div className="divide-y divide-[#471447]/15 border-y border-[#471447]/15">
      {items.map(({ q, a }, i) => {
        const open = active === i;
        const panel = id + '-' + i;
        return (
          <div key={q}>
            <h3>
              <button
                type="button"
                className="flex w-full items-center gap-3 py-4 text-left text-base font-medium leading-snug tracking-tight hover:text-coffee-brown aria-expanded:text-coffee-brown sm:py-5 sm:text-lg"
                aria-expanded={open}
                aria-controls={panel}
                onClick={() => setActive(open ? null : i)}
              >
                {numbered && (
                  <span className="w-8 shrink-0 text-sm tabular-nums text-coffee-brown/70">0{i + 1}</span>
                )}
                <span className="grow">{q}</span>
                {open ? (
                  <Minus aria-hidden className="shrink-0" size={19} />
                ) : (
                  <Plus aria-hidden className="shrink-0" size={19} />
                )}
              </button>
            </h3>
            <div
              id={panel}
              aria-hidden={!open}
              className={`grid motion-safe:transition-[grid-template-rows] motion-safe:duration-300 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
            >
              <div className="min-h-0 overflow-hidden">
                <p
                  className={`max-w-[72ch] pb-6 pr-5 text-[15px] leading-relaxed text-dark-walnut/75 sm:text-base ${numbered ? 'pl-11' : ''}`}
                >
                  {a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
