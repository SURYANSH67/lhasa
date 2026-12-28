'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { ArrowLeft, Check, Eye, Palette, X } from 'lucide-react';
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
  const [preview, setPreview] = useState(false);
  const [wholeHome, setWholeHome] = useState(false);
  const selected = resolveResidentialTheme(selection);
  const active = residential[selected];
  const currentTheme = resolveResidentialTheme(current);
  const comparing = selected !== currentTheme;

  const applyTheme = (theme: string, all: boolean) => {
    apply(theme, all);
    dialog.current?.close();
  };

  const details = (
    <div className={comparing ? 'mt-5' : 'w-full max-w-[352px] sm:w-auto sm:flex-1 sm:self-center'}>
      <p className="text-sm text-[#716675]">{active.description}</p>
      <div className="mt-3 flex flex-wrap gap-3 text-xs">
        {Object.entries({ Wall: active.wall, Floor: active.floor, Upholstery: active.accent, Timber: active.woodColor }).map(([label, color]) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
      </div>
      <button type="button" className="mt-4 text-xs text-[#54145f] underline underline-offset-4"
        onClick={() => { choose('Modern Contemporary'); setWholeHome(false); setPreview(false); }}>
        Select default style
      </button>
    </div>
  );

  return (
    <>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full bg-[#54145f] px-4 py-2 text-white transition hover:bg-[#3f1048] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8d5b91] focus-visible:ring-offset-2"
        onClick={() => {
          choose(currentTheme);
          setPreview(false);
          setWholeHome(false);
          dialog.current?.showModal();
        }}
      >
        <Palette size={15} />
        Interior styles
      </button>
      <dialog
        data-lenis-prevent=""
        className="m-auto max-h-[90dvh] w-[94vw] overflow-hidden rounded-2xl bg-white text-dark-walnut shadow-2xl backdrop:bg-[#231529]/45 open:flex open:flex-col"
        style={{ maxWidth: preview ? (comparing ? 768 : 692) : 960 }}
        ref={dialog}
        aria-label="Choose a style"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <h3 className="text-lg font-semibold sm:text-xl">{preview ? 'Style preview' : 'Choose a style'}</h3>
          <button type="button" aria-label="Close styles" onClick={() => dialog.current?.close()}
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-[#f7f0f7]">
            <X size={19} />
          </button>
        </header>

        <div hidden={preview} className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6 sm:pb-6">
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
            {Object.entries(residential).map(([name, style]) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === selected}
                className="group flex flex-col gap-2 rounded-xl text-left text-xs font-medium text-[#473c49] aria-pressed:text-[#54145f] sm:text-sm"
                onClick={() => choose(name)}
              >
                <span className="relative block aspect-[16/9] w-full overflow-hidden rounded-xl bg-[#f4eee8]">
                  <Image src={style.image} alt="" fill unoptimized className="object-cover" />
                  <span className="absolute inset-0 rounded-xl border-2 border-transparent group-hover:border-[#c8a9c8] group-aria-pressed:border-[#54145f]" />
                  {name === selected && (
                    <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-[#54145f] text-white">
                      <Check size={15} />
                    </span>
                  )}
                </span>
                {name}
              </button>
            ))}
          </div>
        </div>

        {preview && (
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-5 sm:px-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:gap-4">
              {(comparing ? [currentTheme, selected] : [selected]).map(theme => (
                <figure key={theme} className="w-full min-w-0 max-w-[352px]">
                  <img src={residential[theme].image} alt={theme + ' living room'}
                    className="block h-auto max-w-full rounded-xl" />
                  <figcaption className="mt-2 text-sm font-medium">
                    {theme === currentTheme ? 'Current' : 'Selected'} · {theme}
                  </figcaption>
                </figure>
              ))}
              {!comparing && details}
            </div>
            {comparing && details}
          </div>
        )}

        <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#eee5ed] px-4 py-3 text-sm sm:px-6">
          <button type="button" className="inline-flex min-h-10 max-w-full items-center gap-2 text-[#54145f] hover:underline"
            onClick={() => setPreview(!preview)}>
            {preview ? <><ArrowLeft size={16} /> All styles</> : <><Eye size={16} /> Preview {selected}</>}
          </button>
          <div className="flex w-full min-w-0 items-center gap-2 sm:ml-auto sm:w-auto">
            <select aria-label="Apply style to" value={wholeHome ? 'home' : 'room'}
              onChange={event => setWholeHome(event.target.value === 'home')}
              className="h-11 min-w-0 flex-1 truncate rounded-full border border-[#e7dbe6] bg-white px-3 sm:max-w-48">
              <option value="room">{room || 'This room'}</option>
              <option value="home">Whole home</option>
            </select>
            <button type="button" onClick={() => applyTheme(selected, wholeHome)}
              className="h-11 shrink-0 rounded-full bg-[#54145f] px-5 font-medium text-white hover:bg-[#3f1048]">
              Apply style
            </button>
          </div>
        </footer>
      </dialog>
    </>
  );
}
