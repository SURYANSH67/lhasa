import type { Geometry } from './types';

export function metres(value: string) {
  const t = value.trim().toLowerCase().replace(/[′’]/g, "'").replace(/[″”]/g, '"').replace(/\s+/g, '');
  const metric = t.match(/^(\d+(?:\.\d+)?)(mm|cm|m)$/);
  if (metric) return Number(metric[1]) / (metric[2] === 'mm' ? 1000 : metric[2] === 'cm' ? 100 : 1);
  const feet = t.match(/^(\d+(?:\.\d+)?)(?:ft|'|-)-?(?:(\d+(?:\.\d+)?)(?:in|")?)?$/);
  if (feet && Number(feet[2] || 0) < 12) return Number(feet[1]) * 0.3048 + Number(feet[2] || 0) * 0.0254;
  return 0;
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
    if (!length) continue;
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
  const widths = g.openings
    .filter((o) => o.kind === 'door' && o.width > 0)
    .map((o) => o.width)
    .sort((a, b) => a - b);
  const span = Math.max(...bounds.map((b) => b.span), g.width * 0.4);
  const door = widths[Math.floor(widths.length * 0.7)];
  const scale = door && span / door >= 4 && span / door <= 40 ? door / 0.9 : span / 12;
  return { scale, source: 'preview' as const };
}
