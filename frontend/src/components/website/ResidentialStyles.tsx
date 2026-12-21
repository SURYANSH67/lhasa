'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { Check, Eye, GitCompareArrows, Palette, RotateCcw, X } from 'lucide-react';
import { residential, resolveResidentialTheme } from '@/lib/floorplan/residential';

export default function ResidentialStyles({
  room,
  current,
  apply,
}: {
  room: string;
  current: string;
  apply: (theme: string, all: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selection, choose] = useState(current);
  const [compare, setCompare] = useState(false);
  const selected = resolveResidentialTheme(selection);
  const active = residential[selected];
  const currentTheme = resolveResidentialTheme(current);

  const applyTheme = (theme: string, all: boolean) => {
    apply(theme, all);
    dialog.current?.close();
  };

  return (
    <>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full bg-[#54145f] px-4 py-2 text-white transition hover:bg-[#3f1048] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8d5b91] focus-visible:ring-offset-2"
        onClick={() => {
          choose(currentTheme);
          setCompare(false);
          dialog.current?.showModal();
        }}
      >
        <Palette size={15} />
        Interior styles
      </button>
      <dialog
        data-lenis-prevent=""
        className="m-auto max-h-[92svh] w-[min(96vw,1260px)] overflow-hidden rounded-3xl border border-[#eadfe9] bg-[#fcf9f7] text-dark-walnut shadow-[0_28px_90px_rgba(38,19,38,.22)] backdrop:bg-[#231529]/55"
        ref={dialog}
        aria-label="Residential interior styles"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#eee5ed] p-5 sm:p-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#794776]">Lhasa Interiors · Vastu Consultation</p>
            <h3 className="mt-1 font-serif text-2xl sm:text-3xl">Residential interior styles</h3>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#716675]">
              Choose an interior for {room} or apply it across your home. Existing room dimensions, walls and furniture positions are preserved.
            </p>
          </div>
          <button type="button" aria-label="Close styles" onClick={() => dialog.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#e7dbe6] bg-white transition hover:bg-[#f7f0f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54145f]">
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[min(68svh,780px)] overflow-y-auto overscroll-contain p-4 sm:p-6">
          <section aria-label="Theme preview" className="mb-5 overflow-hidden rounded-2xl border border-[#eadfe9] bg-white sm:flex">
            <div className="relative aspect-[16/8] w-full shrink-0 overflow-hidden sm:aspect-[16/8] sm:w-[36%]">
              <Image src={active.image} alt={`${selected} interior preview`} fill priority sizes="(max-width: 640px) 96vw, 450px" className="object-cover" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center p-4 sm:p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#9a7046]">Selected style preview</p>
              <h4 className="mt-1 font-serif text-xl text-[#302231]">{selected}</h4>
              <p className="mt-1 text-sm text-[#716675]">{active.description}</p>
              <div className="mt-3 flex items-center gap-2" aria-label="Theme colour palette">
                {[active.wall, active.floor, active.accent, active.woodColor].map((color, index) => (
                  <span key={color + index} title={color} className="h-6 w-6 rounded-full border border-black/10 shadow-sm" style={{ backgroundColor: color }} />
                ))}
                <span className="ml-1 text-xs text-[#716675]">Wall · floor · upholstery · timber</span>
              </div>
              <button type="button" className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-[#d8c7d8] px-3.5 py-2 text-xs font-medium text-[#54145f] transition hover:bg-[#f8f1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54145f]" onClick={() => setCompare((value) => !value)} aria-expanded={compare}>
                <GitCompareArrows size={15} /> {compare ? 'Hide comparison' : 'Compare reference photos'}
              </button>
            </div>
          </section>

          {compare && (
            <div className="mb-5 grid grid-cols-2 gap-3" aria-label="Current and selected style reference photos">
              {[{ label: `Before · ${currentTheme}`, theme: currentTheme }, { label: `After · ${selected}`, theme: selected }].map(({ label, theme }) => (
                <figure key={label} className="overflow-hidden rounded-2xl border border-[#eadfe9] bg-white">
                  <div className="relative aspect-[16/8]">
                    <Image src={residential[theme].image} alt={`${label} room preview`} fill sizes="(max-width: 640px) 48vw, 560px" className="object-cover" />
                  </div>
                  <figcaption className="p-2.5 text-xs font-medium text-[#4d374c] sm:p-3">{label}</figcaption>
                </figure>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-4">
            {Object.entries(residential).map(([name, p]) => (
              <article
                key={name}
                aria-label={`${name} theme`}
                className={`group overflow-hidden rounded-2xl border bg-white shadow-[0_2px_10px_rgba(54,31,49,.04)] transition hover:-translate-y-0.5 hover:shadow-md ${name === selection ? 'border-[#54145f] ring-2 ring-[#54145f]/20' : 'border-[#eadfe9] hover:border-[#c8a9c8]'}`}
              >
                <button
                  type="button"
                  aria-pressed={name === selection}
                  aria-label={`Preview ${name}`}
                  className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#54145f]"
                  onClick={() => { choose(name); setCompare(false); }}
                >
                  <span className="relative block aspect-[16/8] overflow-hidden bg-[#f4eee8]">
                    <Image src={p.image} alt={`${name} living room`} fill sizes="(max-width: 640px) 96vw, (max-width: 1280px) 48vw, 300px" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                    {name === selection && <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-[#54145f] text-white shadow"><Check size={15} /></span>}
                  </span>
                  <span className="block px-3 pt-3">
                    <strong className="block text-sm leading-snug text-[#302231]">{name}</strong>
                    <span className="mt-0.5 block min-h-9 text-xs leading-relaxed text-[#716675]">{p.description}</span>
                  </span>
                </button>
                <div className="flex items-center justify-between gap-1.5 px-3 pb-3 pt-2">
                  <div className="flex items-center gap-1.5" aria-label={`${name} colour palette`}>
                    {[p.wall, p.floor, p.accent, p.woodColor].map((color, index) => <span key={color + index} className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium text-[#54145f] transition hover:bg-[#f7f0f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54145f]" onClick={() => { choose(name); setCompare(false); }}>
                      <Eye size={14} /> Preview
                    </button>
                    <button type="button" className="rounded-full bg-[#54145f] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#3f1048] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8d5b91] focus-visible:ring-offset-1" onClick={() => applyTheme(name, false)}>
                      Apply
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eee5ed] bg-white p-4 text-sm sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[#5d3c60] underline underline-offset-4 hover:text-[#3f1048]" onClick={() => dialog.current?.close()}>
              Keep current design
            </button>
            <button type="button" className="inline-flex items-center gap-1.5 rounded-full border border-[#e7dbe6] px-3 py-2 text-[#5d3c60] transition hover:bg-[#f7f0f7]" onClick={() => applyTheme('Modern Contemporary', false)}>
              <RotateCcw size={14} /> Reset theme
            </button>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {[false, true].map((all) => (
              <button type="button" key={String(all)} onClick={() => applyTheme(selected, all)} className="rounded-full bg-[#54145f] px-4 py-2 text-white transition hover:bg-[#3f1048] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8d5b91] focus-visible:ring-offset-2">
                {all ? 'Apply to whole home' : 'Apply to room'}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
