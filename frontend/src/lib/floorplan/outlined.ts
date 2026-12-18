import { fixtures } from './fixtures';
import { fits, collision, inside, type Item } from './interiors';
import type { Geometry, Pt } from './types';

// Search for outlined symbols with proportions and interior strokes, including
// symbols interrupted by a printed label. A name alone never places a piece.
export function outlines(gray: Uint8Array, W: number, H: number, g: Geometry, scale: number) {
  const sx = g.width / W,
    sy = g.height / H,
    items: Item[] = [];
  const ink = new Float32Array(W * H);
  for (let k = W; k < gray.length - W; k++) {
    const dark = Math.min(gray[k], gray[k - 1] + 22, gray[k + 1] + 22, gray[k - W] + 22, gray[k + W] + 22);
    ink[k] = Math.min(1, Math.max(0, (216 - dark) / 80));
  }
  const marks = (g.meta.marks || []) as { name: string; position: Pt; room: number }[];
  for (const room of g.rooms) {
    const labels = marks.filter((m) => m.room === room.id);
    if (!labels.length) continue;
    const find = (
      name: string,
      asset: string,
      anchor: Pt,
      widths: number[],
      aspect: number,
      range: number,
      threshold: number,
      angles = [0, 90, 180, 270],
      suffix = '',
    ) => {
      let best = threshold,
        found: Item | undefined;
      for (const width of widths)
        for (const angle of angles) {
          const depth = width * aspect;
          const cos = Math.round(Math.cos((angle * Math.PI) / 180)),
            sin = Math.round(Math.sin((angle * Math.PI) / 180));
          const off = (u: number, v: number) =>
            Math.round(width * u * cos - depth * v * sin) + W * Math.round(width * u * sin + depth * v * cos);
          const stroke = (u: number, v: number, du: number, dv: number, n = 14) =>
            Array.from({ length: n }, (_, i) => off(u + (du * (i + 0.5)) / n, v + (dv * (i + 0.5)) / n));
          const edges = [
            stroke(-0.5, -0.5, 1, 0),
            stroke(-0.5, 0.5, 1, 0),
            stroke(-0.5, -0.5, 0, 1),
            stroke(0.5, -0.5, 0, 1),
          ];
          const details =
            asset === 'cooktop'
              ? [-1, 1].flatMap((i) =>
                  [-1, 1].flatMap((j) =>
                    Array.from({ length: 16 }, (_, n) =>
                      off(
                        i * 0.22 + 0.127 * Math.cos((n * Math.PI) / 8),
                        j * 0.215 + 0.175 * Math.sin((n * Math.PI) / 8),
                      ),
                    ),
                  ),
                )
              : asset === 'bed'
                ? [
                    ...stroke(-0.5, -0.2, 1, 0),
                    ...stroke(-0.42, -0.45, 0.84, 0),
                    ...stroke(0, -0.45, 0, 0.19),
                  ]
                : asset === 'sofa'
                  ? [
                      ...stroke(-0.43, -0.36, 0.86, 0),
                      ...stroke(-0.42, -0.4, 0, 0.88),
                      ...stroke(0.42, -0.4, 0, 0.88),
                      ...stroke(0, -0.36, 0, 0.84),
                    ]
                  : asset === 'cabinet'
                    ? [
                        ...stroke(-0.3, -0.11, 0.6, 0),
                        ...stroke(-0.3, 0.11, 0.6, 0),
                        ...stroke(-0.3, -0.11, 0, 0.22),
                        ...stroke(0.3, -0.11, 0, 0.22),
                      ]
                    : asset === 'dining-table'
                      ? [
                          ...stroke(-0.22, -0.66, 0.44, 0),
                          ...stroke(-0.22, 0.66, 0.44, 0),
                          ...stroke(-0.81, -0.36, 0, 0.72),
                          ...stroke(0.81, -0.36, 0, 0.72),
                        ]
                      : [];
          for (
            let y = Math.max(1, Math.round(anchor[1] / sy - range));
            y < Math.min(H, anchor[1] / sy + range);
            y++
          )
            for (
              let x = Math.max(1, Math.round(anchor[0] / sx - range));
              x < Math.min(W, anchor[0] / sx + range);
              x++
            ) {
              const k = y * W + x;
              const score = (indices: number[]) => {
                let sum = 0;
                for (const idx of indices) sum += ink[k + idx] || 0;
                return sum / indices.length;
              };
              const first = score(edges[0]);
              if (first < 0.4) continue;
              const second = score(edges[1]);
              if (second < 0.4) continue;
              const left = score(edges[2]),
                right = score(edges[3]);
              if (Math.min(left, right) < 0.35) continue;
              const outline = (first + second + left + right) / 4,
                detail = details.length ? score(details) : outline;
              if (asset === 'cooktop' && detail < 0.65) continue;
              if (details.length && detail < 0.28) continue;
              const du = (x - anchor[0] / sx) * cos + (y - anchor[1] / sy) * sin;
              const dv = -(x - anchor[0] / sx) * sin + (y - anchor[1] / sy) * cos;
              if (
                asset === 'bed' &&
                (Math.abs(du) > width * 0.27 || Math.abs(dv) > depth * 0.35 || dv > depth * 0.1)
              )
                continue;
              const rank =
                0.65 * outline +
                0.35 * detail -
                (asset === 'bed' ? (0.18 * Math.abs(du)) / width + (0.09 * Math.abs(dv)) / depth : 0);
              if (rank <= best || !inside([x * sx, y * sy], room.polygon)) continue;
              const item: Item = {
                evidence: rank - threshold > 0.14 ? 'strong' : rank - threshold > 0.05 ? 'review' : 'check',
                id: 'symbol-' + room.id + '-' + asset + suffix,
                room: room.id,
                name,
                asset,
                x: x * sx,
                y: y * sy,
                w: (width * sx) / scale,
                d: (depth * sy) / scale,
                h: asset === 'sofa' ? 0.85 : asset === 'bed' ? 1 : asset === 'side-table' ? 0.5 : 0.85,
                angle,
                color: asset === 'sofa' ? '#778680' : asset === 'bed' ? '#be9178' : '#996f4c',
                material: ['bed', 'sofa'].includes(asset) ? 'Linen' : 'Oak',
              };
              if (
                collision(item, items, scale) ||
                !fits({ ...item, w: item.w * 0.76, d: item.d * 0.76 }, scale, g)
              )
                continue;
              best = rank;
              found = item;
            }
        }
      if (!found) return;
      for (const shrink of [1, 0.95, 0.9, 0.85])
        for (let r = 0; r <= 0.32; r += 0.08)
          for (let j = 0; j < 8; j++) {
            const piece = {
              ...found,
              w: +(found.w * shrink).toFixed(2),
              d: +(found.d * shrink).toFixed(2),
              x: found.x + Math.cos((j * Math.PI) / 4) * scale * r,
              y: found.y + Math.sin((j * Math.PI) / 4) * scale * r,
            };
            if (fits(piece, scale, g) && !collision(piece, items, scale)) {
              items.push(piece);
              return piece;
            }
          }
    };
    const sizes = (start: number, end: number, step = 1) =>
      Array.from({ length: Math.floor((end - start) / step) + 1 }, (_, i) => start + i * step);
    for (const { name, position } of labels) {
      if (!inside(position, room.polygon)) continue;
      if (/bedroom/i.test(name)) {
        const bed = find('Double bed', 'bed', position, sizes(42, 76), 1.24, 30, 0.49);
        if (bed)
          for (const n of [-1, 1]) {
            const a = (bed.angle * Math.PI) / 180;
            const center: Pt = [
              bed.x + scale * (n * 0.66 * bed.w * Math.cos(a) + 0.39 * bed.d * Math.sin(a)),
              bed.y + scale * (n * 0.66 * bed.w * Math.sin(a) - 0.39 * bed.d * Math.cos(a)),
            ];
            find('Side table', 'side-table', center, sizes(12, 23), 1, 10, 0.72, [0], '-side' + n);
          }
      }
      if (name === 'Dining') {
        const table = find('Dining table', 'dining-table', position, sizes(24, 48), 1.86, 18, 0.55, [0, 90]);
        if (table) {
          const a = (table.angle * Math.PI) / 180;
          for (const end of [-1, 1]) {
            const offset = end * table.d * 0.61 * scale;
            find(
              'Chair',
              'chair',
              [table.x - offset * Math.sin(a), table.y + offset * Math.cos(a)],
              sizes(11, 17),
              0.63,
              6,
              0.58,
              [table.angle],
              '-end' + end,
            );
          }
          for (const side of [-1, 1])
            for (const row of [-1, 1]) {
              const x = side * table.w * 0.72,
                y = row * table.d * 0.25;
              const centre: Pt = [
                table.x + scale * (x * Math.cos(a) - y * Math.sin(a)),
                table.y + scale * (x * Math.sin(a) + y * Math.cos(a)),
              ];
              find(
                'Chair',
                'chair',
                centre,
                sizes(10, 16),
                1.35,
                6,
                0.62,
                [table.angle],
                '-' + side + '-' + row,
              );
            }
        }
      }
      if (name === 'TV') {
        const wide = Math.abs(position[0] - room.centroid[0]) > Math.abs(position[1] - room.centroid[1]);
        find('TV unit', 'tv-unit', position, sizes(40, 72, 2), 0.23, 20, 0.71, wide ? [90] : [0]);
      }
      if (name === 'Kitchen') {
        const hob = find('Cooktop cabinet', 'cooktop', position, sizes(20, 34), 0.79, 55, 0.7, [0, 90]);
        if (hob) {
          const a = (hob.angle * Math.PI) / 180;
          for (const sign of [-1, 1]) {
            const offset = sign * hob.w * scale * 1.17;
            find(
              'Lower cabinet',
              'cabinet',
              [hob.x + offset * Math.cos(a), hob.y + offset * Math.sin(a)],
              sizes(26, 43),
              0.55,
              10,
              0.76,
              [hob.angle],
              '-base' + sign,
            );
          }
        }
        find('Island', 'cabinet', position, sizes(32, 46), 2.2, 45, 0.56, [0, 90]);
      }
      if (name === 'Living room') {
        find('Sofa', 'sofa', position, sizes(45, 84, 2), 0.53, 72, 0.63);
        find('Sofa', 'sofa', position, sizes(45, 84, 2), 0.53, 72, 0.63, undefined, '-2');
      }
    }
  }
  fixtures(ink, W, H, g, scale, items);
  return items;
}
