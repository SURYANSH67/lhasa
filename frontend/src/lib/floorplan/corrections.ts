import clipping, {type Polygon} from 'polygon-clipping';
const {intersection, union}=clipping;
import type { Pt, Geometry, Room, Wall, Opening } from './types';
import { inside } from './interiors';
export const distance = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const nextId = (rows: { id: number }[]) => Math.max(-1, ...rows.map((r) => r.id)) + 1;
export const box = ([x, y]: Pt, [u, v]: Pt): Pt[] => [
  [x, y],
  [u, y],
  [u, v],
  [x, v],
];
const shape = (r: Room) => [r.polygon, ...r.holes];
function area(p: Pt[]) {
  return (
    Math.abs(
      p.reduce((s, [x, y], i) => {
        const [u, v] = p[(i + 1) % p.length];
        return s + x * v - y * u;
      }, 0),
    ) / 2
  );
}
function room(g: Geometry, id: number, label: string, poly: Polygon): Room {
  const [polygon, ...holes] = poly.map((p) => (distance(p[0], p[p.length - 1]) < 1e-6 ? p.slice(0, -1) : p));
  const size = area(polygon) - holes.reduce((s, h) => s + area(h), 0);
  if (size < g.width * g.height * 0.00015 || polygon.length < 3)
    throw Error('This space is too small. Choose points farther apart.');
  let x = 0,
    y = 0,
    total = 0;
  for (const [index, ring] of Array.from([polygon, ...holes].entries())) {
    let sx = 0,
      sy = 0,
      sum = 0;
    ring.forEach(([a, b], i) => {
      const [c, d] = ring[(i + 1) % ring.length],
        cross = a * d - c * b;
      sx += (a + c) * cross;
      sy += (b + d) * cross;
      sum += cross;
    });
    if (!sum) throw Error('Invalid outline.');
    const weight = (index ? -1 : 1) * Math.abs(sum);
    x += (sx * weight) / (3 * sum);
    y += (sy * weight) / (3 * sum);
    total += weight;
  }
  return {
    id,
    label,
    polygon,
    holes,
    centroid: [x / total, y / total],
    area_px: size,
    area_m2: g.px_per_meter ? size / g.px_per_meter ** 2 : null,
  };
}
export function replaceRooms(g: Geometry, remove: number[], add: Room[]) {
  const others = g.rooms.filter((r) => !remove.includes(r.id));
  for (const r of add)
    for (const other of others) {
      const overlap = intersection(shape(r), shape(other)).reduce((s, [p]) => s + area(p), 0);
      if (overlap > 1)
        throw Error('This outline overlaps another room. Adjust or remove that outline first.');
    }
  return { ...g, rooms: [...others, ...add].sort((a, b) => a.id - b.id) };
}
export function drawRoom(g: Geometry, points: Pt[], label: string, old?: Room) {
  if (points.length < 3) throw Error('Mark at least three corners.');
  const polygons = union([points]);
  if (polygons.length !== 1 || polygons[0].length !== 1 || Math.abs(area(polygons[0][0]) - area(points)) > 1)
    throw Error('Trace around the room without crossing lines.');
  return replaceRooms(g, old ? [old.id] : [], [
    room(g, old?.id ?? nextId(g.rooms), label || 'room', polygons[0]),
  ]);
}
export function split(g: Geometry, r: Room, p: Pt, vertical: boolean) {
  if (!inside(p, r.polygon) || r.holes.some((h) => inside(p, h)))
    throw Error('Tap inside the selected room.');
  const [x, y] = p;
  const halves = [
    box([0, 0], vertical ? [x, g.height] : [g.width, y]),
    box(vertical ? [x, 0] : [0, y], [g.width, g.height]),
  ];
  const parts = halves.map((half, i) => {
    const result = intersection(shape(r), [half]);
    if (result.length !== 1) throw Error('That cut makes more than two spaces. Try another position.');
    return room(g, i ? nextId(g.rooms) : r.id, i ? 'room' : r.label, result[0]);
  });
  return replaceRooms(g, [r.id], parts);
}
export function merge(g: Geometry, a: Room, b: Room) {
  if (a.id === b.id) throw Error('Choose another room.');
  let result = union(shape(a), shape(b));
  // Bridge a narrow wall gap only where parallel boundary segments face each other.
  if (result.length > 1) {
    let bridge: Pt[] | undefined,
      best = 0;
    for (const axis of [0, 1]) {
      const along = 1 - axis;
      for (const [i, p] of Array.from(a.polygon.entries()))
        for (const [j, q] of Array.from(b.polygon.entries())) {
          const u = a.polygon[(i + 1) % a.polygon.length],
            v = b.polygon[(j + 1) % b.polygon.length];
          const gap = Math.abs(p[axis] - q[axis]);
          if (p[axis] !== u[axis] || q[axis] !== v[axis] || gap > Math.max(g.width, g.height) * 0.035)
            continue;
          const lo = Math.max(Math.min(p[along], u[along]), Math.min(q[along], v[along]));
          const hi = Math.min(Math.max(p[along], u[along]), Math.max(q[along], v[along]));
          if (hi - lo <= Math.max(best, gap)) continue;
          best = hi - lo;
          bridge = axis ? box([lo, p[1]], [hi, q[1]]) : box([p[0], lo], [q[0], hi]);
        }
    }
    if (bridge) result = union(shape(a), shape(b), [bridge]);
  }
  if (result.length !== 1) throw Error('These outlines do not share an edge. Redraw the boundary first.');
  return replaceRooms(g, [a.id, b.id], [room(g, a.id, a.label, result[0])]);
}
function basis(w: Wall) {
  const length = distance(w.p1, w.p2);
  if (length < 1) throw Error('Wall is too short.');
  const dx = (w.p2[0] - w.p1[0]) / length,
    dy = (w.p2[1] - w.p1[1]) / length;
  const project = ([x, y]: Pt) => (x - w.p1[0]) * dx + (y - w.p1[1]) * dy;
  const point = (t: number, n = 0): Pt => [w.p1[0] + t * dx - n * dy, w.p1[1] + t * dy + n * dx];
  return { length, project, point, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}
export function opening(g: Geometry, w: Wall, a: Pt, b: Pt, kind: Opening['kind'], id = nextId(g.openings)) {
  const { length, project, point, angle } = basis(w);
  const [l, r] = [project(a), project(b)].sort((x, y) => x - y);
  const d = w.thickness / 2;
  if (l < -0.01 || r > length + 0.01 || r - l < Math.max(2, length * 0.01))
    throw Error('Choose two different points within this wall.');
  if (
    g.openings.some(
      (o) =>
        o.wall_id === w.id &&
        o.id !== id &&
        Math.abs(project(o.center) - (l + r) / 2) < (o.width + r - l) / 2 - 0.01,
    )
  )
    throw Error('Another opening occupies that space.');
  const op: Opening = {
    id,
    kind,
    wall_id: w.id,
    center: point((l + r) / 2),
    width: r - l,
    depth: 2 * d,
    angle,
    polygon: [point(l, -d), point(r, -d), point(r, d), point(l, d)],
  };
  return { ...g, openings: [...g.openings.filter((o) => o.id !== id), op] };
}
export function wall(g: Geometry, p1: Pt, p2: Pt, old?: Wall) {
  const thickness = old?.thickness || Number(g.meta.wall_thickness_px) || Math.max(g.width, g.height) * 0.01;
  const w: Wall = { id: old?.id ?? nextId(g.walls), p1, p2, thickness, exterior: old?.exterior ?? false };
  const { length, point } = basis(w);
  if (length < thickness) throw Error('Choose a longer wall.');
  let next = {
    ...g,
    walls: [...g.walls.filter((v) => v.id !== w.id), w],
    openings: g.openings.filter((o) => o.wall_id !== w.id),
  };
  if (old) {
    const before = basis(old);
    for (const o of g.openings.filter((o) => o.wall_id === old.id)) {
      const t = (before.project(o.center) / before.length) * length;
      next = opening(next, w, point(t - o.width / 2), point(t + o.width / 2), o.kind, o.id);
    }
  }
  return next;
}
