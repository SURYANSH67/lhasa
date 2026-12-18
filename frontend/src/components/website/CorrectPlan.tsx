'use client';
import { useEffect, useRef, useState } from 'react';
import type { Geometry, Pt } from '@/lib/floorplan/types';
import { drawRoom, merge, split, opening, wall, distance } from '@/lib/floorplan/corrections';
import { metres } from '@/lib/floorplan/scale';

const tools = ['Rooms', 'Walls', 'Openings', 'Scale'] as const;
const hints: Record<string, string> = {
  trace: 'Tap the corners in order, then finish the outline.',
  redraw: 'Trace the replacement corners in order, then finish.',
  horizontal: 'Tap inside the room at the height of the dividing line.',
  vertical: 'Tap inside the room where the vertical cut belongs.',
  merge: 'Select the adjoining room. Remove physical partitions separately.',
  add: 'Tap the start and end of the new wall.',
  move: 'Choose two new endpoints in the original order. Openings move with the wall.',
  door: 'Tap both ends of the doorway along the highlighted wall.',
  window: 'Tap both ends of the window along the highlighted wall.',
  scale: 'Enter a known length, then tap its two endpoints on the drawing.',
};
const points = (ps: Pt[]) => ps.map((p) => p.join(',')).join(' ');
export default function CorrectPlan({
  geometry,
  url,
  save,
  close,
}: {
  geometry: Geometry;
  url: string;
  save: (g: Geometry) => Promise<void>;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [past, history] = useState<Geometry[]>([]),
    [g, set] = useState(geometry),
    [future, ahead] = useState<Geometry[]>([]);
  const [tab, view] = useState<(typeof tools)[number]>('Rooms'),
    [action, act] = useState(''),
    [marks, mark] = useState<Pt[]>([]);
  const [id, pick] = useState(-1),
    [name, rename] = useState(''),
    [length, measure] = useState(''),
    [zoom, magnify] = useState(1);
  const [original, compare] = useState(false),
    [error, say] = useState(''),
    [busy, wait] = useState(false);
  const room = g.rooms.find((r) => r.id === id),
    line = g.walls.find((r) => r.id === id),
    op = g.openings.find((r) => r.id === id);
  const unit = Math.max(g.width, g.height) / 500;
  useEffect(() => {
    const el = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  function cancel() {
    if (!busy && ((!past.length && !marks.length) || confirm('Discard these unsaved corrections?'))) close();
  }
  function mode(v = '') {
    act(v);
    mark([]);
    say('');
    compare(false);
  }
  function reset() {
    mode(tab === 'Scale' ? 'scale' : '');
    pick(-1);
    rename('');
  }
  function commit(next: Geometry) {
    history([...past.slice(-49), g]);
    set(next);
    ahead([]);
    reset();
  }
  function attempt(fn: () => Geometry) {
    try {
      commit(fn());
    } catch (e) {
      say(e instanceof Error ? e.message : 'Check this edit.');
      if (!['trace', 'redraw'].includes(action)) mark([]);
    }
  }
  function choose(i: number) {
    if (action === 'merge' && room) {
      attempt(() =>
        merge(
          g,
          room,
          g.rooms.find((r) => r.id === i)!,
        ),
      );
      return;
    }
    pick(i);
    say('');
    rename(g.rooms.find((r) => r.id === i)?.label || '');
  }
  function tap(p: Pt) {
    if (!action || original || action === 'merge') return;
    if (action === 'vertical' || action === 'horizontal') {
      if (room) attempt(() => split(g, room, p, action === 'vertical'));
      return;
    }
    if (!marks.length || action === 'trace' || action === 'redraw') {
      mark([...marks, p]);
      return;
    }
    const a = marks[0];
    attempt(() => {
      if (action === 'scale') {
        const m = metres(length);
        if (!Number.isFinite(m) || m < 0.01 || m > 10000 || distance(a, p) < unit * 8)
          throw Error('Enter a length such as 3 m or 10 ft and choose two distinct points.');
        const scale = distance(a, p) / m;
        return {
          ...g,
          px_per_meter: scale,
          meta: { ...g.meta, reference: [a, p] },
          rooms: g.rooms.map((r) => ({ ...r, area_m2: r.area_px / scale ** 2 })),
        };
      }
      if (action === 'add' || action === 'move') return wall(g, a, p, action === 'move' ? line : undefined);
      const host = tab === 'Walls' ? line : g.walls.find((w) => w.id === op?.wall_id);
      if (!host) throw Error('Select a wall first.');
      return opening(
        g,
        host,
        a,
        p,
        action === 'door' ? 'door' : 'window',
        tab === 'Openings' ? op?.id : undefined,
      );
    });
  }
  const list = tab === 'Rooms' ? g.rooms : tab === 'Walls' ? g.walls : tab === 'Openings' ? g.openings : [];
  const hostId = tab === 'Walls' ? id : tab === 'Openings' ? op?.wall_id : null;
  const draw = ['trace', 'redraw'].includes(action);
  return (
    <dialog
      ref={dialog}
      aria-label="Correct floor plan"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
      className="fixed inset-0 m-auto h-[96dvh] max-h-none w-[96vw] max-w-[1500px] rounded-2xl p-0 text-sm text-[#38213c] backdrop:bg-black/50"
    >
      <fieldset
        disabled={busy}
        className="flex h-full min-w-0 flex-col [&_button]:min-h-10 [&_button]:rounded-xl [&_button]:border [&_button]:px-3 [&_button:disabled]:opacity-40 [&_button:hover]:border-purple-700 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:p-2"
      >
        <header className="flex flex-wrap items-center gap-1 border-b p-2">
          <strong className="mr-auto px-2">Correct floor plan</strong>
          <button
            type="button"
            disabled={!past.length}
            onClick={() => {
              ahead([g, ...future]);
              set(past[past.length - 1]);
              history(past.slice(0, -1));
              reset();
            }}
          >
            Undo
          </button>
          <button
            type="button"
            disabled={!future.length}
            onClick={() => {
              history([...past, g]);
              set(future[0]);
              ahead(future.slice(1));
              reset();
            }}
          >
            Redo
          </button>
          <button type="button" onClick={cancel}>
            Close
          </button>
        </header>
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,36%)] md:grid-cols-[1fr_310px] md:grid-rows-1">
          <div className="flex min-h-0 min-w-0 flex-col bg-[#f4f0eb]">
            <div className="flex flex-wrap items-center justify-center gap-1 p-1">
              <button type="button" onClick={() => compare(!original)}>
                {original ? 'Show edits' : 'Original only'}
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                disabled={zoom <= 1}
                onClick={() => magnify(zoom - 0.5)}
              >
                −
              </button>
              <button type="button" onClick={() => magnify(1)}>
                Fit {zoom * 100}%
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                disabled={zoom >= 5}
                onClick={() => magnify(zoom + 0.5)}
              >
                +
              </button>
            </div>
            <div
              className="min-h-0 flex-1 overflow-auto overscroll-contain"
              style={{ containerType: 'size' }}
            >
              <div
                className="flex items-center justify-center"
                style={{ width: zoom * 100 + '%', height: zoom * 100 + '%' }}
              >
                <svg
                  aria-label="Correction drawing"
                  viewBox={`0 0 ${g.width} ${g.height}`}
                  className="shrink-0 select-none bg-white"
                  style={{
                    width: `min(${zoom * 100}cqw,${(zoom * 100 * g.width) / g.height}cqh)`,
                    cursor: action ? 'crosshair' : 'pointer',
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => {
                    const target = (e.target as SVGElement).dataset.index;
                    if (original) return;
                    if (target != null && (!action || action === 'merge')) return choose(Number(target));
                    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                      e.currentTarget.getScreenCTM()!.inverse(),
                    );
                    tap([pt.x, pt.y]);
                  }}
                >
                  <image href={url} width={g.width} height={g.height} preserveAspectRatio="none" />
                  {!original && (
                    <>
                      {tab === 'Rooms' &&
                        g.rooms.map((r) => (
                          <path
                            key={r.id}
                            data-index={r.id}
                            d={[r.polygon, ...r.holes].map((ps) => 'M' + points(ps) + 'Z').join('')}
                            fillRule="evenodd"
                            stroke={id === r.id ? '#671361' : '#996443'}
                            strokeWidth={unit}
                            fill="#741568"
                            fillOpacity={id === r.id ? 0.25 : 0.04}
                          />
                        ))}
                      {(tab === 'Walls' || tab === 'Openings') &&
                        g.walls.map((w) => (
                          <g key={w.id}>
                            <line
                              x1={w.p1[0]}
                              y1={w.p1[1]}
                              x2={w.p2[0]}
                              y2={w.p2[1]}
                              stroke={hostId === w.id ? '#821675' : '#594e46'}
                              strokeWidth={hostId === w.id ? unit * 4 : unit * 2}
                              opacity=".8"
                            />
                            {tab === 'Walls' && (
                              <line
                                data-index={w.id}
                                x1={w.p1[0]}
                                y1={w.p1[1]}
                                x2={w.p2[0]}
                                y2={w.p2[1]}
                                stroke="transparent"
                                strokeWidth={unit * 10}
                              />
                            )}
                          </g>
                        ))}
                      {(tab === 'Walls' || tab === 'Openings') &&
                        g.openings.map((o) => (
                          <polygon
                            key={o.id}
                            data-index={o.id}
                            points={points(o.polygon)}
                            pointerEvents={tab === 'Walls' ? 'none' : 'auto'}
                            stroke={id === o.id && tab === 'Openings' ? '#701669' : 'white'}
                            strokeWidth={unit * 2}
                            fill={o.kind === 'door' ? '#d67b38' : '#29889a'}
                          />
                        ))}
                      {marks.length > 0 && (
                        <polyline
                          points={points(marks)}
                          fill="none"
                          stroke="#6b135b"
                          strokeWidth={unit * 2}
                        />
                      )}
                      {marks.map(([x, y], i) => (
                        <circle key={i} cx={x} cy={y} r={unit * 3} fill="#691165" />
                      ))}
                    </>
                  )}
                </svg>
              </div>
            </div>
          </div>
          <aside className="min-h-0 space-y-3 overflow-auto p-3">
            <div className="flex flex-wrap gap-1">
              {tools.map((t) => (
                <button
                  type="button"
                  key={t}
                  className={tab === t ? 'bg-[#591660] text-white' : ''}
                  onClick={() => {
                    reset();
                    view(t);
                    if (t === 'Scale') mode('scale');
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab !== 'Scale' && !action && (
              <select
                className="w-full rounded-lg border p-2"
                aria-label="Selected feature"
                value={id}
                onChange={(e) => choose(+e.target.value)}
              >
                <option value={-1}>Select on drawing or here</option>
                {list.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id + 1} · {'label' in v ? v.label : 'kind' in v ? v.kind : 'Wall'}
                  </option>
                ))}
              </select>
            )}
            <p className="text-xs leading-5">
              {original
                ? 'Switch back to edit.'
                : action
                  ? hints[action]
                  : tab === 'Rooms'
                    ? 'Room outlines define Vastu zones. Edit physical partitions under Walls.'
                    : tab === 'Walls'
                      ? 'Select a line to change it or add a door or window. Deleting a wall removes its openings.'
                      : 'Select a door or window. Add new ones under Walls.'}
            </p>
            {tab === 'Rooms' && room?.area_m2 != null && (
              <p className="font-medium">Floor area · {room.area_m2.toFixed(2)} m²</p>
            )}
            {tab === 'Walls' && line && g.px_per_meter && (
              <p>Wall length · {(distance(line.p1, line.p2) / g.px_per_meter).toFixed(2)} m</p>
            )}
            {tab === 'Openings' && op && g.px_per_meter && (
              <p>Opening width · {(op.width / g.px_per_meter).toFixed(2)} m</p>
            )}
            <div className="flex flex-wrap gap-2">
              {tab === 'Scale' && (
                <label>
                  Known distance
                  <input
                    value={length}
                    onChange={(e) => measure(e.target.value)}
                    placeholder="3 m or 10 ft"
                  />
                </label>
              )}
              {tab === 'Rooms' && (!action || draw) && (
                <>
                  <input
                    aria-label="Room name"
                    placeholder="Room name"
                    value={name}
                    maxLength={60}
                    onChange={(e) => rename(e.target.value)}
                  />
                  {draw ? (
                    <>
                      <button type="button" onClick={() => mark(marks.slice(0, -1))}>
                        Back one point
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          attempt(() =>
                            drawRoom(g, marks, name.trim(), action === 'redraw' ? room : undefined),
                          )
                        }
                      >
                        Finish outline
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          rename('');
                          mode('trace');
                        }}
                      >
                        Add room
                      </button>
                      {room && (
                        <>
                          <button
                            type="button"
                            disabled={!name.trim()}
                            onClick={() =>
                              commit({
                                ...g,
                                rooms: g.rooms.map((r) => (r === room ? { ...r, label: name.trim() } : r)),
                              })
                            }
                          >
                            Rename
                          </button>
                          <button type="button" onClick={() => mode('redraw')}>
                            Redraw
                          </button>
                          <button type="button" onClick={() => mode('vertical')}>
                            Split vertically
                          </button>
                          <button type="button" onClick={() => mode('horizontal')}>
                            Split horizontally
                          </button>
                          <button type="button" onClick={() => mode('merge')}>
                            Merge rooms
                          </button>
                          <button
                            type="button"
                            onClick={() => commit({ ...g, rooms: g.rooms.filter((r) => r !== room) })}
                          >
                            Remove room
                          </button>
                        </>
                      )}
                    </>
                  )}
                </>
              )}
              {tab === 'Walls' && !action && (
                <>
                  <button type="button" onClick={() => mode('add')}>
                    Add wall
                  </button>
                  {line && (
                    <>
                      <button type="button" onClick={() => mode('move')}>
                        Reposition wall
                      </button>
                      <button type="button" onClick={() => mode('door')}>
                        Add door
                      </button>
                      <button type="button" onClick={() => mode('window')}>
                        Add window
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commit({
                            ...g,
                            walls: g.walls.filter((w) => w !== line),
                            openings: g.openings.filter((o) => o.wall_id !== id),
                          })
                        }
                      >
                        Delete wall
                      </button>
                    </>
                  )}
                </>
              )}
              {tab === 'Openings' && op && !action && (
                <>
                  <button type="button" onClick={() => mode(op.kind)}>
                    Resize or move
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      commit({
                        ...g,
                        openings: g.openings.map((o) =>
                          o === op ? { ...o, kind: o.kind === 'door' ? 'window' : 'door' } : o,
                        ),
                      })
                    }
                  >
                    Change to {op.kind === 'door' ? 'window' : 'door'}
                  </button>
                  <button
                    type="button"
                    onClick={() => commit({ ...g, openings: g.openings.filter((o) => o !== op) })}
                  >
                    Remove opening
                  </button>
                </>
              )}
              {action && (
                <button
                  type="button"
                  onClick={() => {
                    mode();
                    if (tab === 'Scale') mode('scale');
                  }}
                >
                  Reset points
                </button>
              )}
            </div>
            <p className="text-xs leading-5 text-stone-600">
              {g.rooms.length} spaces · {g.walls.length} walls · {g.openings.length} openings. Saves a new
              layout on this device. Existing furniture and versions stay in the original project.
            </p>
          </aside>
        </div>
        <footer className="flex flex-wrap items-center justify-end gap-2 border-t p-2">
          <span role="status" className="mr-auto text-xs text-[#8b392a]">
            {error ||
              (!g.rooms.length
                ? 'Add at least one room.'
                : marks.length
                  ? marks.length + ' points marked'
                  : g.px_per_meter
                    ? 'Scale set'
                    : 'Lhasa Interiors · Review before saving')}
          </span>
          <button
            type="button"
            className="bg-[#591660] text-white"
            disabled={!past.length || !g.rooms.length || !!marks.length}
            onClick={async () => {
              wait(true);
              try {
                await save(g);
              } catch {
                say('Could not save this copy. Check browser storage and retry.');
                wait(false);
              }
            }}
          >
            Save corrected copy
          </button>
        </footer>
      </fieldset>
    </dialog>
  );
}
