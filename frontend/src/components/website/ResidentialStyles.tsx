'use client';
import { useRef, useState } from 'react';
import { Palette, X } from 'lucide-react';
import { residential } from '@/lib/floorplan/residential';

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
  return (
    <>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full bg-coffee-brown px-4 py-2 text-white"
        onClick={() => {
          choose(current);
          dialog.current?.showModal();
        }}
      >
        <Palette size={15} />
        Interior styles
      </button>
      <dialog
        data-lenis-prevent=""
        className="m-auto max-h-[90svh] w-[min(94vw,940px)] rounded-3xl bg-[#fcf9f7] text-dark-walnut backdrop:bg-black/45"
        ref={dialog}
        aria-label="Residential interior styles"
      >
        <div className="flex items-start justify-between gap-3 p-5">
          <div>
            <h3 className="text-xl font-semibold">Residential interior styles</h3>
            <p className="mt-2 text-sm">
              Choose finishes for {room} or the whole home. Furniture positions stay the same.
            </p>
          </div>
          <button type="button" aria-label="Close styles" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 px-4 pb-5 sm:grid-cols-3 lg:grid-cols-4">
          {Object.entries(residential).map(([name, p]) => (
            <button
              type="button"
              key={name}
              aria-pressed={name === selection}
              className="rounded-2xl border border-sand-beige bg-white p-2 text-left aria-pressed:ring-2 aria-pressed:ring-coffee-brown"
              onClick={() => choose(name)}
            >
              <svg viewBox="0 0 180 93" aria-hidden="true" className="mb-2 w-full rounded-xl">
                <rect width="180" height="93" fill={p.wall} />
                <path d="M0 68H180V93H0Z" fill={p.floor} />
                <path d="M0 0H62L24 68H0Z" fill="white" opacity=".34" />
                <rect x="60" y="10" width="46" height="28" fill="#fffaf1" stroke="#786350" />
                <circle cx="77" cy="24" r="9" fill={p.accent} />
                <rect x="87" y="15" width="10" height="18" fill={p.floor} />
                <ellipse cx="87" cy="78" rx="75" ry="9" fill="#fffaf1" opacity=".58" />
                <rect x="34" y="44" width="100" height="31" rx="7" fill={p.accent} />
                <rect x="39" y="60" width="90" height="10" rx="4" fill="white" opacity=".19" />
                <path d="M40 74v5m88-5v5M151 35v38m-6 0h12" stroke="#60452e" strokeWidth="2" />
                <path d="M142 24h18l4 13h-26Z" fill="#fffaf1" />
                <rect x="48" y="49" width="15" height="13" rx="3" fill={p.floor} />
                <rect x="105" y="49" width="15" height="13" rx="3" fill={p.wall} />
              </svg>
              <strong className="block text-sm">{name}</strong>
              <span className="text-xs text-stone-600">{p.description}</span>
            </button>
          ))}
        </div>
        <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t bg-white p-4 text-sm">
          <button type="button" className="mr-auto underline" onClick={() => dialog.current?.close()}>
            Keep current design
          </button>
          {[false, true].map((all) => (
            <button
              type="button"
              key={String(all)}
              disabled={!residential[selection]}
              className="rounded-full bg-coffee-brown px-4 py-2 text-white disabled:opacity-40"
              onClick={() => {
                apply(selection, all);
                dialog.current?.close();
              }}
            >
              {all ? 'Apply to whole home' : 'Apply to room'}
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
