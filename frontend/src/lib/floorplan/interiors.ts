import { residential } from './residential';
import type { Geometry, Pt, Room } from './types';
import { pointSegDist } from './vectorize';

export const library: Record<string, [string, number, number, number, string][]> = {
  Bedroom: [
    ['Single bed', 1, 2, 0.85, 'bed'],
    ['Double bed', 1.35, 2, 0.85, 'bed'],
    ['Queen bed', 1.52, 2, 0.9, 'bed'],
    ['King bed', 1.83, 2, 0.95, 'bed'],
    ['Wardrobe', 1.8, 0.6, 2.2, 'wardrobe'],
    ['Side table', 0.45, 0.4, 0.5, 'side-table'],
    ['Dressing table', 1, 0.5, 0.78, 'dining-table'],
    ['Study desk', 1.2, 0.6, 0.75, 'dining-table'],
    ['Chair', 0.5, 0.55, 0.9, 'chair'],
    ['Rug', 1.6, 2, 0.02, 'rug'],
    ['Curtains', 1.8, 0.12, 2.4, 'curtain'],
  ],
  Living: [
    ['Dining set', 2.2, 2.2, 0.9, 'round-dining'],
    ['Sofa', 2, 0.9, 0.86, 'sofa'],
    ['Sectional', 2.6, 1.6, 0.85, 'sectional'],
    ['Coffee table', 1, 0.6, 0.45, 'coffee-table'],
    ['TV unit', 1.8, 0.45, 0.55, 'tv-unit'],
    ['Accent chair', 0.8, 0.8, 0.9, 'chair'],
    ['Shelf', 1, 0.3, 1.8, 'shelf'],
    ['Floor lamp', 0.45, 0.45, 1.6, 'floor-lamp'],
    ['Plant', 0.55, 0.55, 1, 'plant'],
    ['Dining table', 1.6, 0.85, 0.75, 'dining-table'],
  ],
  Kitchen: [
    ['Cooktop cabinet', 1.2, 0.62, 0.91, 'cooktop'],
    ['Upper cabinet', 1, 0.35, 0.7, 'cabinet'],
    ['Lower cabinet', 1, 0.6, 0.85, 'cabinet'],
    ['Modular kitchen', 2.4, 0.65, 0.9, 'cabinet'],
    ['Countertop', 1.8, 0.65, 0.06, 'top'],
    ['Island', 1.6, 0.85, 0.9, 'cabinet'],
    ['Backsplash', 1.8, 0.04, 0.6, 'tile'],
  ],
  Bathroom: [
    ['Toilet', 0.41, 0.72, 0.78, 'toilet'],
    ['Bathtub', 1.65, 0.75, 0.58, 'tub'],
    ['Vanity', 1, 0.52, 0.8, 'cabinet'],
    ['Washbasin', 0.6, 0.45, 0.2, 'basin'],
    ['Mirror', 0.65, 0.04, 0.85, 'mirror'],
    ['Storage cabinet', 0.6, 0.42, 1.6, 'cabinet'],
    ['Wall tiles', 1, 0.04, 2, 'tile'],
    ['Towel rail', 0.6, 0.08, 0.05, 'rail'],
  ],
  'Lhasa Studio': [
    ['Arc TV & study', 2.85, 0.62, 2.48, 'studio-arc'],
    ['Sage curve bed', 1.8, 2.12, 2.48, 'studio-sage'],
    ['Latte wardrobe & desk', 2.75, 0.62, 2.48, 'studio-latte'],
    ['Dune wave bed', 1.8, 2.12, 2.48, 'studio-dune'],
    ['Modern cream sofa',2.34,1,.94,'studio-cream'],
    ['Sage upholstered bed',1.85,2.18,1.55,'studio-channel'],
    ['Warm oak bed',2.32,2.2,2.1,'studio-glow'],
  ],
};
export const themes: Record<string, string[]> = {
  ...Object.fromEntries(Object.entries(residential).map(([name, p]) => [name, [p.wall, p.floor, p.accent]])),
  'Warm Neutral': ['#efe4d4', '#c3a785', '#946949'],
  'Modern Minimalist': ['#faf9f6', '#dbd8d2', '#706e68'],
  'Luxury Contemporary': ['#d8cec1', '#948779', '#49413c'],
  'Modern Indian': ['#f4dfbf', '#b98858', '#a34e31'],
  'Classic Luxury': ['#ede2cb', '#ad855c', '#614330'],
  'Industrial Modern': ['#b1aea8', '#767571', '#383739'],
};
export type Item = {
  /** Temporary scanner evidence, stripped before saving. */
  evidence?: 'strong' | 'review' | 'check';
  id: string;
  room: number;
  name: string;
  asset: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  angle: number;
  color: string;
  material: string;
  /** Theme wood finish used by built-in furniture while color remains the upholstery/primary finish. */
  woodColor?: string;
  /** Resolved interior style used to select compatible built-in furnishing details. */
  themeStyle?: string;
};
export type Finish = {
  name: string;
  wall: string;
  floor: string;
  ceiling: string;
  light: number;
  pattern: string;
  surface: string;
  theme: string;
  wallTrim?: string;
};
export type Design = {
  scale: number;
  items: Item[];
  finishes: Record<number, Finish>;
  name: string;
  reference?: Pt[];
  source?: 'drawing' | 'preview' | 'manual';
};
export const initial: Design = { scale: 0, items: [], finishes: {}, name: 'My interior' };
export function finish(room: Room, d: Design): Finish {
  return (
    d.finishes[room.id] ?? {
      name: room.label === 'room' ? 'Room ' + (room.id + 1) : room.label,
      wall: residential['Modern Contemporary'].wall,
      floor: residential['Modern Contemporary'].floor,
      ceiling: residential['Modern Contemporary'].ceiling,
      light: residential['Modern Contemporary'].light,
      pattern: residential['Modern Contemporary'].wallFinish,
      surface: residential['Modern Contemporary'].surface,
      theme: 'Modern Contemporary',
    }
  );
}
export function corners(i: Item, s: number): Pt[] {
  const a = (i.angle * Math.PI) / 180,
    c = Math.cos(a),
    b = Math.sin(a);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, y]) => [
    i.x + (s * (x * i.w * c - y * i.d * b)) / 2,
    i.y + (s * (x * i.w * b + y * i.d * c)) / 2,
  ]);
}
export function inside([x, y]: Pt, p: Pt[]) {
  let yes = false;
  p.forEach(([a, b], j) => {
    const [c, d] = p[(j + 1) % p.length];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes;
  });
  return yes;
}
function crosses(a: Pt, b: Pt, c: Pt, d: Pt) {
  const side = ([x, y]: Pt, [u, v]: Pt, [l, m]: Pt) => (u - x) * (m - y) - (v - y) * (l - x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
export function fits(i: Item, s: number, g: Geometry) {
  const r = g.rooms.find((r) => r.id === i.room);
  if (
    !r ||
    !Number.isFinite(s) ||
    s <= 0 ||
    ![i.x, i.y, i.angle].every(Number.isFinite) ||
    ![i.w, i.d, i.h].every((x) => x >= 0.02 && x <= 6)
  )
    return false;
  const box = corners(i, s);
  function blocked(p: Pt[], gap = 0) {
    return p.some((a, j) => {
      const b = p[(j + 1) % p.length];
      return (
        inside(a, box) ||
        box.some((c, k) => {
          const d = box[(k + 1) % 4];
          return crosses(a, b, c, d) || pointSegDist(a, c, d) <= gap || pointSegDist(c, a, b) <= gap;
        })
      );
    });
  }
  return (
    box.every((c) => inside(c, r.polygon)) &&
    !blocked(r.polygon) &&
    !r.holes.some((p) => inside(box[0], p) || blocked(p)) &&
    !g.openings.some(
      (o) => inside(box[0], o.polygon) || blocked(o.polygon, o.kind === 'door' ? o.width * 0.55 : 0.05 * s),
    ) &&
    !g.walls.some((w) => blocked([w.p1, w.p2], w.thickness / 2))
  );
}
export function measured(g: Geometry, d: Design) {
  return {
    ...g,
    px_per_meter: d.scale || null,
    rooms: g.rooms.map((r) => {
      const span = (k: number) => {
        const v = r.polygon.map((p) => p[k]);
        return d.scale ? (Math.max(...v) - Math.min(...v)) / d.scale : null;
      };
      return {
        ...r,
        label: finish(r, d).name,
        width_m: span(0),
        length_m: span(1),
        area_m2: d.scale ? r.area_px / d.scale ** 2 : null,
        measurementConfirmed: d.reference?.length === 2,
      };
    }),
  };
}

// Separating axes of two rotated footprints. A shared edge is allowed.
export function collision(item: Item, items: Item[], scale: number) {
  const box = corners(item, scale);
  return items.find((other) => {
    if (item.id === other.id || (item.asset === 'rug') !== (other.asset === 'rug')) return false;
    const second = corners(other, scale);
    return [item, other].every((piece) => {
      const theta = (piece.angle * Math.PI) / 180;
      return [theta, theta + Math.PI / 2].every((a) => {
        const nx = Math.cos(a),
          ny = Math.sin(a);
        const project = ([x, y]: Pt) => nx * x + ny * y;
        const p = box.map(project),
          q = second.map(project);
        return (
          Math.min(Math.max(...p), Math.max(...q)) - Math.max(Math.min(...p), Math.min(...q)) > scale * 1e-6
        );
      });
    });
  });
}

export function nearWall(item: Item, g: Geometry, s: number, items: Item[]) {
  const room = g.rooms.find((r) => r.id === item.room);
  if (!room || !s) return item;
  const box = corners(item, s);
  const options: { distance: number; piece: Item }[] = [];
  function edge([x, y]: Pt, [a, b]: Pt, thickness: number) {
    const length = Math.hypot(a - x, b - y);
    if (length < 0.25 * s) return;
    const nx = (y - b) / length,
      ny = (a - x) / length;
    const along = (item.x - x) * ny - (item.y - y) * nx;
    if (along < 0 || along > length) return;
    const gap = (item.x - x) * nx + (item.y - y) * ny;
    const extent = Math.max(...box.map(([u, v]) => Math.abs((u - item.x) * nx + (v - item.y) * ny)));
    const shift = Math.sign(gap) * (extent + thickness / 2 + 0.015 * s) - gap;
    if (Math.abs(shift) > 0.14 * s) return;
    options.push({
      distance: Math.abs(shift),
      piece: { ...item, x: item.x + nx * shift, y: item.y + ny * shift },
    });
  }
  room.polygon.forEach((p, k) => edge(p, room.polygon[(k + 1) % room.polygon.length], 0));
  g.walls.forEach((w) => edge(w.p1, w.p2, w.thickness));
  return (
    options
      .sort((a, b) => a.distance - b.distance)
      .find(({ piece }) => fits(piece, s, g) && !collision(piece, items, s))?.piece || item
  );
}

// Try both sides of each room edge because uploaded polygons can wind either way.
export function studioPosition(i: Item, g: Geometry, s: number, items: Item[], at?: Pt) {
  const r = g.rooms.find((r) => r.id === i.room);
  if (!r || !Number.isFinite(s) || s <= 0) return;
  const options: { piece: Item; distance: number }[] = [];
  for (let k = 0; k < r.polygon.length; k++) {
    const [x, y] = r.polygon[k],
      [u, v] = r.polygon[(k + 1) % r.polygon.length];
    const len = Math.hypot(u - x, v - y);
    if (len < i.w * s * 0.52) continue;
    const a = Math.atan2(v - y, u - x);
    for (const side of [1, -1]) {
      const angle = (Math.round((a * 180) / Math.PI) + (side < 0 ? 180 : 0) + 360) % 360;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const steps = Math.min(60, Math.max(2, Math.ceil(len / (s * 0.12))));
      for (let j = 0; j <= steps; j++) {
        const t = (len * j) / steps;
        for (const gap of [0.035, 0.12, 0.2]) {
          const inset = (i.d / 2 + gap) * s * side;
          const piece = { ...i, angle, x: x + t * dx - inset * dy, y: y + t * dy + inset * dx };
          const distance = at
            ? Math.hypot(piece.x - at[0], piece.y - at[1]) / s
            : gap + Math.abs(j / steps - 0.5) * 0.25;
          options.push({ piece, distance });
        }
      }
    }
  }
  return options
    .sort((a, b) => a.distance - b.distance)
    .find(({ piece }) => fits(piece, s, g) && !collision(piece, items, s))?.piece;
}
