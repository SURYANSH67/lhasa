import { ReferencePlan } from './ReferencePlan';
import { concept } from '@/lib/floorplan/studio';
import { useRef } from 'react';
import { floors, floorFor, repeatMetres } from '@/lib/floorplan/floors';
import { library, finish, type Item, type Design } from '@/lib/floorplan/interiors';
import type { Room } from '@/lib/floorplan/types';

const catalogue = Object.values(library).flat();
export function preview(name: string) {
  if (name === 'Balcony sofa') name = 'Sofa';
  const model = concept(catalogue.find((p) => p[0] === name)?.[4] ?? '');
  if (model) return '/studio/' + model.photo;
  return '/pieces/view' + catalogue.findIndex((p) => p[0] === name) + '.webp';
}

export function PlanPiece({ i, s }: { i: Item; s: number }) {
  if (['studio-cream', 'studio-channel', 'studio-glow'].includes(i.asset))
    return <ReferencePlan i={i} s={s} />;
  if (i.name === 'Balcony sofa') return (
    <g transform={`scale(${i.w*s/100} ${i.d*s/50}) translate(0 25)`} pointerEvents="none">
      <path d="M-50 0 A50 50 0 0 1 50 0 H22 A22 22 0 0 0 -22 0Z" fill={i.color} stroke="#4f493e"/>
      <path d="M-44 0 A44 44 0 0 1 44 0" fill="none" stroke="#ffffff" opacity=".6"/>
      {[45,90,135].map(a=><path key={a} transform={`rotate(${a})`} d="M-44 0 H-22" stroke="#544e44"/>)}
    </g>
  );
  const index = catalogue.findIndex((p) => p[0] === i.name);
  if (index < 0) return null;
  const [, w, d] = catalogue[index];
  const size = Math.max(w, d);
  return (
    <svg
      pointerEvents="none"
      x={(-i.w * s) / 2}
      y={(-i.d * s) / 2}
      width={i.w * s}
      height={i.d * s}
      viewBox={[(size - w) / 2, (size - d) / 2, w, d].join(' ')}
      preserveAspectRatio="none"
      overflow="hidden"
    >
      {i.asset === 'rug' ? <image href="/pieces/woven.svg" x={(size-w)/2} width={w} height={d} />
        : i.asset === 'plant' ? <g transform={`translate(${size/2} ${size/2}) scale(${size})`}>
          <circle r=".28" fill="#8d7864"/>
          {Array.from({length:13},(_,k) => <ellipse key={k} rx=".085" ry={.23-k*.008} cy={-.23+k*.01}
            transform={`rotate(${k*137})`} fill={['#38533a','#647c49','#899c5c'][k%3]}/>)}
        </g> : <image href={'/pieces/top' + index + '.webp'} width={size} height={size} />}
      {i.asset !== 'plant' && i.color !== '#946949' && (
        <rect width={size} height={size} fill={i.color} opacity=".22" style={{ mixBlendMode: 'color' }} />
      )}
    </svg>
  );
}
export function FloorPatterns({ rooms, design, prefix }: { rooms: Room[]; design: Design; prefix: string }) {
  const side = repeatMetres * design.scale;
  if (!side) return null;
  return (
    <defs>
      {rooms.map((r) => {
        const f = finish(r, design),
          mat = floorFor(f.surface);
        return (
          mat && (
            <pattern key={r.id} id={prefix + r.id} patternUnits="userSpaceOnUse" width={side} height={side}>
              <image href={mat.texture} width={side} height={side} />
              <rect width={side} height={side} fill={f.floor} style={{ mixBlendMode: 'multiply' }} />
            </pattern>
          )
        );
      })}
    </defs>
  );
}
export function floorFill(r: Room, d: Design, prefix: string) {
  const f = finish(r, d);
  return d.scale && floorFor(f.surface) ? 'url(#' + prefix + r.id + ')' : f.floor;
}

export function FloorPicker({
  room,
  value,
  choose,
}: {
  room: string;
  value: string;
  choose: (v: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    mat = floorFor(value);
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="w-full overflow-hidden rounded-xl border border-[#dccfc0] bg-white text-left"
        onClick={() => dialog.current?.showModal()}
      >
        {mat && <img src={mat.photo} alt="" className="h-20 w-full object-cover" />}
        <span className="block px-3 py-2 text-xs font-semibold text-[#571452]">
          Browse 9 floor finishes →
        </span>
      </button>
      <select
        aria-label="Floor finish"
        className="w-full rounded-lg border border-[#dccfc0] bg-white p-2 text-sm"
        value={value}
        onChange={(e) => choose(e.target.value)}
      >
        <optgroup label="Residential flooring">
          {floors.map((m) => (
            <option key={m.name}>{m.name}</option>
          ))}
        </optgroup>
        <optgroup label="Classic finishes">
          {['Oak', 'Walnut', 'Marble', 'Tiles', 'Concrete'].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </optgroup>
      </select>
      <dialog
        ref={dialog}
        aria-label="Residential flooring"
        className="m-auto max-h-[88dvh] w-[94vw] max-w-[980px] overflow-y-auto rounded-2xl bg-[#fbf8f5] text-[#392537] shadow-xl backdrop:bg-black/45"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-white p-5">
          <div>
            <h3 className="text-lg font-semibold">Flooring for {room}</h3>
            <p className="text-xs">
              Select a material to apply its sample texture in 2D and 3D. Photos are references.
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg border px-3 py-2"
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {floors.map((m) => (
            <button
              type="button"
              key={m.name}
              aria-pressed={m === mat}
              onClick={() => {
                choose(m.name);
                dialog.current?.close();
              }}
              className="flex flex-col overflow-hidden rounded-xl border bg-white text-left hover:border-purple-800 aria-pressed:ring-2 aria-pressed:ring-purple-900"
            >
              <img src={m.photo} alt="" loading="lazy" className="aspect-[2/1] w-full object-cover" />
              <span className="flex items-center gap-2 p-3 font-semibold">
                <img className="h-10 w-10 rounded-lg" src={m.texture} alt="" />
                {m.name}
              </span>
              <span className="px-3 pb-2 text-xs font-semibold text-[#784526]">{m.fit}</span>
              <span className="px-3 pb-3 text-xs leading-5">
                {m.note} {m.care}
              </span>
            </button>
          ))}
        </div>
      </dialog>
    </div>
  );
}
