'use client';
import { useState } from 'react';
import type { InferenceResult } from '@/lib/floorplan/model';
import type { Geometry, Room } from '@/lib/floorplan/types';
import { roomRoles, placementRoles as roles, preferred, type VastuRoomKey } from '@/lib/vastu';

export type Allocation = Record<number, string>;
const options = [
  'Main bedroom',
  'Bedroom',
  'Guest bedroom',
  'Children’s room',
  'Living room',
  'Dining room',
  'Kitchen',
  'Toilet',
  'Bathroom',
  'Prayer room',
  'Study',
  'Balcony',
  'Utility',
  'Lobby',
  'Stairs',
  'Storage',
  'Passage',
  'Porch / Parking',
  'Open gallery',
  'Other',
];
function infer(label: string) {
  if (/^(toilet|w\.?\s?c\.?)$/i.test(label.trim())) return 'Toilet';
  if (/porch|parking|garage|carport/i.test(label)) return 'Porch / Parking';
  if (/gallery|verand|sit[ -]?out/i.test(label)) return 'Open gallery';
  if (/entry|foyer/i.test(label)) return 'Lobby';
  if (/passage|corridor/i.test(label)) return 'Passage';
  if (/store|storage/i.test(label)) return 'Storage';
  return (
    [
      /master|main bed|primary bed/,
      /bed/,
      /living|lounge|drawing/,
      /kitchen/,
      /bath|toilet|\bw\.?\s?c\b/,
      /pooja|prayer/,
      /balcony/,
      /lobby/,
      /dining/,
      /study/,
      /utility/,
      /stair/,
    ]
      .map((re, k) =>
        re.test(label.toLowerCase())
          ? [
              'Main bedroom',
              'Bedroom',
              'Living room',
              'Kitchen',
              'Bathroom',
              'Prayer room',
              'Balcony',
              'Lobby',
              'Dining room',
              'Study',
              'Utility',
              'Stairs',
            ][k]
          : '',
      )
      .find(Boolean) || ''
  );
}
export function roomTypes(g: Geometry, assigned: Allocation) {
  return Object.fromEntries(g.rooms.map((r) => [r.id, assigned[r.id] ?? infer(r.label)])) as Allocation;
}
export function zone(g: Geometry, r: Room, north: string) {
  const points = g.rooms.flatMap((v) => v.polygon);
  const [x, y] = [0, 1].map((k) => {
    const a = points.map((p) => p[k]),
      min = Math.min(...a),
      max = Math.max(...a);
    return (r.centroid[k] - (min + max) / 2) / (max - min || 1);
  });
  if (Math.hypot(x, y) < 0.115) return 'Centre';
  const turn = ['Top', 'Right', 'Bottom', 'Left'].indexOf(north);
  return ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'][
    (Math.round((Math.atan2(x, -y) * 4) / Math.PI) - turn * 2 + 8) % 8
  ];
}
export function reviewZones(g: Geometry, assigned: Allocation, north: string) {
  const types = roomTypes(g, assigned);
  const zones: Partial<Record<VastuRoomKey, string>> = {};
  for (const r of g.rooms) {
    const key = roomRoles[types[r.id]],
      dir = zone(g, r, north);
    if (key && !zones[key]) zones[key] = dir === 'Centre' ? 'Not sure' : dir;
  }
  return zones;
}
export default function RoomAllocation({
  result,
  north,
  assigned,
  onNorth,
  onChange,
}: {
  result: InferenceResult;
  north: string;
  assigned: Allocation;
  onNorth: (value: string) => void;
  onChange: (next: Allocation, id: number) => void;
}) {
  const g = result.geometry,
    types = roomTypes(g, assigned);
  const [selected, select] = useState(g.rooms.find((r) => !types[r.id])?.id ?? g.rooms[0].id);
  const [heat, setHeat] = useState(false);
  const directions = ['Top', 'Right', 'Bottom', 'Left'];
  // Only propose reassigning flexible spaces. Keep wet areas, circulation and walls fixed.
  const flexible = [
    'Bedroom',
    'Guest bedroom',
    'Main bedroom',
    'Study',
    'Prayer room',
    'Living room',
    'Dining room',
  ];
  const candidates = g.rooms.filter((r) => flexible.includes(types[r.id]));
  const zones = new Map(candidates.map((r) => [r.id, zone(g, r, north)]));
  const matches = (id: number, use: string) =>
    Number(preferred[roles[use]]?.includes(zones.get(id)!) || false);
  const proposed = { ...types };
  const moved = new Set<number>();
  for (const a of candidates) {
    if (moved.has(a.id)) continue;
    const b = candidates.find((b) => {
      if (b === a || moved.has(b.id) || Math.min(a.area_px, b.area_px) < 0.7 * Math.max(a.area_px, b.area_px))
        return false;
      const first = matches(a.id, types[b.id]) - matches(b.id, types[b.id]);
      const second = matches(b.id, types[a.id]) - matches(a.id, types[a.id]);
      return first >= 0 && second >= 0 && first + second > 0;
    });
    if (b) {
      proposed[a.id] = types[b.id];
      proposed[b.id] = types[a.id];
      moved.add(a.id);
      moved.add(b.id);
    }
  }
  function rating(r: Room, uses = types) {
    const targets = preferred[roles[uses[r.id]]];
    const current = zone(g, r, north);
    if (!targets || current === 'Centre') return { color: '#94a3b8' };
    const aligned = targets.includes(current);
    return {
      color: aligned ? '#168160' : '#d97706',
    };
  }
  const active = g.rooms.find((r) => r.id === selected) || g.rooms[0];
  const n = g.rooms.filter((r) => types[r.id]).length;
  const u = Math.max(g.width, g.height) / 500;
  function assign(r: Room, type: string) {
    const next = { ...assigned, [r.id]: type };
    if (type === 'Main bedroom')
      for (const room of g.rooms) if (room.id !== r.id && types[room.id] === type) next[room.id] = 'Bedroom';
    select(r.id);
    onChange(next, r.id);
  }
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl">Assign rooms on your plan</h2>
          <p className="mt-1 text-sm text-stone-600">
            Select a numbered space and choose its use. Check the suggested labels and identify the main
            bedroom.
          </p>
        </div>
        <span className="rounded-full bg-[#f3eaf5] px-4 py-2 text-xs font-semibold text-[#57175f]">
          {n} of {g.rooms.length} labelled
        </span>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
        <div className="rounded-2xl border border-stone-200 bg-[#faf8f5] p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <strong>
              Room {active.id + 1} · {types[active.id] || 'Choose a use'}
            </strong>
            <span>
              North points {north.toLowerCase()}{' '}
              {['↑', '→', '↓', '←'][['Top', 'Right', 'Bottom', 'Left'].indexOf(north)]}
            </span>
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            <button
              type="button"
              className="rounded-lg border bg-white p-2"
              aria-label="Rotate north clockwise"
              onClick={() => onNorth(directions[(directions.indexOf(north) + 1) % 4])}
            >
              <span
                className="inline-block text-lg text-coffee-brown"
                style={{ transform: 'rotate(' + directions.indexOf(north) * 90 + 'deg)' }}
              >
                ↑
              </span>{' '}
              Rotate north
            </button>
            <label>
              <input type="checkbox" checked={heat} onChange={(e) => setHeat(e.target.checked)} /> Vastu
              heatmap
            </label>
          </div>
          {heat && (
            <p className="mb-2 text-xs">Green · matches tradition　 Amber · review　 Grey · Not assessed</p>
          )}
          <svg
            className="mx-auto max-h-[60vh] w-full bg-white"
            viewBox={'0 0 ' + g.width + ' ' + g.height}
            aria-label="Detected rooms on your drawing"
          >
            <image href={result.previewUrl} width={g.width} height={g.height} preserveAspectRatio="none" />
            {g.rooms.map((r) => {
              const chosen = r.id === active.id;
              return (
                <g
                  key={r.id}
                  role="button"
                  tabIndex={0}
                  aria-label={'Select room ' + (r.id + 1)}
                  aria-pressed={chosen}
                  className="cursor-pointer"
                  onClick={() => select(r.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      select(r.id);
                    }
                  }}
                >
                  <path
                    d={[r.polygon, ...r.holes].map((p) => 'M' + p.join('L') + 'Z').join('')}
                    fillRule="evenodd"
                    stroke={chosen ? '#601967' : '#90603c'}
                    strokeWidth={u * (chosen ? 2.5 : 0.7)}
                    fill={heat ? rating(r).color : chosen ? '#791780' : types[r.id] ? '#7da190' : '#d6a771'}
                    fillOpacity={heat ? 0.42 : chosen ? 0.28 : 0.16}
                  />
                  <circle
                    cx={r.centroid[0]}
                    cy={r.centroid[1]}
                    r={11 * u}
                    fill={chosen ? '#591360' : types[r.id] ? '#355d50' : '#85532d'}
                    stroke="white"
                    strokeWidth={1.4 * u}
                  />
                  <text
                    x={r.centroid[0]}
                    y={r.centroid[1]}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={11 * u}
                    fill="white"
                  >
                    {r.id + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="min-w-0">
          <div className="rounded-xl bg-[#f6eff7] p-4">
            <label className="text-sm font-semibold">
              Room {active.id + 1} · {zone(g, active, north)}
              <select
                className="mt-2 w-full rounded-lg border border-[#d4bcd8] bg-white p-3 text-sm"
                aria-label="Room use"
                value={types[active.id]}
                onChange={(e) => assign(active, e.target.value)}
              >
                <option value="">Unassigned</option>
                {options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="mt-3 text-xs font-semibold text-[#591360] disabled:opacity-40"
              disabled={n === g.rooms.length}
              onClick={() => {
                const k = g.rooms.indexOf(active);
                const r = [...g.rooms.slice(k + 1), ...g.rooms.slice(0, k + 1)].find((r) => !types[r.id]);
                if (r) select(r.id);
              }}
            >
              Next unassigned room →
            </button>
          </div>
          {heat && (
            <div className="mt-5 mb-3">
              <h3 className="font-semibold">Room placement</h3>
              <p className="mt-1 text-xs text-stone-600">
                Compare each room with traditional Vastu guidance. Select a row to edit it.
              </p>
            </div>
          )}
          <div className="mt-3 overflow-hidden rounded-xl border border-stone-200">
            {heat && (
              <div className="grid grid-cols-[1.35fr_1fr_1fr] gap-1 bg-stone-50 px-3 py-3 text-xs font-semibold text-stone-600">
                <span>Room</span>
                <span>Current</span>
                <span>Suggested</span>
              </div>
            )}
            <div className="max-h-[46vh] overflow-y-auto" data-lenis-prevent="">
              {g.rooms.map((r) => {
                const current = zone(g, r, north);
                const targets = preferred[roles[types[r.id]]];
                const scored = targets && current !== 'Centre';
                return (
                  <button
                    type="button"
                    key={r.id}
                    onClick={() => select(r.id)}
                    aria-pressed={r.id === active.id}
                    className={
                      'grid w-full items-center gap-1 border-b border-stone-100 px-3 py-3 text-left text-xs last:border-0 sm:text-sm ' +
                      (heat ? 'grid-cols-[1.35fr_1fr_1fr] ' : 'grid-cols-[1.35fr_1fr] ') +
                      (r.id === active.id ? 'bg-[#f6eff7]' : 'hover:bg-stone-50')
                    }
                  >
                    <span className="flex items-center gap-2">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#f1e6f2] text-[10px] font-semibold text-[#591360]">
                        {r.id + 1}
                      </span>
                      {types[r.id] || 'Assign use'}
                    </span>
                    <span className={heat ? '' : 'text-right'}>{current}</span>
                    {heat && (
                      <span
                        className={
                          'text-xs font-medium ' +
                          (!scored
                            ? 'text-stone-500'
                            : targets.includes(current)
                              ? 'text-emerald-800'
                              : 'text-amber-800')
                        }
                      >
                        {!types[r.id]
                          ? 'Pending'
                          : !scored
                            ? '—'
                            : targets.includes(current)
                              ? '✓ Aligned'
                              : targets.join(' or ')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          {heat && (
            <p className="my-3 text-xs text-stone-500">
              — Not assessed. Choose the main bedroom to check its placement.
            </p>
          )}
          {heat && moved.size > 0 && (
            <details className="mb-3 rounded-lg bg-white p-3">
              <summary className="cursor-pointer font-semibold">Compare suggested room uses</summary>
              <p className="my-2 text-xs">
                Concept only. Check privacy, access, furniture fit and dimensions. Your drawing stays
                unchanged.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[types, proposed].map((uses, i) => (
                  <div key={i}>
                    <strong>{i ? 'Suggested' : 'Existing'}</strong>
                    <svg viewBox={`0 0 ${g.width} ${g.height}`} className="w-full">
                      {g.rooms.map((r) => (
                        <g key={r.id}>
                          <path
                            d={[r.polygon, ...r.holes].map((p) => 'M' + p.join('L') + 'Z').join('')}
                            fillRule="evenodd"
                            fill={rating(r, uses).color}
                            fillOpacity={moved.has(r.id) ? 0.7 : 0.12}
                            stroke="#877b84"
                            strokeWidth={u}
                          />
                          {moved.has(r.id) && (
                            <text x={r.centroid[0]} y={r.centroid[1]} fontSize={24 * u} textAnchor="middle">
                              {r.id + 1}
                            </text>
                          )}
                        </g>
                      ))}
                    </svg>
                    {Array.from(moved).map((id) => (
                      <p key={id} className="text-xs">
                        {id + 1}. {uses[id]}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </details>
          )}
          <p className="mt-3 text-xs leading-relaxed text-stone-600">
            Directions follow the room centres and your north setting. Each room with a known direction and a
            matching rule category counts equally. Central spaces are not assessed.
          </p>
        </div>
      </div>
    </div>
  );
}
