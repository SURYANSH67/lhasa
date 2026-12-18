'use client';

import PlanSheet from './PlanSheet';
import { useState } from 'react';
import type { InferenceResult } from '@/lib/floorplan/model';

function points(value: [number, number][]) {
  return value.map(([x, y]) => `${x},${y}`).join(' ');
}

export default function FloorPlanDetectionReview({ result }: { result: InferenceResult }) {
  const { geometry } = result;
  const [layer, setLayer] = useState('2D plan');
  const [selected, select] = useState<number | null>(null);
  const active = geometry.rooms.find((room) => room.id === selected);
  return (
    <section
      className="mt-4 rounded-2xl border border-[#d8c7e1] bg-white p-3 sm:p-4"
      aria-labelledby="floorplan-draft-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[.16em] text-[#744323]">Drawing review</p>
          <h3 id="floorplan-draft-title" className="mt-1 text-sm font-semibold text-dark-walnut">
            Review your floor plan
          </h3>
        </div>
        <span className="rounded-full bg-[#f4eee6] px-2.5 py-1 text-[9px] text-[#684c34]">
          {(result.processingMs / 1000).toFixed(1)}s · {result.project ? 'Private server' : 'Browser only'}
        </span>
      </div>

      <p className="mt-2 text-xs text-stone-600" aria-live="polite">
        {layer === 'Rooms'
          ? active
            ? `Space ${active.id + 1} · ${active.label === 'room' ? 'Assign its use in Rooms' : active.label}`
            : 'Select an outline to identify a space. Assign its use in Rooms.'
          : layer === 'Openings'
            ? 'Orange indicates possible doors and teal indicates possible windows. Check gaps against the original.'
            : layer === 'Walls'
              ? 'Purple lines show estimated wall positions. Check for missing partitions.'
              : layer === '2D plan'
                ? 'The paper view preserves your drawing. Check the detected layers separately before designing.'
                : 'Original uploaded drawing'}
      </p>
      <div className="h-[clamp(480px,78svh,920px)]">
        <PlanSheet
          url={result.previewUrl}
          paper={layer === '2D plan'}
          toolbar={
            <div className="flex flex-wrap gap-1" role="group" aria-label="Drawing layers">
              {['2D plan', 'Original', 'Rooms', 'Walls', 'Openings'].map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={layer === name}
                  onClick={() => setLayer(name)}
                  className={`min-h-11 rounded-full px-3 text-xs font-medium ${layer === name ? 'bg-[#591660] text-white' : 'bg-[#faf6fa] text-[#591660]'}`}
                >
                  {name}
                </button>
              ))}
            </div>
          }
        >
          {' '}
          {layer !== '2D plan' && layer !== 'Original' && (
            <svg
              viewBox={`0 0 ${geometry.width} ${geometry.height}`}
              className="absolute inset-0 h-full w-full"
              role="group"
              aria-label={`${layer} · Experimental model detected ${geometry.rooms.length} room regions, ${geometry.walls.length} walls, ${geometry.openings.filter((opening) => opening.kind === 'door').length} doors and ${geometry.openings.filter((opening) => opening.kind === 'window').length} windows`}
            >
              {layer === 'Rooms' &&
                geometry.rooms.map((room) => (
                  <g
                    key={`room-${room.id}`}
                    role="button"
                    tabIndex={0}
                    className="cursor-pointer"
                    aria-label={`Space ${room.id + 1} · ${room.label}`}
                    aria-pressed={selected === room.id}
                    onClick={() => select(room.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        select(room.id);
                      }
                    }}
                  >
                    <polygon
                      points={points(room.polygon)}
                      fill="#ba82c4"
                      fillOpacity={selected === room.id ? 0.24 : 0.06}
                      stroke="#74357d"
                      strokeWidth={selected === room.id ? 2.5 : 1.2}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ))}
              {layer === 'Walls' &&
                geometry.walls.map((wall) => (
                  <line
                    key={`wall-${wall.id}`}
                    x1={wall.p1[0]}
                    y1={wall.p1[1]}
                    x2={wall.p2[0]}
                    y2={wall.p2[1]}
                    stroke="#74357d"
                    strokeOpacity=".8"
                    strokeWidth={2.5}
                    strokeLinecap="square"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              {layer === 'Openings' &&
                geometry.openings.map((opening) => (
                  <polygon
                    key={`${opening.kind}-${opening.id}`}
                    points={points(opening.polygon)}
                    fill={opening.kind === 'door' ? '#e58d6c' : '#6fb8c1'}
                    fillOpacity=".82"
                    stroke="#fff"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
            </svg>
          )}
        </PlanSheet>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { value: geometry.rooms.length, label: 'Room regions' },
          { value: geometry.walls.length, label: 'Wall segments' },
          { value: geometry.openings.filter((item) => item.kind === 'door').length, label: 'Door drafts' },
          {
            value: geometry.openings.filter((item) => item.kind === 'window').length,
            label: 'Window drafts',
          },
        ].map(({ value, label }) => (
          <div key={label} className="rounded-lg bg-[#faf7f2] px-2.5 py-2">
            <strong className="block text-sm text-dark-walnut">{value}</strong>
            <span className="text-[9px] text-deep-espresso/55">{label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-xl bg-[#fffaf0] p-3 text-xs leading-relaxed">
        {result.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
        <p>
          Mean pixel confidence {Math.round(result.meanConfidence * 100)}% · This does not measure plan
          accuracy.
        </p>
        {!!geometry.dimensions?.length && (
          <p>Possible measurements · {geometry.dimensions.map((v) => v.text).join(' · ')}</p>
        )}
        {!geometry.rooms.length && <p>No room boundaries found. Continue with manual planning.</p>}
      </div>
    </section>
  );
}
