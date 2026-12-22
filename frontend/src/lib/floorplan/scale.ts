import type { Geometry, Room } from './types';
import { inside } from './interiors';

export function metres(value: string) {
  const t = value.trim().toLowerCase().replace(/[′’]/g, "'").replace(/[″”]/g, '"').replace(/\s+/g, '');
  const metric = t.match(/^(\d+(?:\.\d+)?)(mm|cm|m)$/);
  if (metric) return Number(metric[1]) / (metric[2] === 'mm' ? 1000 : metric[2] === 'cm' ? 100 : 1);
  const feet = t.match(/^(\d+(?:\.\d+)?)(?:ft|'|-)-?(?:(\d+(?:\.\d+)?)(?:in|")?)?$/);
  if (feet && Number(feet[2] || 0) < 12) return Number(feet[1]) * 0.3048 + Number(feet[2] || 0) * 0.0254;
  return 0;
}

// Display only one unambiguous dimension pair located within the actual room.
export function printedSize(g: Geometry, room: Room) {
  const pairs = (g.dimensions || []).filter(({position, text}) =>
    /[x×]/i.test(text) && inside(position, room.polygon) &&
    !room.holes.some(hole => inside(position, hole)));
  if (pairs.length !== 1) return;
  const parts = pairs[0].text.split(/[x×]/i).map(value => value.trim());
  if (parts.length !== 2 || !parts.every(value => /[′’'a-z]/i.test(value) && metres(value) > 0)) return;
  return parts;
}

export function previewScale(g: Geometry) {
  const endpoints = g.walls.flatMap((w) => [w.p1, w.p2].map((p) => ({ p, r: w.thickness / 2 })));
  const bounds = [0, 1].map((k) => {
    const lo = Math.min(...endpoints.map(({ p, r }) => p[k] - r));
    const hi = Math.max(...endpoints.map(({ p, r }) => p[k] + r));
    return { lo, hi, mid: (hi + lo) / 2, span: hi - lo };
  });
  // Only use centred dimensions outside the drawing. Cross-check both axes when OCR lost unit marks.
  const candidates: number[][] = [[], []];
  for (const { position, text } of g.dimensions || []) {
    const length = metres(text.replace(/^\s*-/, ''));
    if (!length || length < 2 || length > 150 || !endpoints.length) continue;
    for (const k of [0, 1]) {
      const axis = bounds[k],
        other = bounds[1 - k];
      if (
        Math.abs(position[k] - axis.mid) < axis.span * 0.08 &&
        (position[1 - k] < other.lo || position[1 - k] > other.hi)
      )
        candidates[k].push(axis.span / length);
    }
  }
  const [a, b] = candidates;
  if (a.length === 1 && b.length === 1 && Math.abs(a[0] / b[0] - 1) < 0.08)
    return { scale: (a[0] + b[0]) / 2, source: 'drawing' as const };
  // Infer scale only when both axes agree in at least two distinct rectangular rooms.
  const estimates: number[] = [];
  for (const room of g.rooms) {
    if (room.holes.length || !room.polygon.length) continue;
    const axes = [0,1].map(k => room.polygon.map(p => p[k]));
    const [w,h] = axes.map(axis => Math.max(...axis) - Math.min(...axis));
    if (!w || !h || room.area_px < w*h*.95) continue;
    const pair = printedSize(g, room);
    if (!pair) continue;
    const lengths = pair.map(metres);
    if (lengths.length !== 2 || !lengths.every(n => n >= 1 && n <= 15)) continue;
    const x = w / lengths[0], y = h / lengths[1];
    if (Math.abs(x/y - 1) < .07) estimates.push((x+y)/2);
  }
  if (estimates.length >= 2 && Math.max(...estimates) / Math.min(...estimates) < 1.08)
    return {scale: estimates.reduce((a,b) => a+b,0)/estimates.length, source: 'drawing' as const};
  const widths = g.openings
    .filter((o) => o.kind === 'door' && o.width > 0)
    .map((o) => o.width)
    .sort((a, b) => a - b);
  const span = Math.max(...bounds.map((b) => b.span), g.width * 0.4);
  const door = widths[Math.floor(widths.length * 0.7)];
  const scale = door && span / door >= 4 && span / door <= 40 ? door / 0.9 : span / 12;
  return { scale, source: 'preview' as const };
}
