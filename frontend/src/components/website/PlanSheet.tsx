'use client';
import { useRef, useState, useEffect, type ReactNode } from 'react';
import { Maximize2, Minimize2, Minus, Plus } from 'lucide-react';

export default function PlanSheet({
  url,
  paper,
  children,
  toolbar,
}: {
  url: string;
  paper: boolean;
  children?: ReactNode;
  toolbar?: ReactNode;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [wide, expand] = useState(false);
  const drag = useRef<number[] | undefined>(undefined);
  useEffect(() => {
    if (!wide) return;
    const dialog = modal.current!;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expand(false);
    };
    window.addEventListener('keydown', close);
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', close);
    };
  }, [wide]);
  function scale(next: number) {
    const el = viewport.current;
    if (!el) return;
    const x = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth;
    const y = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    setZoom(next);
    requestAnimationFrame(() =>
      el.scrollTo(
        next === 1 ? 0 : x * el.scrollWidth - el.clientWidth / 2,
        next === 1 ? 0 : y * el.scrollHeight - el.clientHeight / 2,
      ),
    );
  }
  const sheet = (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex flex-wrap items-center justify-between gap-1 px-1 py-2">
        {toolbar}
        <div className="ml-auto flex items-center gap-1 text-xs text-[#591660] [&>button]:min-h-10 [&>button]:min-w-10 [&>button]:rounded-lg [&>button]:border [&>button]:px-2 [&>button:hover]:bg-purple-50">
          <button type="button" aria-label="Zoom out" disabled={zoom === 1} onClick={() => scale(zoom - 0.5)}>
            <Minus className="mx-auto" size={16} />
          </button>
          <button type="button" onClick={() => scale(1)}>
            Fit · {Math.round(zoom * 100)}%
          </button>
          <button type="button" aria-label="Zoom in" disabled={zoom >= 6} onClick={() => scale(zoom + 0.5)}>
            <Plus className="mx-auto" size={16} />
          </button>
          <button
            type="button"
            aria-label={wide ? 'Close large drawing' : 'Enlarge drawing'}
            onClick={() => expand(!wide)}
          >
            {wide ? <Minimize2 className="mx-auto" size={16} /> : <Maximize2 className="mx-auto" size={16} />}
          </button>
        </div>
      </div>
      <div
        ref={viewport}
        tabIndex={0}
        aria-label="Scrollable floor plan"
        className={
          'min-h-0 flex-1 overflow-auto rounded-xl border bg-[#f5f1eb] ' + (zoom > 1 ? 'cursor-grab' : '')
        }
        style={{ containerType: 'size' }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (zoom > 1 && e.pointerType === 'mouse' && e.button === 0)
            drag.current = [e.clientX, e.clientY, e.currentTarget.scrollLeft, e.currentTarget.scrollTop];
        }}
        onPointerMove={(e) => {
          if (!drag.current || !e.buttons) return;
          const [x, y, l, t] = drag.current;
          if (Math.hypot(x - e.clientX, y - e.clientY) > 4) {
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.scrollTo(l + x - e.clientX, t + y - e.clientY);
          }
        }}
        onPointerCancel={() => (drag.current = undefined)}
        onPointerUp={() => (drag.current = undefined)}
      >
        <div
          className="flex items-center justify-center"
          style={{ width: zoom * 100 + '%', height: zoom * 100 + '%' }}
        >
          <div
            className="relative isolate"
            style={{ background: paper ? 'radial-gradient(ellipse at 55% 42%,#fffaf0,#faebd2)' : 'white' }}
          >
            <img
              draggable={false}
              src={url}
              onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
              alt="Uploaded floor plan"
              className="block select-none"
              style={{
                width: 'min(' + zoom * 100 + 'cqw, ' + zoom * 100 * ratio + 'cqh)',
                height: 'auto',
                maxWidth: 'none',
                filter: paper ? 'saturate(.82) contrast(1.06)' : 'none',
                mixBlendMode: paper ? 'multiply' : 'normal',
              }}
            />
            {children}
          </div>
        </div>
      </div>
      <div className="flex justify-between gap-2 px-2 py-2 text-[10px] text-stone-600">
        <span>LHASA INTERIORS · 2D</span>
        <span>
          {zoom > 1 ? 'Drag to pan' : paper ? 'Paper finish · Original proportions' : 'Source drawing'}
        </span>
      </div>
    </div>
  );
  return wide ? (
    <dialog
      ref={modal}
      aria-label="Large floor plan"
      onCancel={() => expand(false)}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none bg-white p-3"
    >
      {sheet}
    </dialog>
  ) : (
    sheet
  );
}
