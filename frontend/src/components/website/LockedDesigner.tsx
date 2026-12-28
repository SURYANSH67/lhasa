'use client';
import { furnish } from '@/lib/floorplan/furnish';
import { FloorPicker, FloorPatterns, floorFill, PlanPiece, preview } from './MaterialLibrary';
import { floorFor } from '@/lib/floorplan/floors';
import { studioPosition } from '@/lib/floorplan/interiors';
import { concept, bedConcept } from '@/lib/floorplan/studio';
import PlanSheet from './PlanSheet';

import ResidentialStyles from './ResidentialStyles';
import { applyStyle, stylePiece, suggestedDesign } from '@/lib/floorplan/designOptions';
import { appendSavedVersion, commitHistory, redoHistory, undoHistory } from '@/lib/floorplan/history';
import { residential, resolveResidentialTheme } from '@/lib/floorplan/residential';
import { useMemo, useEffect, useRef, useState } from 'react';
import ui from './Designer.module.css';
import { Undo2, Redo2, Sofa, Palette, Lightbulb, Frame, LayoutGrid, Box, Search, ChevronDown, Plus, Minus, PanelRightClose, PanelRightOpen, Navigation, RotateCcw, House, Pencil, Hand } from 'lucide-react';
import type { InferenceResult } from '@/lib/floorplan/model';
import { previewScale, metres, printedSize } from '@/lib/floorplan/scale';
import { detectFurniture } from '@/lib/floorplan/detect';
import {
  library,
  finish,
  initial,
  fits,
  collision,
  nearWall,
  inside,
  type Item,
  type Design,
  type Finish,
} from '@/lib/floorplan/interiors';
import type { Pt } from '@/lib/floorplan/types';
import dynamic from 'next/dynamic';
const Scene = dynamic(() => import('./LockedScene'), { ssr: false });
type Preset = (typeof library)[string][number];
type Project = Design & { versions?: Design[] };
const button =
  'max-lg:min-h-11 max-lg:min-w-11 inline-flex items-center justify-center gap-1 rounded-lg border border-[#dfd4c7] bg-white px-3 py-2 hover:bg-[#f4ece0] disabled:opacity-40';
const field =
  'max-lg:min-h-11 max-lg:text-base min-w-0 w-full rounded-lg border border-[#dfd4c7] bg-white px-2 py-2';
const dark = 'max-lg:min-h-11 rounded-lg bg-[#491640] text-white px-3 py-2 disabled:opacity-40';
const label = 'font-semibold uppercase tracking-[.15em] text-[10px] text-[#8b593a]';
export default function LockedDesigner({
  result,
  north,
  onNorth,
}: {
  result: InferenceResult;
  north: string;
  onNorth: (n: string) => void;
}) {
  const { geometry: g } = result;
  const key = 'lhasa-design-' + result.key;
  const [d, set] = useState<Project>(() => {
    const stored = JSON.parse(localStorage.getItem(key) || 'null') || initial;
    return stored.scale > 0 ? stored : { ...stored, ...previewScale(g) };
  });
  const [mode, display] = useState<'Original plan' | 'Vastu suggested' | 'My design'>('My design');
  const [evidence, setEvidence] = useState<Record<string, Item['evidence']>>({});
  const [scanning, working] = useState(false);
  const [baseline, record] = useState<Design>();
  const [baselineError, failed] = useState(false);
  const readOnly = mode !== 'My design';
  const [adjust, adjusting] = useState(false);
  const [unit, units] = useState('m');
  const [past, history] = useState<Project[]>([]),
    [future, ahead] = useState<Project[]>([]);
  const [roomId, select] = useState(g.rooms[0].id),
    [id, pick] = useState('');
  const [three, view] = useState(false),
    [snap, grid] = useState(true),
    [pan, hand] = useState(false);
  const [points, mark] = useState<Pt[]>([]),
    [length, measure] = useState(''),
    [zoom, magnify] = useState(1),
    [offset, move] = useState<Pt>([0, 0]);
  const [message, say] = useState(''),
    [category, setCategory] = useState('All'),
    [compare, show] = useState(false);
  const [paper, setPaper] = useState(true);
  const [opacity, setOpacity] = useState(45);
  const [original, overlay] = useState(false),
    [labels, toggleLabels] = useState(true);
  const [wallSnap, setWallSnap] = useState(true);
  const [ruler, setRuler] = useState(false);
  const [tool, setTool] = useState<'Furniture' | 'Edit' | 'Full plan'>('Furniture');
  const editPanel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (editPanel.current) editPanel.current.scrollTop = 0;
  }, [tool, id, roomId]);
  const [moving, movePiece] = useState(false);
  useEffect(() => movePiece(false), [id, three, mode, tool]);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ start: Pt; base: Project; offset: Pt; item?: Item } | undefined>(undefined);
  const room = g.rooms.find((r) => r.id === roomId)!;
  const f = finish(room, d),
    item = d.items.find((i) => i.id === id),
    s = d.scale;
  const suggested = useMemo(
    () => (mode === 'Vastu suggested' ? suggestedDesign(d, g, north, new Set<string>()) : d),
    [mode, d, g, north],
  );
  const shown = mode === 'Original plan' ? baseline : suggested;
  const [query, setQuery] = useState('');
  function group(value: string) {
    setQuery('');
    setCategory(value);
  }
  const term = query.trim().toLowerCase();
  const catalog = Object.values(library).flat();
  const filters: Record<string, RegExp> = {
    Beds: /bed$/, Sofas: /sofa|sectional/, Tables: /table|desk|dining set/,
    Decor: /plant|curtains|mirror|shelf/, Lighting: /lamp/, Rugs: /rug/,
  };
  const matches = term ? catalog.filter(p=>p[0].toLowerCase().includes(term))
    : filters[category] ? catalog.filter(p=>filters[category].test(p[0].toLowerCase()))
    : library[category] ?? catalog;
  const rail = [
    ['Furniture', Sofa], ['Decor', Palette], ['Lighting', Lightbulb], ['Rugs', Frame],
  ] as const;
  const section = rail.find(([name])=>name===category)?.[0] ?? 'Furniture';
  const full = tool === 'Full plan';
  const activeTool = tool === 'Furniture' ? section : tool;
  function toggleTool(name: typeof rail[number][0] | 'Edit') {
    if (activeTool === name) return setTool('Full plan');
    if (name === 'Edit') return setTool('Edit');
    if (section !== name) group(name === 'Furniture' ? 'All' : name);
    setTool('Furniture');
  }
  const changes = suggested.items.filter((piece, k) => piece !== d.items[k]);
  function switchMode(next: typeof mode) {
    display(next);
    mark([]);
    adjusting(false);
    setRuler(false);
    hand(false);
    say('');
    show(false);
  }
  useEffect(() => {
    if (mode !== 'Original plan' || baseline || scanning) return;
    const controller = new AbortController();
    const base = { ...initial, ...previewScale(g) };
    failed(false);
    detectFurniture(result.previewUrl, g, base.scale, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) record({ ...base, items });
      })
      .catch(() => {
        if (!controller.signal.aborted) failed(true);
      });
    return () => controller.abort();
  }, [mode, baseline, scanning, g, result.previewUrl]);
  const distance =
    ruler && points.length === 2 && s
      ? Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]) / s
      : null;
  const W = g.width,
    H = g.height,
    U = Math.max(W, H) / 500;
  const versions = d.versions || [];
  const [version, choose] = useState(0);
  const other = versions[version] || versions[0];
  function commit(next: Project, base = d) {
    const state = commitHistory(base, next, past, future);
    history(state.past);
    ahead(state.future);
    set(state.current);
    say('');
  }
  const [suggestions, describe] = useState('');
  function furnishHome(base: Project) {
    const next = furnish(base, g);
    const count = next.items.length - base.items.length;
    if (count || Object.keys(next.finishes).length !== Object.keys(base.finishes).length) {
      latestCommit.current(next, base);
      describe('');
    } else {
      if (base.items.length > current.current.items.length) latestCommit.current(base);
      describe('No clear space for more suggestions. Check room names and scale.');
    }
  }
  const [scan, scanAgain] = useState(0);

  const [notice, notify] = useState('');
  const current = useRef(d);
  current.current = d;
  const latestCommit = useRef(commit);
  latestCommit.current = commit;
  useEffect(() => {
    if (!scan && current.current.items.length) return;
    const controller = new AbortController();
    const start = current.current;
    working(true);
    detectFurniture(result.previewUrl, g, start.scale, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        record({ ...initial, scale: start.scale, items });
        const now = current.current;
        if (
          now.scale !== start.scale ||
          (now.items !== start.items && (now.items.length || start.items.length))
        ) {
          notify('Design changed during the scan. Scan again to import pieces.');
          return;
        }
        const additions: Item[] = [];
        const grades: Record<string, Item['evidence']> = {};
        for (const { evidence: grade, ...piece } of items) {
          if (
            now.items.some((i) => i.id === piece.id) ||
            !fits(piece, now.scale, g) ||
            collision(piece, [...now.items, ...additions], now.scale)
          )
            continue;
          grades[piece.id] = grade;
          const theme = now.finishes[piece.room]?.theme;
          additions.push(theme && residential[theme] ? stylePiece(piece, theme) : piece);
        }
        setEvidence((prev) => ({ ...prev, ...grades }));
        const imported = { ...now, items: [...now.items, ...additions] };
        if (!scan && !now.versions?.length && !now.items.length && now === start) {
          furnishHome(imported);
        } else if (additions.length) latestCommit.current(imported);
        notify(
          additions.length
            ? additions.length + ' editable pieces imported. Check their positions against the drawing.'
            : items.length
              ? 'Scan complete. Matching pieces are already placed or blocked. Compare with Drawing.'
              : 'No confident furniture matches. Compare with Drawing and add missing pieces.',
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) notify('Furniture scan unavailable. Add pieces from the library.');
      })
      .finally(() => {
        if (!controller.signal.aborted) working(false);
      });
    return () => controller.abort();
  }, [scan, key, g, result.previewUrl]);
  function style(p: Partial<Finish>) {
    commit({ ...d, finishes: { ...d.finishes, [roomId]: { ...f, ...p } } });
  }
  function positioned(piece: Item): Item {
    const target = g.rooms.find(
      (r) => inside([piece.x, piece.y], r.polygon) && !r.holes.some((h) => inside([piece.x, piece.y], h)),
    );
    const moved = { ...piece, room: target?.id ?? piece.room, x: round(piece.x), y: round(piece.y) };
    return wallSnap ? nearWall(moved, g, s, d.items) : moved;
  }
  function change(next: Item, preview = false) {
    const hit = collision(next, d.items, s);
    if (hit) {
      say('Blocked by ' + hit.name + '. Leave space between the pieces.');
      return;
    }
    if (!fits(next, s, g)) {
      say('Keep the piece inside a room and clear of walls, doors and windows.');
      return;
    }
    const update = { ...d, items: d.items.map((i) => (i.id === next.id ? next : i)) };
    if (preview) {
      select(next.room);
      set(update);
      say('');
    } else {
      commit(update);
      select(next.room);
      movePiece(false);
    }
  }
  function applyStudio(p: Preset, at?: Pt, replace?: Item) {
    const [name, w, depth, h, asset] = p;
    const model = concept(asset);
    if (!model || !s) return;
    if (replace) {
      change({ ...replace, name, asset, h, color: model.color, material: 'Matte' });
      return;
    }
    const target = at
      ? g.rooms.find((r) => inside(at, r.polygon) && !r.holes.some((hole) => inside(at, hole)))
      : room;
    if (!target) return say('Drop the design inside a room.');
    const candidate = studioPosition(
      {
        id: crypto.randomUUID(),
        room: target.id,
        name,
        asset,
        w,
        d: depth,
        h,
        color: model.color,
        material: 'Matte',
        angle: 0,
        x: 0,
        y: 0,
      },
      g,
      s,
      d.items,
      at,
    );
    if (!candidate)
      return say(
        'No clear wall for ' + name + '. Select a piece to replace, free up space or choose another room.',
      );
    commit({ ...d, items: [...d.items, candidate] });
    select(candidate.room);
    pick(candidate.id);
    say('Placed ' + name + '. Check the wall and dimensions in 3D.');
  }
  function place(p: Preset | Item, at?: Pt) {
    if (Array.isArray(p) && concept(p[4])) {
      const restyle = !at && bedConcept(p[4]) && item && (item.asset === 'bed' || bedConcept(item.asset));
      return applyStudio(p, at, restyle ? item : undefined);
    }
    const [x, y] = room.centroid;
    const i: Item = Array.isArray(p)
      ? {
          id: '',
          room: roomId,
          name: p[0],
          asset: p[4],
          w: p[1],
          d: p[2],
          h: p[3],
          angle: 0,
          x,
          y,
          color: ['toilet', 'basin', 'tub'].includes(p[4]) ? '#f6f4ef' : residential[resolveResidentialTheme(f.theme)].accent,
          material: 'Matte',
        }
      : { ...p };
    i.id = crypto.randomUUID();
    const candidates: Pt[] = at ? [at] : [[i.x, i.y]];
    if (!at)
      for (let n = 1; n < 30; n++)
        for (let m = 0; m < 24; m++)
          candidates.push([
            i.x + n * s * 0.15 * Math.cos((m * Math.PI) / 12),
            i.y + n * s * 0.15 * Math.sin((m * Math.PI) / 12),
          ]);
    for (const c of candidates) {
      const candidate = at
        ? positioned({ ...i, x: c[0], y: c[1] })
        : { ...i, x: round(c[0]), y: round(c[1]) };
      if (!fits(candidate, s, g)) continue;
      const hit = collision(candidate, d.items, s);
      if (hit) {
        if (at) return say('Blocked by ' + hit.name + '. Try a clear space.');
        continue;
      }
      const theme = d.finishes[candidate.room]?.theme;
      commit({
        ...d,
        items: [
          ...d.items,
          Array.isArray(p) && theme && residential[theme] ? stylePiece(candidate, theme) : candidate,
        ],
      });
      select(candidate.room);
      pick(candidate.id);
      return;
    }
    say('No clear position found. Choose another room or drag a smaller piece onto the plan.');
  }
  function round(v: number) {
    return snap && s ? (Math.round((v * 10) / s) * s) / 10 : v;
  }
  function point(e: { clientX: number; clientY: number }): Pt {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return [p.x, p.y];
  }
  function calibrate() {
    const [[a, b], [x, y]] = points;
    const scale = Math.hypot(x - a, y - b) / metres(length + unit);
    if (
      Number(length) <= 0 ||
      scale > 100000 ||
      !Number.isFinite(scale) ||
      scale < 1e-4 ||
      Math.hypot(x - a, y - b) < 5 * U
    )
      return say('Mark two distinct endpoints and enter a positive length.');
    const blocked = d.items.find((i) => !fits(i, scale, g) || collision(i, d.items, scale));
    if (blocked)
      return say(
        blocked.name +
          ' would overlap another piece or a boundary at this scale. Move it or resize it first.',
      );
    commit({ ...d, scale, reference: points, source: 'manual' });
    adjusting(false);
    mark([]);
  }
  const path = (p: Pt[]) => 'M' + p.join('L') + 'Z';
  const printed = printedSize(g, room);
  const dimensions = (r: typeof room, scale: number) => {
    const spans = [0,1].map(k => {
      const axis = r.polygon.map(p => p[k]);
      return ((Math.max(...axis) - Math.min(...axis)) / scale).toFixed(2);
    });
    return spans.join(' × ') + ' m';
  };
  const roomNames = g.rooms.map(r => finish(r, d).name);
  const options = g.rooms.map((r,index) => {
    const name = roomNames[index];
    const duplicate = roomNames.indexOf(name) !== roomNames.lastIndexOf(name);
    const number = duplicate ? roomNames.slice(0,index+1).filter(n=>n===name).length : '';
    return <option key={r.id} value={r.id}>{name} {number}</option>;
  });
  return (
    <section className={ui.editor}>
      <header className={ui.top}>
        <label className={ui.room}><House size={17}/><select
          aria-label="Active room"
          className={field + ' max-w-[min(100%,240px)]'}
          value={roomId}
          onChange={(e) => {
            select(+e.target.value);
            setTool('Edit');
            pick('');
          }}
        >
          {options}
        </select><ChevronDown size={16}/></label>
        {['2D plan', '3D view'].map((v, k) => (
          <button
            key={v}
            aria-pressed={three === !!k}
            className={three === !!k ? dark : button}

            onClick={() => {
              setRuler(false);
              hand(false);
              view(!!k);
              adjusting(false);
              mark([]);
            }}
          >
            {k ? <Box size={17}/> : <LayoutGrid size={17}/>} {v}
          </button>
        ))}
        {!readOnly && <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <button
              className={button}
              disabled={!past.length}
              onClick={() => {
                const state = undoHistory(d, past, future);
                ahead(state.future);
                set(state.current);
                describe('');
                history(state.past);
                view(false);
              }}
            >
              <Undo2 size={14} />
              Undo
            </button>
            <button
              className={button}
              disabled={!future.length}
              onClick={() => {
                const state = redoHistory(d, past, future);
                describe('');
                history(state.past);
                set(state.current);
                ahead(state.future);
              }}
            >
              <Redo2 size={14} />
              Redo
            </button>
        </div>}
      </header>
      <details key={mode} open={readOnly || undefined} className={ui.advanced}>
        <summary className="cursor-pointer py-1 font-medium text-coffee-brown">
          {readOnly ? mode + ' · Preview only' : 'Plan tools'}
          {!readOnly && <span className="ml-3 text-xs font-normal text-stone-600">
            {printed ? printed.join(' × ') + ' on plan' : s > 0 ? 'Estimated size · ' + dimensions(room,s) : 'Check measurements'}
          </span>}
        </summary>
        <div className="space-y-3 rounded-xl bg-[#faf7f4] p-3">
      <div className="flex flex-wrap items-center gap-2 border-b border-sand-beige pb-2">
        {(['Original plan', 'Vastu suggested', 'My design'] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={mode === v}
            className={v === mode ? dark : button}
            onClick={() => switchMode(v)}
          >
            {v}
          </button>
        ))}
        {mode === 'Vastu suggested' && (
          <label>
            North on plan{' '}
            <select
              className="rounded border bg-white p-1"
              value={north}
              onChange={(e) => onNorth(e.target.value)}
            >
              {['Top', 'Right', 'Bottom', 'Left'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        )}
      </div>
          {!readOnly && <>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={button} disabled={scanning || !s}
              onClick={() => furnishHome(d)}>{scanning ? 'Reading plan…' : 'Furnish home'}</button>
            <span className="text-xs text-stone-600">
              {d.reference?.length === 2
                ? 'Scale confirmed.'
                : d.source === 'drawing'
                  ? 'Verify printed dimensions.'
                  : 'Sizes are estimates.'}
            </span>
            <button
              className={button}
              onClick={() => {
                setRuler(false);
                adjusting(!adjust);
                mark([]);
                hand(false);
                view(false);
                say('');
              }}
            >
              {adjust ? 'Cancel' : 'Adjust scale'}
            </button>
          </div>
          {adjust && (
            <div className="rounded-xl bg-[#f5ede0] p-4">
              <strong>Set the scale</strong> · Tap both ends of a known measurement on the plan. Use a flat,
              undistorted drawing.
              <div className="mt-2 flex flex-wrap gap-2">
                <button className={button} onClick={() => mark([])}>
                  Reset points ({points.length}/2)
                </button>
                <input
                  aria-label="Known length"
                  placeholder="Known length"
                  type="number"
                  min=".01"
                  step=".01"
                  className={field + ' max-w-[145px]'}
                  value={length}
                  onChange={(e) => measure(e.target.value)}
                />
                <select
                  aria-label="Measurement unit"
                  className={field + ' max-w-[100px]'}
                  value={unit}
                  onChange={(e) => units(e.target.value)}
                >
                  <option value="m">Metres</option>
                  <option value="ft">Feet</option>
                  <option value="cm">cm</option>
                  <option value="mm">mm</option>
                </select>
                <button className={dark} disabled={points.length !== 2 || !length} onClick={calibrate}>
                  Confirm scale
                </button>
              </div>
            </div>
          )}
          </>}
          <div className="flex flex-wrap items-center gap-2">
        {!three && !readOnly && (
          <>
            <button
              type="button"
              className={ruler ? dark : button}
              aria-pressed={ruler}
              disabled={!s}
              onClick={() => {
                setRuler(!ruler);
                mark([]);
                adjusting(false);
                hand(false);
                say('');
              }}
            >
              Measure
            </button>
            {!!s && <button type="button" className={original ? dark : button} aria-pressed={original}
              onClick={() => overlay(!original)}>{original ? 'Hide drawing' : 'Compare drawing'}</button>}
            <details>
              <summary className="cursor-pointer font-semibold text-purple-900">View options</summary>
              <div className="flex flex-wrap gap-3 py-3">
                <label>
                  <input type="checkbox" checked={wallSnap} onChange={(e) => setWallSnap(e.target.checked)} />{' '}
                  Snap to walls
                </label>
                <label>
                  <input type="checkbox" checked={snap} onChange={() => grid(!snap)} /> Snap 10 cm
                </label>
                {!!s && (
                  <>
                    {original && (
                      <label className="flex items-center gap-2">
                        Model
                        <input
                          aria-label="Model opacity"
                          type="range"
                          value={opacity}
                          min={0}
                          max={100}
                          onChange={(e) => setOpacity(+e.target.value)}
                        />
                        {opacity}%
                      </label>
                    )}
                    <label>
                      <input type="checkbox" checked={labels} onChange={() => toggleLabels(!labels)} /> Labels
                    </label>
                  </>
                )}
              </div>
            </details>
          </>
        )}
          </div>
      {!readOnly && (
        <details className="space-y-2">
          <summary className="cursor-pointer font-semibold text-purple-900">
            Review rooms and scanned furniture
          </summary>
          {!readOnly && !three && !adjust && (
            <details className="rounded-xl border border-[#e1d6c8] px-4 py-3">
              <summary className="cursor-pointer font-medium">
                Review spaces · {g.rooms.filter((r) => /^Room \d+$/i.test(finish(r, d).name)).length} unnamed
              </summary>
              <p className="my-2 text-sm">
                Select a space to compare its outline and edit its name under Room finishes. Use Correct floor
                plan to merge or split areas.
              </p>
              <div className="flex flex-wrap gap-2">
                {g.rooms.map((r) => {
                  const title = finish(r, d).name;
                  const pieces = d.items.filter((i) => i.room === r.id);
                  const unknown = /^Room \d+$/i.test(title);
                  const status = unknown
                    ? pieces.some((i) => i.asset === 'tub')
                      ? 'Possible bath alcove'
                      : 'Check outline'
                    : title.includes(' / ')
                      ? 'Check shared area'
                      : 'Named';
                  return (
                    <button
                      type="button"
                      key={r.id}
                      className={r.id === roomId ? dark : button}
                      onClick={() => {
                        select(r.id);
                        pick('');
                        overlay(true);
                        setOpacity(45);
                        toggleLabels(true);
                      }}
                    >
                      {title} · {status} · {pieces.length} items
                    </button>
                  );
                })}
              </div>
              <p className="my-3 text-sm">
                Symbol matches in {f.name}. Select an item to adjust or remove it. Match strength describes
                the drawing only. Check dimensions separately.
              </p>
              <div className="flex flex-wrap gap-2">
                {d.items
                  .filter((i) => i.room === roomId && i.id.startsWith('symbol-'))
                  .map((i) => (
                    <button
                      type="button"
                      key={i.id}
                      className={i.id === id ? dark : button}
                      onClick={() => {
                        pick(i.id);
                        overlay(true);
                        setOpacity(55);
                      }}
                    >
                      <span
                        className={
                          evidence[i.id] === 'strong'
                            ? 'text-emerald-500'
                            : evidence[i.id] === 'check'
                              ? 'text-red-500'
                              : 'text-amber-500'
                        }
                      >
                        ●{' '}
                      </span>
                      {i.name} ·{' '}
                      {evidence[i.id] === 'strong'
                        ? 'Strong match'
                        : evidence[i.id] === 'check'
                          ? 'Check closely'
                          : 'Review'}
                    </button>
                  ))}
              </div>
            </details>
          )}
          {!readOnly && (
            <>
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e1d6c8] px-3 py-2">
                <button className={button} disabled={scanning} onClick={() => scanAgain((v) => v + 1)}>
                  {scanning ? 'Reading furniture…' : 'Scan furniture'}
                </button>
                <span aria-live="polite">
                  {scanning
                    ? 'Looking for furniture symbols on this device.'
                    : notice || 'Recognised pieces can be edited or removed.'}
                </span>
                {d.items.some((i) => i.id.startsWith('symbol-')) && (
                  <button
                    className="ml-auto underline"
                    onClick={() => {
                      commit({ ...d, items: d.items.filter((i) => !i.id.startsWith('symbol-')) });
                      notify('Imported furniture removed. Undo to restore.');
                      pick('');
                    }}
                  >
                    Clear imported pieces
                  </button>
                )}
              </div>
            </>
          )}{' '}
        </details>
      )}{' '}
        </div>
      </details>
      {suggestions && !readOnly && <p role="status" className="text-xs text-stone-600">{suggestions}</p>}
      {mode === 'Original plan' && (
        <p role="status">
          Original drawing · 3D reconstructs recognisable symbols only.{' '}
          {baselineError ? 'Furniture scan unavailable.' : !baseline ? 'Reading furniture…' : ''}
        </p>
      )}
      {mode === 'Vastu suggested' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#f6efe6] p-3">
          <span>
            {changes.length
              ? changes.length +
                ' proposed changes · ' +
                changes
                  .map(
                    (i) =>
                      i.name +
                      ' in ' +
                      finish(
                        g.rooms.find((r) => r.id === i.room)!,
                        d,
                      ).name,
                  )
                  .join(', ')
              : 'No further clear placements found for the selected traditional directions.'}
          </span>
          {changes.length > 0 && (
            <button
              type="button"
              className={dark}
              onClick={() => {
                commit(suggested);
                switchMode('My design');
              }}
            >
              Apply suggestions
            </button>
          )}
          <button type="button" className={button} onClick={() => switchMode('My design')}>
            Keep my design
          </button>
        </div>
      )}
      {!readOnly && (
        <>
          <p role="status" className="text-[#92512e] empty:hidden">
            {ruler ? (
              <span aria-live="polite">
                {distance === null ? (
                  points.length ? (
                    'Select the end point.'
                  ) : (
                    'Select two points on the drawing.'
                  )
                ) : (
                  <>
                    <strong>
                      {d.reference ? '' : '≈ '}
                      {distance.toFixed(2)} m · {(distance / 0.3048).toFixed(2)} ft
                    </strong>{' '}
                    · Tap to measure again.
                  </>
                )}
              </span>
            ) : (
              message ||
              (adjust ? 'Select both ends of a known length.' : '')
            )}
          </p>
        </>
      )}
      {readOnly && (
        <div
          data-plan-preview=""
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          onCopy={(e) => e.preventDefault()}
          className="relative h-[60vh] min-h-[340px] overflow-hidden rounded-xl border bg-[#f8f5ef]"
        >
          {three ? (
            shown ? (
              <Scene g={g} d={shown} roomId={roomId} onRoom={select} />
            ) : (
              <p className="p-5">{baselineError ? 'No model available.' : 'Preparing model…'}</p>
            )
          ) : mode === 'Original plan' ? (
            <PlanSheet
              url={result.previewUrl}
              paper={paper}
              toolbar={
                <button type="button" className={button} onClick={() => setPaper(!paper)}>
                  {paper ? 'Show original' : 'Paper finish'}
                </button>
              }
            />
          ) : (
            <svg
              viewBox={'0 0 ' + W + ' ' + H}
              className="h-full w-full"
              aria-label="Suggested furniture plan"
            >
              <FloorPatterns rooms={g.rooms} design={d} prefix="suggest-floor-" />
              {g.rooms.map((r) => (
                <path
                  key={r.id}
                  fill={floorFill(r, d, 'suggest-floor-')}
                  fillRule="evenodd"
                  d={[r.polygon, ...r.holes].map(path).join('')}
                />
              ))}
              {g.walls.map((w) => (
                <line
                  key={w.id}
                  x1={w.p1[0]}
                  y1={w.p1[1]}
                  x2={w.p2[0]}
                  y2={w.p2[1]}
                  stroke="#433930"
                  strokeWidth={w.thickness}
                />
              ))}
              {g.openings.map((o) => (
                <polygon
                  key={o.id}
                  points={o.polygon.join(' ')}
                  fill={o.kind === 'door' ? '#bc673b' : '#5298a6'}
                />
              ))}
              {suggested.items.map((i, k) => (
                <g key={i.id}>
                  {changes.includes(i) && (
                    <rect
                      transform={`translate(${d.items[k].x} ${d.items[k].y}) rotate(${d.items[k].angle})`}
                      x={(-i.w * s) / 2}
                      y={(-i.d * s) / 2}
                      width={i.w * s}
                      height={i.d * s}
                      fill="none"
                      stroke="#7b2850"
                      strokeWidth={U}
                      strokeDasharray={3 * U}
                    />
                  )}
                  <g transform={`translate(${i.x} ${i.y}) rotate(${i.angle})`}>
                    <rect
                      x={(-i.w * s) / 2}
                      y={(-i.d * s) / 2}
                      width={i.w * s}
                      height={i.d * s}
                      fill={i.color}
                      fillOpacity={0.16}
                      stroke={changes.includes(i) ? '#00654d' : '#534235'}
                      strokeWidth={U * (changes.includes(i) ? 2 : 0.5)}
                    />
                    <PlanPiece i={i} s={s} />
                    {changes.includes(i) && (
                      <text
                        y={(i.asset === 'sofa' || i.asset === 'sectional' ? 1 : -1) * i.d * s * 0.31}
                        textAnchor="middle"
                        fill="white"
                        fontSize={10 * U}
                      >
                        {i.asset === 'sofa' || i.asset === 'sectional' ? '▼' : '▲'}
                      </text>
                    )}
                  </g>
                </g>
              ))}
            </svg>
          )}
          <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-white/90 px-2">
            Lhasa Interiors · {mode}
          </span>
        </div>
      )}
      {!readOnly && (
        <>
          <div className={ui.workspace} data-full={full}>
            <nav className={ui.rail} aria-label="Design tools">
              {rail.map(([name,Icon])=>(
                <button type="button" key={name} aria-expanded={activeTool === name}
                  onClick={() => toggleTool(name)}>
                  <Icon/>{name}
                </button>
              ))}
              <button type="button" aria-expanded={tool === 'Edit'} onClick={() => toggleTool('Edit')}><Pencil/>Edit</button>
            </nav>
            <aside data-lenis-prevent="" tabIndex={0} hidden={tool !== 'Furniture'} className={ui.library}>
              <button type="button" className={ui.title} onClick={()=>setTool('Full plan')} aria-label="Hide library">
                <span>{section}</span><ChevronDown size={17} className="ml-auto"/>
              </button>
              <label className={ui.search}><Search size={16}/>
                <input type="search" aria-label="Search all furniture" placeholder="Search furniture…"
                  value={query} onChange={e=>setQuery(e.target.value)}/>
              </label>
              <div className={ui.chips}>
                {['All','Beds','Sofas','Tables'].map(name=><button key={name} type="button"
                  aria-pressed={!term && category===name} onClick={()=>group(name)}>{name}</button>)}
                <label><ChevronDown size={16}/>
                  <select aria-label="Collection" value={!term && library[category]?category:''}
                    onChange={e=>group(e.target.value)}>
                    <option disabled value="">Collections</option>
                    {Object.keys(library).map(k=><option key={k}>{k}</option>)}
                  </select>
                </label>
              </div>
              {!term && library[category] && <strong>{category}</strong>}
              {!term && category === 'Lhasa Studio' && (
                <p className="text-xs leading-5">
                  Choose a design for {f.name}. Sizes are adjustable estimates. Select a bed to restyle it in
                  place.
                </p>
              )}
              <div
                key={category + term}
                className={ui.cards}
              >
                {!matches.length && <p className="col-span-2">No matches. Try another name.</p>}
                {matches.map((p) => (
                  <button
                    key={p[0]}
                    draggable={!!s}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', p[0])}
                    disabled={!s || ruler || adjust}
                    className="group relative rounded-xl border border-[#ede5dc] bg-white p-2 text-left hover:border-[#975290] disabled:opacity-50"
                    onClick={() => place(p)}
                  >
                    {concept(p[4]) && (
                      <img
                        src={'/studio/' + concept(p[4])!.photo}
                        alt={p[0] + ' reference'}
                        draggable={false}
                        className="aspect-[3/2] w-full rounded-lg object-contain"
                      />
                    )}
                    {!concept(p[4]) && (
                      <img
                        draggable={false}
                        loading="lazy"
                        className="h-24 w-full rounded-lg bg-[#faf8f5] object-contain"
                        src={preview(p[0])}
                        alt=""
                      />
                    )}
                    <span
                      aria-hidden
                      className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-white text-lg text-[#651960] shadow-sm"
                    >
                      +
                    </span>
                    <span className="mt-1 block font-medium">{p[0]}</span>
                    <small className="block text-[#896f59]">
                      {bedConcept(p[4]) && item && (item.asset === 'bed' || bedConcept(item.asset))
                        ? 'Apply to selected bed'
                        : p[1] + ' × ' + p[2] + ' m'}
                      {concept(p[4]) && <span className="mt-1 block">{concept(p[4])!.caption}</span>}
                    </small>
                  </button>
                ))}
              </div>
            </aside>
            <div
              data-plan-preview=""
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              onCopy={(e) => e.preventDefault()}
              className="relative max-lg:order-first max-lg:h-[clamp(390px,59svh,620px)] min-h-[390px] overflow-hidden rounded-xl border border-[#e2dacf] bg-[#f5f2eb] lg:h-[65svh] lg:min-h-[460px]"
            >
              {!three && <>
                <div className={ui.zoom}>
                  <button type="button" title="Reset zoom and centre plan" aria-label="Fit plan" className={ui.fit} onClick={()=>{hand(false);magnify(1);move([0,0]);}}><RotateCcw/>Fit</button>
                  {(zoom>1 || pan) && !adjust && !ruler && <button type="button" aria-label="Pan plan" aria-pressed={pan}
                    className={pan?'bg-[#591848] text-white':''} onClick={()=>hand(!pan)}><Hand/></button>}
                  <button type="button" aria-label="Zoom in" disabled={zoom>=8} onClick={()=>magnify(Math.min(8,zoom*1.3))}><Plus/></button>
                  <button type="button" aria-label="Zoom out" disabled={zoom<=1} onClick={()=>magnify(Math.max(1,zoom/1.3))}><Minus/></button>
                  <button type="button" title={full?'Show library':'Hide tools'} aria-label={full?'Show library':'Hide tools'} aria-expanded={!full} onClick={()=>setTool(full?'Furniture':'Full plan')}>{full?<PanelRightOpen/>:<PanelRightClose/>}</button>
                </div>
                {['Top','Right','Bottom','Left'].includes(north) && <div className={ui.compass} aria-label={'North on '+north}>
                  N<Navigation size={19} fill="currentColor" style={{transform:'rotate('+(['Top','Right','Bottom','Left'].indexOf(north)*90-45)+'deg)'}}/>
                </div>}
              </>}
              {three && s ? (
                <Scene
                  onPlace={moving && item ? ([x,y]) => change(positioned({...item, x, y})) : undefined}
                  g={g}
                  d={d}
                  roomId={roomId}
                  onRoom={(value) => {
                    select(value);
                    setTool('Edit');
                    pick('');
                  }}
                  selected={id}
                  onSelect={(i) => {
                    pick(i.id);
                    select(i.room);
                    setTool('Edit');
                  }}
                />
              ) : (
                <svg
                  ref={svg}
                  className="absolute inset-0 h-full w-full touch-none"
                  viewBox={[
                    offset[0] + (W * (1 - 1 / zoom)) / 2,
                    offset[1] + (H * (1 - 1 / zoom)) / 2,
                    W / zoom,
                    H / zoom,
                  ].join(' ')}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const p = matches.find((x) => x[0] === e.dataTransfer.getData('text/plain'));
                    if (p && s) place(p, point(e));
                  }}
                  onPointerDown={(e) => {
                    if (!e.isPrimary || e.button !== 0) return;
                    const start = point(e);
                    e.currentTarget.setPointerCapture(e.pointerId);
                    if (pan) {
                      drag.current = { start, base: d, offset };
                      return;
                    }
                    if (adjust || ruler) {
                      mark(points.length === 2 ? [start] : [...points, start]);
                      return;
                    }
                    const target = e.target as SVGElement;
                    const i = d.items.find(
                      (i) => i.id === target.closest('[data-item]')?.getAttribute('data-item'),
                    );
                    pick(i?.id || '');
                    if (i || target.dataset.room) setTool('Edit');
                    if (i) {
                      select(i.room);
                      drag.current = { start, base: d, offset, item: i };
                    } else if (target.dataset.room) select(+target.dataset.room);
                  }}
                  onPointerMove={(e) => {
                    if (!e.isPrimary) return;
                    const t = drag.current;
                    if (!t) return;
                    const [x, y] = point(e),
                      dx = x - t.start[0],
                      dy = y - t.start[1];
                    if (t.item) change(positioned({ ...t.item, x: t.item.x + dx, y: t.item.y + dy }), true);
                    else move([offset[0] - dx, offset[1] - dy]);
                  }}
                  onPointerCancel={(e) => {
                    if (!e.isPrimary) return;
                    const t = drag.current;
                    drag.current = undefined;
                    if (t?.item) {
                      set(t.base);
                      select(t.item.room);
                    }
                  }}
                  onLostPointerCapture={(e) => {
                    if (!e.isPrimary) return;
                    const t = drag.current;
                    if (t?.item && d !== t.base) commit(d, t.base);
                    drag.current = undefined;
                  }}
                >
                  <FloorPatterns rooms={g.rooms} design={d} prefix="room-floor-" />
                  <image
                    data-source-plan=""
                    href={result.previewUrl}
                    width={W}
                    height={H}
                    preserveAspectRatio="none"
                    opacity={adjust || original ? 1 : 0}
                  />
                  {g.rooms.map((r) => (
                    <path
                      key={r.id}
                      data-room={r.id}
                      d={[r.polygon, ...r.holes].map(path).join('')}
                      fillRule="evenodd"
                      fill={floorFill(r, d, 'room-floor-')}
                      fillOpacity={
                        adjust ? 0.12 : original ? opacity / 150 : floorFor(finish(r, d).surface) ? 1 : 0.65
                      }
                      stroke={r.id === roomId ? '#b26a32' : '#999'}
                      strokeWidth={U}
                    />
                  ))}
                  <g pointerEvents="none" opacity={adjust ? 0.45 : original ? opacity / 100 : 1}>
                    {g.walls.map((w) => (
                      <line
                        key={w.id}
                        x1={w.p1[0]}
                        x2={w.p2[0]}
                        y1={w.p1[1]}
                        y2={w.p2[1]}
                        stroke="#433930"
                        strokeWidth={w.thickness}
                      />
                    ))}
                    {g.openings.map((o) => (
                      <polygon
                        key={o.id}
                        points={o.polygon.join(' ')}
                        fill={o.kind === 'door' ? '#bc673b' : '#5298a6'}
                      />
                    ))}
                  </g>
                  {item && (
                    <path
                      pointerEvents="none"
                      d={'M0 ' + item.y + 'H' + W + ' M' + item.x + ' 0V' + H}
                      stroke="#945627"
                      strokeWidth={U}
                      strokeDasharray={4 * U}
                    />
                  )}
                  {[...d.items]
                    .sort((a, b) => Number(b.asset === 'rug') - Number(a.asset === 'rug'))
                    .map((i) => (
                      <g
                        key={i.id}
                        data-item={i.id}
                        opacity={original && !adjust ? opacity / 100 : 1}
                        transform={'translate(' + i.x + ' ' + i.y + ') rotate(' + i.angle + ')'}
                        className="cursor-grab"
                      >
                        <rect
                          x={(-i.w * s) / 2}
                          y={(-i.d * s) / 2}
                          width={i.w * s}
                          height={i.d * s}
                          rx={2 * U}
                          fill={i.color}
                          fillOpacity={id === i.id ? .12 : 0}
                          stroke={id === i.id ? '#007568' : 'none'}
                          strokeWidth={id === i.id ? 2 * U : U * 0.6}
                        />
                        <title>{i.name}</title>
                        <PlanPiece i={i} s={s} />
                        {id === i.id && (
                          <rect
                            x={(-i.w * s) / 2}
                            y={(-i.d * s) / 2}
                            width={i.w * s}
                            height={i.d * s}
                            fill="none"
                            stroke="#007568"
                            strokeWidth={2 * U}
                          />
                        )}
                      </g>
                    ))}
                  {!adjust && labels && (
                    <g opacity={original ? opacity / 100 : 1} pointerEvents="none">
                      {g.rooms.map((r) => {
                        const title = finish(r, d).name;
                        if (r.id !== roomId && r.area_px < U * U * 1100 && /^Room \d+$/.test(title))
                          return null;
                        const [x, y] = r.centroid;
                        const width = Math.min(108, Math.max(30, title.length * 4.4)) * U;
                        const row = Array.from(
                          { length: 19 },
                          (_, k) => y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * U * 12,
                        ).find(
                          (cy) =>
                            [-1, 1].every(
                              (sign) =>
                                inside([x + (sign * width) / 2, cy], r.polygon) &&
                                inside([x + (sign * width) / 2, cy + 11 * U], r.polygon),
                            ) &&
                            !d.items.some(
                              (i) =>
                                i.room === r.id &&
                                Math.abs(x - i.x) < width / 2 + (Math.max(i.w, i.d) * s) / 2 &&
                                Math.abs(cy - i.y) < 12 * U + ((i.angle % 180 === 0 ? i.d : i.w) * s) / 2,
                            ),
                        );
                        if (row === undefined && r.id !== roomId && r.area_px < U * U * 1100) return null;
                        return (
                          <text
                            key={r.id}
                            x={x}
                            y={row ?? y}
                            textAnchor="middle"
                            fontSize={U * (title.length > 21 ? 6.4 : 8)}
                            fill="#342337"
                            stroke="#fffaf3"
                            strokeWidth={2 * U}
                            paintOrder="stroke"
                          >
                            {title}
                            {r.area_px > U * U * 1100 && (
                              <tspan x={x} dy={10 * U} fontSize={7 * U}>
                                {d.reference ? '' : '≈'}
                                {(r.area_px / s ** 2).toFixed(1)} m²
                              </tspan>
                            )}
                          </text>
                        );
                      })}
                    </g>
                  )}
                  {(adjust || ruler) && (
                    <g pointerEvents="none" stroke="#c54b26" strokeWidth={(2 * U) / zoom}>
                      <polyline points={points.join(' ')} fill="none" />
                      {distance !== null && (
                        <text
                          x={(points[0][0] + points[1][0]) / 2}
                          y={(points[0][1] + points[1][1]) / 2 - (6 * U) / zoom}
                          textAnchor="middle"
                          paintOrder="stroke"
                          fill="#54145f"
                          stroke="white"
                          strokeWidth={(3 * U) / zoom}
                          fontSize={(12 * U) / zoom}
                        >
                          {d.reference ? '' : '≈ '}
                          {distance.toFixed(2)} m
                        </text>
                      )}
                      {points.map(([x, y], k) => (
                        <circle key={k} cx={x} cy={y} r={(4 * U) / zoom} fill="white" />
                      ))}
                    </g>
                  )}
                </svg>
              )}
            </div>
            <aside ref={editPanel} aria-label="Room and item settings" data-lenis-prevent="" tabIndex={0} hidden={tool !== 'Edit'} className="space-y-2">
              <button type="button" className={ui.title} onClick={()=>setTool('Full plan')}>
                {item?'Edit item':'Room finishes'}<ChevronDown size={16} className="ml-auto"/>
              </button>
              {d.items.length > 0 && (
                <select
                  className={field}
                  aria-label="Select furniture"
                  value={item?.id || ''}
                  onChange={(e) => {
                    pick(e.target.value);
                    const piece = d.items.find((i) => i.id === e.target.value);
                    if (piece) select(piece.room);
                  }}
                >
                  <option value="">Select furniture ({d.items.length})</option>
                  {g.rooms.map((r) => (
                    <optgroup key={r.id} label={finish(r, d).name}>
                      {d.items
                        .filter((i) => i.room === r.id)
                        .map((i, k) => (
                          <option key={i.id} value={i.id}>
                            {k + 1}. {i.name}
                            {i.id.startsWith('symbol-') ? ' · detected' : ''}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              )}
              {item && <h3 className={label}>{item.name}</h3>}
              {item ? (
                <>
                  {three && <button type="button" className={moving ? dark : button} aria-pressed={moving}
                    onClick={() => movePiece(!moving)}>{moving ? 'Cancel move' : 'Move in 3D'}</button>}
                  <button className={button} onClick={() => pick('')}>
                    Room finishes
                  </button>
                  {Object.values(library)
                    .flat()
                    .some((p) => p[0] === item.name) && (
                    <img
                      className="h-28 w-full rounded-xl bg-white object-contain"
                      src={preview(item.name)}
                      alt={item.name + ' model preview'}
                    />
                  )}
                  {(item.asset === 'bed' || bedConcept(item.asset)) && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold">Restyle this bed</p>
                      <div className="grid grid-cols-2 gap-2">
                        {library['Lhasa Studio']
                          .filter((p) => bedConcept(p[4]))
                          .map((p) => (
                            <button
                              key={p[4]}
                              type="button"
                              className="rounded-lg bg-white p-1 text-xs aria-pressed:ring-2 aria-pressed:ring-purple-900"
                              aria-pressed={p[4] === item.asset}
                              onClick={() => applyStudio(p, undefined, item)}
                            >
                              <img
                                src={'/studio/' + concept(p[4])!.photo}
                                alt=""
                                className="aspect-square w-full rounded-md object-cover"
                              />
                              {p[0]}
                            </button>
                          ))}
                      </div>
                      <p className="text-xs">
                        Keeps the current footprint. Check headboard and window clearance.
                      </p>
                    </div>
                  )}
                  <label className="block">
                    Replace furniture
                    <select
                      className={field}
                      value=""
                      onChange={(e) => {
                        const preset = Object.values(library)
                          .flat()
                          .find((p) => p[0] === e.target.value);
                        if (!preset) return;
                        const [name, w, depth, h, asset] = preset;
                        if (bedConcept(asset) && (item.asset === 'bed' || bedConcept(item.asset)))
                          return applyStudio(preset, undefined, item);
                        change({
                          ...item,
                          name,
                          w,
                          d: depth,
                          h,
                          asset,
                          color: concept(asset)?.color ?? item.color,
                        });
                      }}
                    >
                      <option value="">Choose a piece</option>
                      {Object.entries(library).map(([category, presets]) => (
                        <optgroup label={category} key={category + term}>
                          {presets.map(([name, w, depth]) => (
                            <option key={name} value={name}>
                              {name} · {w} × {depth} m
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['w', 'd', 'h', 'angle'] as const).map((k, n) => (
                      <label key={k} className="block">
                        {['Width (m)', 'Depth (m)', 'Height (m)', 'Rotation (°)'][n]}
                        <input
                          key={item.id + item[k]}
                          className={field}
                          type="number"
                          step={n === 3 ? 15 : 0.01}
                          defaultValue={item[k]}
                          onBlur={(e) => {
                            change({ ...item, [k]: Number(e.target.value) });
                            e.target.value = String(item[k]);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.currentTarget.blur();
                            }
                          }}
                        />
                      </label>
                    ))}
                  </div>
                  <label className="flex justify-between">
                    Colour
                    <input
                      type="color"
                      value={item.color}
                      onChange={(e) => change({ ...item, color: e.target.value })}
                    />
                  </label>
                  <select
                    aria-label="Furniture material"
                    className={field}
                    value={item.material}
                    onChange={(e) => change({ ...item, material: e.target.value })}
                  >
                    {['Matte', 'Oak', 'Walnut', 'Marble', 'Linen', 'Brass', 'Gloss', 'Ceramic'].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <div className="flex flex-wrap gap-1">
                    <button
                      className={button}
                      onClick={() => change({ ...item, angle: (item.angle + 90) % 360 })}
                    >
                      Rotate 90°
                    </button>
                    <button className={button} onClick={() => place(item)}>
                      Duplicate
                    </button>
                    <button
                      className={button}
                      onClick={() => {
                        commit({ ...d, items: d.items.filter((i) => i.id !== id) });
                        pick('');
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    {s
                      ? 'Estimated area · ' + (room.area_px / s ** 2).toFixed(1) + ' m²'
                      : 'Scale unconfirmed'}
                  </p>
                  <input
                    aria-label="Room name"
                    className={field}
                    value={f.name}
                    onChange={(e) => style({ name: e.target.value })}
                  />
                  <select
                    aria-label="Theme"
                    className={field}
                    value={resolveResidentialTheme(f.theme)}
                    onChange={(e) => {
                      commit(applyStyle(d, g, e.target.value, roomId));
                    }}
                  >
                    {Object.keys(residential).map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  {(['wall', 'floor', 'ceiling'] as const).map((k) => (
                    <label className="flex justify-between capitalize" key={k}>
                      {k === 'floor' && floorFor(f.surface) ? 'Floor tint' : k}
                      <input type="color" value={f[k]} onChange={(e) => style({ [k]: e.target.value })} />
                    </label>
                  ))}
                  <select
                    aria-label="Wall finish"
                    className={field}
                    value={f.pattern}
                    onChange={(e) => style({ pattern: e.target.value })}
                  >
                    <option>Paint</option>
                    <option>Marble</option>
                    <option>Walnut</option>
                    <option>Striped wallpaper</option>
                    <option>Tiles</option>
                    <option>Plaster</option>
                    <option>Limewash</option>
                    <option>Panelled</option>
                    <option>Concrete</option>
                  </select>
                  <h4 className={label}>Flooring</h4>
                  <FloorPicker
                    room={f.name}
                    value={f.surface}
                    choose={(surface) =>
                      style({
                        surface,
                        floor: floorFor(surface) ? '#ffffff' : residential[resolveResidentialTheme(f.theme)].floor,
                      })
                    }
                  />
                  <label className="block">
                    Lighting
                    <input
                      className="w-full"
                      type="range"
                      min="0"
                      max="3"
                      step=".1"
                      value={f.light}
                      onChange={(e) => style({ light: +e.target.value })}
                    />
                  </label>
                  <div className="max-h-44 space-y-1 overflow-y-auto">
                    {d.items
                      .filter((i) => i.room === roomId)
                      .map((i) => (
                        <button
                          className="flex w-full items-center gap-2 rounded-lg bg-white px-2 py-1 text-left text-xs hover:bg-[#efe5da]"
                          key={i.id}
                          onClick={() => pick(i.id)}
                        >
                          {Object.values(library)
                            .flat()
                            .some((p) => p[0] === i.name) && (
                            <img className="h-9 w-9 object-contain" src={preview(i.name)} alt="" />
                          )}
                          {i.name}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </aside>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <small className="text-stone-600">Preview only · Edits reset when you leave.</small>
          <ResidentialStyles
            room={f.name}
            current={f.theme}
            apply={(theme, all) => {
              const before = appendSavedVersion(d, versions);
              commit(applyStyle(before, g, theme, all ? undefined : roomId));
              choose(0);
              show(true);
              say(theme + ' applied. Compare the before and after 3D plans below, or switch to the 2D plan.');
            }}
          />
            <span className="ml-auto text-xs text-stone-600" aria-live="polite">
              {three && moving ? 'Tap a clear spot on the floor to move the selected item.' : three ? 'Drag to rotate. Tap a room or item to edit.' : adjust ? 'Mark two points a known distance apart.' : ruler ? 'Choose two points to measure.' : pan ? 'Drag to pan. Turn Pan off to edit.' : 'Tap a room to edit. Drag furniture to move it.'}
            </span>
          </div>
          {!!versions.length && (
            <div className="flex flex-wrap gap-2">
              <select
                className={field + ' max-w-[220px]'}
                value={version}
                onChange={(e) => choose(+e.target.value)}
              >
                {versions.map((v, k) => (
                  <option key={k} value={k}>
                    {v.name} · {k ? 'Earlier ' + k : 'Latest'} · {v.items.length} pieces
                  </option>
                ))}
              </select>
              <button className={button} onClick={() => show(!compare)}>
                Compare edits
              </button>
              <button className={button} onClick={() => commit({ ...other, versions })}>
                Restore selected
              </button>
            </div>
          )}
          {compare && other && (
            <div className="grid grid-cols-2 gap-3">
              {[d, other].map((v, k) => (
                <div key={k}>
                  <strong>
                    {k ? 'Earlier' : 'Current'} · {v.name}
                  </strong>
                  <div
                    data-plan-preview=""
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                    onCopy={(e) => e.preventDefault()}
                    className="h-72"
                  >
                    {!!v.scale && <Scene g={g} d={v} />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
