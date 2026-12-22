import { outlines } from './outlined';
import { inside, fits, collision, type Item } from './interiors';
import type { Geometry, Pt } from './types';

// Stroke samples in local symbol coordinates, independent of page position.
function line(x: number, y: number, X: number, Y: number, n = 8): Pt[] {
  return Array.from({ length: n }, (_, i) => [x + ((X - x) * (i + 0.5)) / n, y + ((Y - y) * (i + 0.5)) / n]);
}
function rect(x: number, y: number, w: number, h: number, n = 6) {
  return [
    ...line(x, y, x + w, y, n),
    ...line(x + w, y, x + w, y + h, n),
    ...line(x + w, y + h, x, y + h, n),
    ...line(x, y + h, x, y, n),
  ];
}
function ring(radius: number, n = 36): Pt[] {
  return Array.from({ length: n }, (_, i) => [
    radius * Math.cos((2 * Math.PI * i) / n),
    radius * Math.sin((2 * Math.PI * i) / n),
  ]);
}
// Concentric arcs and radial seams distinguish outdoor seating from door swings.
function arc(radius:number):Pt[] {
  return Array.from({length:32},(_,i)=>{
    const a=Math.PI*i/31;
    return [radius*Math.cos(a),15-radius*Math.sin(a)];
  });
}
const symbols = [
  {
    name:'Balcony sofa', asset:'sofa', w:62,d:31,h:.85,color:'#87978d',material:'Linen',
    room:/balcony|terrace/i,
    lines:[...arc(31),...arc(27),...arc(14),...line(-31,15,-14,15),...line(14,15,31,15),
      ...line(0,-12,0,1), ...line(-19,-4,-10,5), ...line(19,-4,10,5)],
    empty:[...arc(21),...arc(8)],threshold:.48,
  },
  {
    name:'Coffee table',asset:'coffee-table',w:26,d:16,h:.44,color:'#997658',material:'Oak',
    room:/balcony|terrace/i,
    lines:[...arc(13).map(([x,y]):Pt=>[x,y-8]),...line(-13,7,13,7)],
    empty:line(-8,2,8,2),threshold:.43,
  },
  {
    name: 'Cooktop cabinet',
    asset: 'cooktop',
    w: 31,
    d: 14,
    h: 0.91,
    color: '#684931',
    material: 'Oak',
    room: /kitchen/i,
    lines: [
      ...rect(-15, -6, 30, 12),
      ...rect(-13, -5, 12, 10),
      ...rect(1, -5, 12, 10),
      ...ring(4, 16).map(([x, y]): Pt => [x - 7, y]),
      ...ring(4, 16).map(([x, y]): Pt => [x + 7, y]),
    ],
    empty: [],
    threshold: 0.68,
  },
  {
    name: 'Double bed',
    asset: 'bed',
    w: 39,
    d: 51,
    h: 1.06,
    color: '#bc8063',
    material: 'Linen',
    room: /bed/i,
    lines: [
      ...rect(-19, -25, 38, 50, 12),
      ...rect(-17, -24, 16, 9),
      ...rect(1, -24, 16, 9),
      ...line(-19, -12, 19, -12),
    ],
    empty: [...rect(-14, -6, 28, 25), ...line(-10, 7, 10, 7)],
    threshold: 0.61,
  },
  {
    name: 'Dining set',
    asset: 'round-dining',
    w: 43,
    d: 43,
    h: 0.9,
    color: '#85543a',
    material: 'Oak',
    room: /living|dining|hall/i,
    lines: [
      ...ring(16),
      ...Array.from({ length: 6 }, (_, k) =>
        line(-5, -21, 5, -21, 6).map(([x, y]): Pt => [
          x * Math.cos((k * Math.PI) / 3) - y * Math.sin((k * Math.PI) / 3),
          x * Math.sin((k * Math.PI) / 3) + y * Math.cos((k * Math.PI) / 3),
        ]),
      ).flat(),
    ],
    empty: ring(10),
    threshold: 0.61,
  },
  {
    name: 'Bathtub',
    asset: 'tub',
    w: 34,
    d: 15,
    h: 0.58,
    color: '#faf9ee',
    material: 'Gloss',
    room: /bath|toilet/i,
    lines: [...rect(-17, -7, 34, 14, 9), ...rect(-14, -5, 28, 10, 8)],
    empty: [...line(-10, 0, 10, 0), ...line(-9, 2, 9, 2)],
    threshold: 0.5,
  },
  {
    name: 'Sofa',
    asset: 'sofa',
    w: 45,
    d: 23,
    h: 0.88,
    color: '#70817c',
    material: 'Linen',
    room: /living|hall|lounge/i,
    lines: [
      ...rect(-10, -9, 20, 8),
      ...line(-11, -11, 11, -11),
      ...rect(-22, 0, 10, 11),
      ...rect(12, 0, 10, 11),
      ...rect(-10, 1, 16, 10),
      ...line(-18, 0, -18, 11),
      ...line(19, 0, 19, 11),
      ...line(-11, -1, -11, 10),
      ...line(11, -1, 11, 10),
      ...line(0, -10, 0, -1),
    ],
    empty: [...line(-8, -5, -2, -5), ...line(2, -5, 8, -5), ...line(-7, 5, 4, 5), ...line(14, 5, 18, 5)],
    threshold: 0.46,
  },
];
const maxRoomWidth = (p: Pt[]) => Math.max(...p.map((a) => a[0])) - Math.min(...p.map((a) => a[0]));
export function scan(gray: Uint8Array, W: number, H: number, g: Geometry, scale: number) {
  const ink = new Float32Array(W * H);
  for (let i = W + 1; i < gray.length - W - 1; i++) {
    const v = Math.min(gray[i], gray[i - 1] + 34, gray[i + 1] + 34, gray[i - W] + 34, gray[i + W] + 34);
    ink[i] = Math.max(0, Math.min(1, (249 - v) / 92));
  }
  for (let i = 2 * W + 2; i < gray.length - 2 * W - 2; i++) {
    if (gray[i] < 80 && gray[i - W] < 80 && gray[i + W] < 80 && gray[i + 1] < 80 && gray[i - 1] < 80)
      for (let j = -1; j <= 1; j++) ink.fill(0, i + j * W - 1, i + j * W + 2);
  }
  const result: Item[] = outlines(gray, W, H, g, scale);
  const sx = g.width / W,
    sy = g.height / H;
  for (const r of g.rooms) {
    const xs = r.polygon.map((p) => p[0] / sx),
      ys = r.polygon.map((p) => p[1] / sy);
    for (const template of symbols) {
      const { asset, name, h, material, color } = template;
      if (
        result.some(
          (i) =>
            i.room === r.id &&
            (i.asset === asset || (asset === 'round-dining' && i.asset === 'dining-table')),
        )
      )
        continue;
      if (name.startsWith('Balcony') && !template.room.test(r.label)) continue;
      const seating = result.find(i=>i.room===r.id && i.name==='Balcony sofa');
      if (asset === 'coffee-table' && !seating) continue;
      const printed = (g.meta.marks as { room: number; name: string; position: Pt }[] | undefined)?.filter(
        (m) => m.room === r.id,
      );
      if (printed?.length && asset === 'tub') continue;
      const kitchen = printed?.find((m) => m.name === 'Kitchen');
      const labelled = r.label !== 'room' && !!r.label;
      if (labelled && !template.room.test(r.label)) continue;
      if ((asset === 'tub' || asset === 'cooktop') && !labelled) continue;
      if (asset === 'sofa' && !labelled && !result.some((i) => i.room === r.id && i.asset === 'round-dining'))
        continue;
      if (asset === 'bed' && r.area_px / scale ** 2 < 6) continue;
      let best = template.threshold + (labelled || asset === 'sofa' ? 0 : 0.075),
        match: Item | undefined;
      for (const ratio of [0.6, 0.72, 0.84, 0.94, 1, 1.06, 1.15, 1.28, 1.45, 1.65, 1.9, 2.2]) {
        for (const angle of asset === 'round-dining' ? [0] : asset === 'tub' ? [0, 90] : [0, 90, 180, 270]) {
          if (
            asset === 'tub' &&
            angle === 90 &&
            maxRoomWidth(r.polygon) > maxRoomWidth(r.polygon.map(([x, y]) => [y, x])) * 0.68
          )
            continue;
          if ((asset === 'tub' || asset === 'sofa') && (ratio * sx) / scale < 0.036) continue;
          if ((ratio * sx) / scale < 0.032 || (ratio * sx) / scale > 0.07) continue;
          const a = (angle * Math.PI) / 180,
            c = Math.cos(a) * ratio,
            b = Math.sin(a) * ratio;
          const offsets = (p: Pt[]) =>
            p.map(([x, y]) => Math.round(x * c - y * b) + Math.round(x * b + y * c) * W);
          const pos = offsets(template.lines),
            neg = offsets(template.empty);
          const dx = ((angle % 180 ? template.d : template.w) * ratio) / 2,
            dy = ((angle % 180 ? template.w : template.d) * ratio) / 2;
          const minX = Math.max(Math.ceil(dx), Math.floor(Math.min(...xs) + dx - 4)),
            maxX = Math.min(W - dx - 1, Math.max(...xs) - dx + 4);
          const minY = Math.max(Math.ceil(dy), Math.floor(Math.min(...ys) + dy - 4)),
            maxY = Math.min(H - dy - 1, Math.max(...ys) - dy + 4);
          for (let y = minY; y <= maxY; y++)
            for (let x = minX; x <= maxX; x++) {
              if (
                asset === 'cooktop' &&
                kitchen &&
                Math.hypot(x * sx - kitchen.position[0], y * sy - kitchen.position[1]) > 2 * scale
              )
                continue;
              if (asset==='coffee-table' && seating) {
                const a=seating.angle*Math.PI/180;
                const offset=seating.d*scale*.84;
                if (Math.hypot(x*sx-seating.x+offset*Math.sin(a),y*sy-seating.y-offset*Math.cos(a))>seating.d*scale*.21) continue;
              }
              const idx = y * W + x;
              if (ink[idx] > 0.55 && asset === 'bed') continue;
              if (
                asset === 'cooktop' &&
                Math.min(x - Math.min(...xs), Math.max(...xs) - x, y - Math.min(...ys), Math.max(...ys) - y) >
                  dy * 1.6
              )
                continue;
              let total = 0;
              for (const o of pos) total += ink[idx + o];
              if (total < best * pos.length) continue;
              let empty = 0;
              for (const o of neg) empty += ink[idx + o];
              const score =
                total / pos.length - (0.65 * empty) / (neg.length || 1) - 0.12 * Math.abs(1 - ratio / 1.15);
              if (score <= best || !inside([x * sx, y * sy], r.polygon)) continue;
              const unit = (ratio * sx) / scale;
              if (asset === 'bed' && !labelled && unit * template.w < 1.4) continue;
              if (unit < 0.032 || unit > 0.07) continue;
              if (
                asset === 'tub' &&
                Math.abs(x - (Math.min(...xs) + Math.max(...xs)) / 2) < dx * 0.5 &&
                Math.abs(y - (Math.min(...ys) + Math.max(...ys)) / 2) < dy * 0.5
              )
                continue;
              if (
                ![-1, 1].every((m) =>
                  [-1, 1].every((n) =>
                    inside([(x + m * dx * 0.75) * sx, (y + n * dy * 0.75) * sy], r.polygon),
                  ),
                )
              )
                continue;
              best = score;
              match = {
                evidence:
                  score - template.threshold > 0.15
                    ? 'strong'
                    : score - template.threshold > 0.06
                      ? 'review'
                      : 'check',
                id: 'symbol-' + r.id + '-' + asset,
                asset,
                name,
                material,
                color,
                h,
                room: r.id,
                x: x * sx,
                y: y * sy,
                w: template.w * unit,
                d: template.d * unit,
                angle,
              };
            }
        }
      }
      if (!match) continue;
      const source = match;
      if (asset === 'cooktop') {
        const edges = [
          source.y / sy - Math.min(...ys),
          Math.max(...xs) - source.x / sx,
          Math.max(...ys) - source.y / sy,
          source.x / sx - Math.min(...xs),
        ];
        source.angle = edges.indexOf(Math.min(...edges)) * 90;
      }
      // A symbol often touches the wall. Allow a small inset, never cross the locked boundary.
      const place = (i: Item) => {
        for (const factor of [1, 0.94, 0.87, 0.8]) {
          for (let radius = 0; radius < 0.46; radius += 0.06)
            for (let j = 0; j < 8; j++) {
              const item = {
                ...i,
                x: i.x + radius * scale * Math.cos((j * Math.PI) / 4),
                y: i.y + radius * scale * Math.sin((j * Math.PI) / 4),
                w: +(i.w * factor).toFixed(2),
                d: +(i.d * factor).toFixed(2),
              };
              if (!fits(item, scale, g)) continue;
              if (collision(item, result, scale)) continue;
              result.push(item);
              return item;
            }
        }
      };
      const added = place(source);
      if (!added || asset !== 'bed') continue;
      const a = (source.angle * Math.PI) / 180;
      for (const sign of [-1, 1]) {
        const distance = sign * source.w * 0.66,
          depth = -source.d * 0.39;
        const x = source.x + (distance * Math.cos(a) - depth * Math.sin(a)) * scale,
          y = source.y + (distance * Math.sin(a) + depth * Math.cos(a)) * scale;
        const samples = rect(-6, -6, 12, 12).concat(ring(4));
        const support = samples.reduce(
          (sum, [u, v]) =>
            sum +
            (ink[
              Math.round(x / sx + (u * source.w * scale) / sx / 39) +
                W * Math.round(y / sy + (v * source.w * scale) / sx / 39)
            ] || 0),
          0,
        );
        if (support / samples.length > 0.54)
          place({
            ...source,
            x,
            y,
            id: source.id + '-side' + sign,
            name: 'Side table',
            asset: 'side-table',
            w: 0.43,
            d: 0.43,
            h: 0.54,
            color: '#966540',
            material: 'Oak',
          });
      }
    }
  }
  return result;
}
