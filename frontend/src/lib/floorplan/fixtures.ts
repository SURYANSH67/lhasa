import weights from './fixtureWeights.json';
import { fits, collision, inside, type Item } from './interiors';
import type { Geometry } from './types';

// Unit coordinates relative to each fixture's footprint. Check empty space as
// well as ink so text, solid partitions and room outlines alone don't qualify.
const ellipse = (x: number, y: number, a: number, b: number, power = 1) =>
  Array.from({ length: 40 }, (_, j) => {
    const t = (j * Math.PI) / 20;
    const curve = (v: number) => Math.sign(v) * Math.abs(v) ** power;
    return [x + a * curve(Math.cos(t)), y + b * curve(Math.sin(t))];
  });
const box = (x: number, y: number, a: number, b: number) => ellipse(x, y, a, b, 0.5);
const templates = [
  {
    asset: 'toilet',
    name: 'Toilet',
    w: 0.41,
    d: 0.72,
    h: 0.78,
    rim: ellipse(0, 0.09, 0.39, 0.39),
    detail: box(0, -0.405, 0.49, 0.09),
    clear: ellipse(0, 0.09, 0.21, 0.22),
  },
  {
    asset: 'basin',
    name: 'Washbasin',
    w: 0.59,
    d: 0.49,
    h: 0.2,
    rim: ellipse(0, 0, 0.47, 0.45),
    detail: box(0, -0.28, 0.045, 0.21),
    clear: ellipse(0, 0.04, 0.29, 0.26),
  },
  {
    asset: 'tub',
    name: 'Bathtub',
    w: 1.72,
    d: 0.76,
    h: 0.58,
    rim: box(0, 0, 0.46, 0.43),
    detail: box(-0.404, 0, 0.05, 0.055),
    clear: box(0, 0, 0.32, 0.28),
  },
] as const;
export function fixtures(ink: Float32Array, W: number, H: number, g: Geometry, scale: number, items: Item[]) {
  const sx = g.width / W,
    sy = g.height / H;
  const baths = g.rooms.filter((r) => /bath|toilet|^wc$/i.test(r.label));
  if (!baths.length) return;
  for (const r of g.rooms) {
    const bath = baths.includes(r);
    const adjacent =
      !bath &&
      /^room$/i.test(r.label) &&
      r.area_px < 2.5 * scale * scale &&
      baths.some((b) =>
        b.polygon.some((p) => Math.hypot(p[0] - r.centroid[0], p[1] - r.centroid[1]) < 1.6 * scale),
      );
    if (!bath && !adjacent) continue;
    const xs = r.polygon.map((p) => p[0] / sx),
      ys = r.polygon.map((p) => p[1] / sy);
    const candidates: { item: Item; score: number }[] = [];
    for (const t of templates) {
      if (adjacent && t.asset !== 'tub') continue;
      for (const multiplier of [0.78, 0.87, 0.96, 1.05, 1.14, 1.23]) {
        const w = t.w * multiplier,
          d = t.d * multiplier;
        for (const angle of [0, 90, 180, 270]) {
          const a = (angle * Math.PI) / 180,
            c = Math.cos(a),
            s = Math.sin(a);
          const offsets = (points: number[][]) =>
            points.map(
              ([u, v]) =>
                Math.round(((u * w * c - v * d * s) * scale) / sx) +
                W * Math.round(((u * w * s + v * d * c) * scale) / sy),
            );
          const rim = offsets(t.rim),
            detail = offsets(t.detail),
            clear = offsets(t.clear);
          const interior = offsets(
            Array.from({ length: 13 }, (_, j) =>
              Array.from({ length: 7 }, (_, k) => [(j - 6) * 0.046, (k - 3) * 0.07]),
            ).flat(),
          );
          const patch = offsets(
            Array.from({ length: 81 }, (_, j) => [((j % 9) - 4) / 8, (Math.floor(j / 9) - 4) / 8]),
          );
          const dx = ((Math.abs(c * w - s * d) * scale) / sx) * 0.38,
            dy = ((Math.abs(s * w + c * d) * scale) / sy) * 0.38;
          if (Math.min(dx, dy) < 2) continue;
          const right = Math.max(...xs) - dx,
            bottom = Math.max(...ys) - dy;
          for (let y = Math.ceil(Math.min(...ys) + dy); y <= bottom; y++)
            for (let x = Math.ceil(Math.min(...xs) + dx); x <= right; x++) {
              const k = y * W + x;
              const mean = (indices: number[]) => {
                let sum = 0;
                for (const i of indices) sum += ink[k + i] || 0;
                return sum / indices.length;
              };
              const edge = mean(rim);
              if (edge < 0.62) continue;
              // A shower tray has diagonal strokes across its centre.
              if (t.asset === 'tub' && mean(interior) > 0.045) continue;
              const blank = mean(clear),
                tap = mean(detail);
              if (blank > 0.24 || tap < 0.42) continue;
              const score = edge * 0.74 + tap * 0.26 - blank * 0.55;
              if (score < 0.64 || !inside([x * sx, y * sy], r.polygon)) continue;
              // Rank only plausible symbols. The learned visual score cannot
              // promote a rejected outline or override the placement checks.
              const response = (coeff: number[]) =>
                patch.reduce((v, o, j) => v + (ink[k + o] || 0) * coeff[j], coeff[81]);
              const margin = response(weights[t.asset]) - response(weights.other);
              candidates.push({
                score: score + Math.max(-0.05, Math.min(0.05, margin * 0.05)),
                item: {
                  id: '',
                  evidence:
                    adjacent || margin < 0 ? 'check' : score > 0.8 && margin > 0.2 ? 'strong' : 'review',
                  room: r.id,
                  asset: t.asset,
                  name: t.name,
                  x: x * sx,
                  y: y * sy,
                  w,
                  d,
                  h: t.h,
                  angle,
                  color: '#f6f4ef',
                  material: 'Ceramic',
                },
              });
            }
        }
      }
    }
    const counts = new Map<string, number>();
    for (const { item } of candidates.sort((a, b) => b.score - a.score)) {
      if (
        item.asset === 'tub' &&
        ((g.meta.marks || []) as { room: number; position: number[] }[]).some(
          (m) => m.room === r.id && Math.hypot(m.position[0] - item.x, m.position[1] - item.y) < scale * 1.05,
        )
      )
        continue;
      const count = counts.get(item.asset) || 0;
      if (count >= (item.asset === 'basin' ? 2 : 1) || collision(item, items, scale)) continue;
      for (const factor of [1, 0.95, 0.9, 0.85, 0.8, 0.75]) {
        const piece = {
          ...item,
          id: 'symbol-' + r.id + '-' + item.asset + '-' + count,
          w: +(item.w * factor).toFixed(2),
          d: +(item.d * factor).toFixed(2),
        };
        if (piece.asset === 'tub' && piece.w < 1.3) continue;
        if (!fits(piece, scale, g)) continue;
        items.push(piece);
        counts.set(item.asset, count + 1);
        break;
      }
    }
  }
}
