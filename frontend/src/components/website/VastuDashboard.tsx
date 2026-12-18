'use client';
import { useState } from 'react';
import { Compass, Minus, Plus } from 'lucide-react';
import {
  advice,
  preferred,
  placementRoles as roomRoles,
  type ZoneInput,
  type createVastuFindings,
} from '@/lib/vastu';
import type { Geometry, Pt } from '@/lib/floorplan/types';
import { inside } from '@/lib/floorplan/interiors';

const bearings = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
];
const sides = ['Top', 'Right', 'Bottom', 'Left'];
const button =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-sand-beige bg-white px-3 text-xs hover:bg-warm-ivory';
export default function VastuDashboard({
  geometry: g,
  consultation,
  preview,
  north,
  facing,
  layout,
  analysis,
  rotate,
  entrance,
}: {
  geometry: Geometry | null;
  consultation?: React.ReactNode;
  preview: string;
  north: string;
  facing: string;
  layout: ZoneInput[];
  analysis: ReturnType<typeof createVastuFindings>;
  rotate: (n: string) => void;
  entrance: Pt | null;
}) {
  const [selected, pick] = useState<number>(),
    [heat, toggle] = useState(true),
    [ring, compass] = useState(true),
    [zoom, scale] = useState(1);
  const turn = sides.indexOf(north);
  const points = g?.rooms.flatMap((r) => r.polygon) || [];
  const [x, y] = [0, 1].map((k) => {
    const a = points.map((p) => p[k]);
    return a.length ? (Math.max(...a) + Math.min(...a)) / 2 : 0;
  });
  const centre = g?.rooms.find((r) => inside([x, y], r.polygon) && !r.holes.some((h) => inside([x, y], h)));
  const width = g?.width || 1,
    height = g?.height || 1,
    u = Math.max(width, height) / 500;
  const radius = Math.max(...points.map((p) => Math.hypot(p[0] - x, p[1] - y)), 1);
  const rows = layout.map((r, i) => {
    const key = roomRoles[r.use],
      targets = preferred[key];
    const status =
      !targets || ['Not sure', 'Centre'].includes(r.direction)
        ? 'Not assessed'
        : targets.includes(r.direction)
          ? 'Aligned'
          : 'Review';
    return {
      ...r,
      key,
      targets,
      status,
      color: status === 'Aligned' ? '#077660' : status === 'Review' ? '#b45309' : '#64748b',
      shape: g?.rooms[i],
    };
  });
  const active =
    rows.find((r) => r.id === selected) ||
    rows.find((r) => r.status === 'Review') ||
    rows.find((r) => r.targets) ||
    rows[0];
  const focus = active?.shape?.centroid || [x, y];
  const vw = width / zoom,
    vh = height / zoom;
  const left = Math.min(width - vw, Math.max(0, focus[0] - vw / 2)),
    top = Math.min(height - vh, Math.max(0, focus[1] - vh / 2));
  const known = facing && facing !== 'Not sure';
  const reviewCount = analysis.assessed - analysis.matches;
  const missing = rows.length - analysis.assessed;
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-coffee-brown">
            Traditional Vastu · Preliminary
          </p>
          <h2>Your Vastu report</h2>
        </div>
        <p className="max-w-lg text-xs text-stone-600">
          This score describes selected traditional preferences. It does not predict outcomes or certify a
          design.
        </p>
      </div>
      <section className="mb-5 grid items-center gap-5 rounded-2xl bg-[#52134f] p-5 text-white lg:grid-cols-[auto_1fr_auto]">
        <div>
          <p className="text-xs uppercase tracking-widest">Room alignment</p>
          <p className="mt-1 text-4xl font-semibold">
            {analysis.score === null ? 'Not assessed' : analysis.score + '%'}
          </p>
        </div>
        <div className="text-sm leading-relaxed">
          <p>{analysis.scoreBasis}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-semibold">
            <span>{analysis.matches} aligned</span>
            <span>{reviewCount} to review</span>
            <span>{missing} not assessed</span>
          </div>
        </div>
        <div className="rounded-full bg-white p-1 text-center text-[#52134f] [&>button]:bg-white [&>button]:text-[#52134f]">
          {consultation}
        </div>
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0 rounded-2xl border border-sand-beige bg-[#faf7f5] p-3 lg:sticky lg:top-24">
          {g && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button type="button" className={button} onClick={() => rotate(sides[(turn + 1) % 4])}>
                <Compass size={16} />
                Rotate north · {north}
              </button>
              <button
                type="button"
                className={button}
                aria-label="Zoom out"
                disabled={zoom === 1}
                onClick={() => scale(zoom - 0.5)}
              >
                <Minus size={15} />
              </button>
              <button type="button" className={button} onClick={() => scale(1)}>
                Fit · {zoom * 100}%
              </button>
              <button
                type="button"
                className={button}
                aria-label="Zoom in"
                disabled={zoom === 3}
                onClick={() => scale(zoom + 0.5)}
              >
                <Plus size={15} />
              </button>
              <label className="text-xs">
                <input type="checkbox" checked={heat} onChange={() => toggle(!heat)} /> Heatmap
              </label>
              <label className="text-xs">
                <input type="checkbox" checked={ring} onChange={() => compass(!ring)} /> Compass
              </label>
            </div>
          )}
          {g ? (
            <svg
              aria-label="Vastu room map"
              className="w-full max-h-[58vh] rounded-xl bg-white"
              viewBox={[left, top, vw, vh].join(' ')}
            >
              <image href={preview} width={width} height={height} preserveAspectRatio="none" />
              {rows.map(
                (r) =>
                  r.shape && (
                    <g key={r.id} onClick={() => pick(r.id)} className="cursor-pointer">
                      <path
                        d={[r.shape.polygon, ...r.shape.holes].map((p) => 'M' + p.join('L') + 'Z').join('')}
                        fillRule="evenodd"
                        fill={r.color}
                        fillOpacity={heat ? 0.28 : 0}
                        stroke={active.id === r.id ? '#591360' : r.color}
                        strokeWidth={u * (active.id === r.id ? 2.5 : 0.6)}
                      />
                      <circle cx={r.shape.centroid[0]} cy={r.shape.centroid[1]} r={10 * u} fill={r.color} />
                      <text
                        x={r.shape.centroid[0]}
                        y={r.shape.centroid[1]}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="white"
                        fontSize={10 * u}
                      >
                        {r.id + 1}
                      </text>
                    </g>
                  ),
              )}
              {ring && (
                <g pointerEvents="none">
                  {bearings.map((label, i) => {
                    const a = ((i + turn * 4) * Math.PI) / 8,
                      dx = Math.sin(a),
                      dy = -Math.cos(a);
                    const reach = Math.min(x, width - x, y, height - y) * 0.89;
                    return (
                      <g key={label}>
                        <line
                          x1={x}
                          y1={y}
                          x2={x + radius * dx}
                          y2={y + radius * dy}
                          stroke="#591360"
                          strokeOpacity={i % 4 ? 0.25 : 0.6}
                          strokeWidth={u * 0.65}
                          strokeDasharray={i % 4 ? '4 5' : undefined}
                        />
                        <text
                          x={x + reach * dx}
                          y={y + reach * dy}
                          textAnchor="middle"
                          dominantBaseline="central"
                          stroke="white"
                          strokeWidth={3 * u}
                          paintOrder="stroke"
                          fontWeight="bold"
                          fontSize={u * (i % 4 ? 9 : 13)}
                          fill={i === 0 ? '#b42318' : '#54145f'}
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx={x} cy={y} r={6 * u} fill="#b89644" stroke="white" strokeWidth={u} />
                </g>
              )}
              {entrance && (
                <circle
                  cx={entrance[0] * width}
                  cy={entrance[1] * height}
                  r={7 * u}
                  stroke="white"
                  strokeWidth={2 * u}
                  fill="#2563eb"
                  pointerEvents="none"
                />
              )}
            </svg>
          ) : (
            preview && (
              <img src={preview} alt="Uploaded plan" className="max-h-[56vh] w-full object-contain" />
            )
          )}
          {g && (
            <div className="mt-3 space-y-1 text-xs leading-5 text-stone-600">
              <p>
                Green · aligned　 Amber · review　 Grey · Not assessed{entrance ? '　 Blue · entrance' : ''}
              </p>
              <p>
                Gold · estimated centre (Brahmasthan)
                {centre ? ' in room ' + (centre.id + 1) : ''}. Verify against the full building outline.
              </p>
              <p>The compass shows 16 directions. The review uses eight zones.</p>
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border border-sand-beige p-4 text-sm">
            <strong>Main entrance · {facing || 'Unconfirmed'}</strong>
            <p className="mt-1 text-xs">
              {!known
                ? 'Verify the outward-facing direction before interpreting the entrance.'
                : ['North', 'East'].includes(facing)
                  ? 'Matches the north or east preference used for this entrance check.'
                  : 'Outside this entrance preference. Review the approach with a practitioner before considering changes.'}{' '}
              Checked separately from room alignment.
            </p>
          </div>
          {active && (
            <section aria-live="polite" className="rounded-xl bg-[#faf4f9] p-4 text-sm leading-relaxed">
              <p
                className="mb-2 text-xs font-semibold uppercase tracking-widest"
                style={{ color: active.color }}
              >
                {active.status}
              </p>
              <strong>
                {g && active.id + 1 + '. '}
                {active.use || 'Choose a room type'} · {active.direction}
              </strong>
              {active.status === 'Not assessed' ? (
                <p className="mt-1">
                  {active.direction === 'Centre'
                    ? 'This room sits in the centre, outside the eight directional zones.'
                    : !active.use
                      ? 'Go back and choose a room type to check this space.'
                      : !active.targets
                        ? 'There is no directional rule for this room type.'
                        : 'Confirm this room’s direction to include it.'}
                </p>
              ) : (
                <>
                  <p>Preferred {active.targets.join(' or ')}</p>
                  <p className="mt-2">{advice[active.key].join(' ')}</p>
                </>
              )}
            </section>
          )}
          <h3 className="font-semibold">Room by room</h3>
          <p className="text-xs text-stone-600">
            Select a room for its preferred direction and practical tips.
          </p>
          <div
            className="max-h-[38vh] overflow-y-auto rounded-xl border border-sand-beige"
            data-lenis-prevent=""
          >
            {rows.map((r) => (
              <button
                type="button"
                key={r.id}
                aria-pressed={active.id === r.id}
                onClick={() => pick(r.id)}
                className="flex w-full items-center justify-between gap-2 border-b p-3 text-left text-sm hover:bg-stone-50 aria-pressed:bg-purple-50"
              >
                <span>
                  {g ? r.id + 1 + '. ' : ''}
                  {r.use || 'Unassigned'}
                  <small className="block">{r.direction}</small>
                </span>
                <span className="text-xs font-semibold" style={{ color: r.color }}>
                  {r.status}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
