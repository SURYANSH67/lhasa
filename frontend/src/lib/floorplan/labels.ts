import { enhanceScan } from './contrast';
import { completeBalcony, joinBathRecesses, passages } from './gaps';
import { refineDoors } from './doorRecognition';
import { recoverLabelledRooms } from './faintRooms';
import { metres } from './scale';
import { components } from './vectorize';
import { pointSegDist } from './vectorize';
import { inside } from './interiors';
import type { Geometry, Pt } from './types';

const names: [RegExp, string][] = [
  [/bed\s*room|^bed$/, 'Bedroom'],
  [/bath/, 'Bathroom'],
  [/toilet|^w\s*c$/, 'Toilet'],
  [/kitchen/, 'Kitchen'],
  [/living|drawing|lounge/, 'Living room'],
  [/dining/, 'Dining'],
  [/\bbal\s*c[o0]n[yv]\b|^balc$/, 'Balcony'],
  [/\bterrace\b/, 'Terrace'],
  [/verandah?|sit\s*out/, 'Veranda'],
  [/entry|entrance|foyer/, 'Entry'],
  [/closet|wardrobe|^wic$/, 'Closet'],
  [/pantry/, 'Pantry'],
  [/laundry/, 'Laundry'],
  [/powder/, 'Powder room'],
  [/store|storage/, 'Storage'],
  [/study/, 'Study'],
  [/pooja|prayer/, 'Prayer room'],
  [/gallery/, 'Open gallery'],
  [/parking|porch|garage/, 'Porch / Parking'],
  [/utility|wash area/, 'Utility'],
  [/stair|^stps$/, 'Stairs'],
  [/\b[li]o\s*bb[yv]\b/, 'Lobby'],
  [/passage|corridor/, 'Passage'],
  [/mandir|puja/, 'Prayer room'],
  [/^kids$/, 'Kids room'],
  [/^washroom|^wash room/, 'Bathroom'],
];
type Line = { text: string; bbox: { x0: number; x1: number; y0: number; y1: number } };
export function readLabels(g: Geometry, lines: Line[], sx: number, sy: number, server = false) {
  const labels = lines.map(({ text, bbox: b }) => ({
    text: text
      .toLowerCase()
      .replace(/([bcl])0(?=[bn])/g, '$1o')
      .replace(/[^a-z]+/g, ' ')
      .trim(),
    position: [((b.x0 + b.x1) * sx) / 2, ((b.y0 + b.y1) * sy) / 2] as Pt,
    height: (b.y1 - b.y0) * sy,
  }));
  const marks: { name: string; position: Pt; room: number }[] = [];
  const rooms = g.rooms.map((r) => {
    if (r.label !== 'room' && !server) return r;
    const local = labels.filter(
      (l) => inside(l.position, r.polygon) && !r.holes.some((h) => inside(l.position, h)),
    );
    const found = new Set<string>();
    for (const l of local) {
      if (l.text === 'tv') {
        marks.push({ name: 'TV', position: l.position, room: r.id });
        continue;
      }
      let name = names.find(([re]) => re.test(l.text))?.[1];
      if (!name) continue;
      const qualifier = local.find(
        (v) =>
          /primary|master|hall/.test(v.text) &&
          Math.abs(v.position[0] - l.position[0]) < 4 * l.height &&
          Math.abs(v.position[1] - l.position[1]) < 2.4 * l.height,
      );
      if (qualifier && name === 'Bedroom' && !qualifier.text.includes('hall')) name = 'Main bedroom';
      if (qualifier && name === 'Bathroom')
        name = qualifier.text.includes('hall') ? 'Hall bathroom' : 'Primary bathroom';
      found.add(name);
      marks.push({ name, position: l.position, room: r.id });
    }
    return found.size ? { ...r, label: Array.from(found).join(' / ') } : r;
  });
  // Interior furniture strokes often become short, disconnected partitions.
  const walls = server
    ? g.walls
    : g.walls.filter(
        (w) =>
          !rooms.some((r) => {
            if (
              !marks.some((m) => m.room === r.id) ||
              Math.hypot(w.p2[0] - w.p1[0], w.p2[1] - w.p1[1]) > Math.sqrt(r.area_px) * 0.52
            )
              return false;
            return (
              [w.p1, w.p2].every(
                (p) =>
                  inside(p, r.polygon) &&
                  r.polygon.every(
                    (q, i) =>
                      pointSegDist(p, q, r.polygon[(i + 1) % r.polygon.length]) >
                      Math.max(w.thickness * 1.6, g.width * 0.008),
                  ),
              ) &&
              !g.walls.some(
                (other) =>
                  other !== w &&
                  [w.p1, w.p2].some(
                    (p) =>
                      pointSegDist(p, other.p1, other.p2) < w.thickness &&
                      [other.p1, other.p2].some((end) => !inside(end, r.polygon)),
                  ),
              )
            );
          }),
      );
  // Retain only explicit measurements, never arbitrary text from the plan.
  const dimensions = [...(g.dimensions || [])];
  lines.forEach(({text}, index) => {
    // OCR can drop the multiplication sign. Require two explicit metric units in that case.
    const value = text.trim().toLowerCase().replace(/×/g, 'x')
      .replace(/^(\d+(?:\.\d+)?\s*(?:mm|cm|m))\s+(\d+(?:\.\d+)?\s*(?:mm|cm|m))$/, '$1x$2');
    const parts = value.split('x');
    if (parts.length > 2 || !parts.every(v => /[′’'a-z]/.test(v) && metres(v) > 0)) return;
    const position = labels[index].position;
    if (!dimensions.some(d => d.text === value && Math.hypot(d.position[0]-position[0], d.position[1]-position[1]) < 3))
      dimensions.push({text: value, position});
  });
  const ids = new Set(walls.map((w) => w.id));
  return {
    ...g,
    dimensions,
    rooms,
    walls,
    openings: g.openings.filter((o) => o.wall_id !== null && ids.has(o.wall_id)),
    meta: { ...g.meta, marks },
  };
}
export async function recogniseLabels(img: HTMLImageElement, g: Geometry, server = false) {
  const { createWorker, PSM } = await import('tesseract.js');
  const canvas = document.createElement('canvas'),
    ratio = 2048 / Math.max(img.naturalWidth, img.naturalHeight);
  const w = (canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))),
    h = (canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio)));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h),
    bin = new Uint8Array(w * h);
  if (!server) enhanceScan(pixels.data, w, h, w);
  const gray = new Uint8Array(w*h);
  for (let i = 0; i < gray.length; i++) {
    const k = i*4;
    gray[i] = Math.round(.299*pixels.data[k]+.587*pixels.data[k+1]+.114*pixels.data[k+2]);
  }
  for (let i = 0; i < bin.length; i++) bin[i] = Number(pixels.data[i * 4 + 1] < 110);
  // Isolate letter-sized components from long dimension lines, walls and furniture strokes.
  const { labels, areas, count } = components(bin, w, h, 8);
  const left = new Int32Array(count + 1).fill(w),
    top = new Int32Array(count + 1).fill(h),
    right = new Int32Array(count + 1),
    bottom = new Int32Array(count + 1);
  for (let i = 0; i < bin.length; i++) {
    const l = labels[i];
    if (!l) continue;
    const x = i % w,
      y = Math.floor(i / w);
    left[l] = Math.min(left[l], x);
    right[l] = Math.max(right[l], x);
    top[l] = Math.min(top[l], y);
    bottom[l] = y;
  }
  for (let i = 0; i < bin.length; i++) {
    const l = labels[i],
      height = bottom[l] - top[l] + 1,
      width = right[l] - left[l] + 1;
    pixels.data.fill(
      l && height >= 10 && height <= 48 && width >= 2 && width <= 90 && areas[l] > 24 ? 0 : 255,
      i * 4,
      i * 4 + 3,
    );
  }
  ctx.putImageData(pixels, 0, 0);
  const root = location.origin + '/models/text';
  const worker = await createWorker('eng', 1, {
    workerPath: root + '/worker.min.js',
    corePath: root,
    langPath: root,
    workerBlobURL: false,
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    const lines: Line[] = (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
    // Rescue small labels whose letters joined dimension lines during component filtering.
    // Restrict retries to unnamed polygons and keep the first successful reading.
    const missing = new Set(g.rooms.filter((r) => r.label === 'room').map((r) => r.id));
    const locate = (line: Line) => {
      const b = line.bbox;
      const point: Pt = [((b.x0 + b.x1) * g.width) / (2 * w), ((b.y0 + b.y1) * g.height) / (2 * h)];
      return g.rooms.find(
        (r) => missing.has(r.id) && inside(point, r.polygon) && !r.holes.some((hole) => inside(point, hole)),
      );
    }
    for (const line of lines) {
      if (!names.some(([re]) => re.test(line.text.toLowerCase()))) continue;
      const room = locate(line);
      if (room) missing.delete(room.id);
    }
    for (const threshold of [80, 160, 130]) {
      if (!missing.size) break;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const pic = ctx.getImageData(0, 0, w, h);
      for (let i = 0; i < w * h; i++)
        pic.data.fill(pic.data[i * 4 + 1] < threshold ? 0 : 255, i * 4, i * 4 + 3);
      ctx.putImageData(pic, 0, 0);
      const retry = await worker.recognize(canvas, {}, { blocks: true }).catch(() => null);
      for (const line of (retry?.data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines))) {
        if (/[x×]/i.test(line.text) && /[0-9]/.test(line.text) && !/[a-z]{3}/i.test(line.text)) {
          lines.push(line);
          continue;
        }
        const text = line.text
          .toLowerCase()
          .replace(/[^a-z]+/g, ' ')
          .trim();
        if (!names.some(([re]) => re.test(text))) continue;
        const room = locate(line);
        if (room) {
          lines.push(line);
          missing.delete(room.id);
        }
      }
    }
    const labelled = readLabels(g, lines, g.width / w, g.height / h, server);
    if (server) return labelled;
    const result = refineDoors(labelled, gray, w, h);
    const gaps = passages(result);
    for (const gap of gaps.slice(0, 6)) {
      // Read vertical labels across the centre strip, clear of doors and dimensions.
      const [left, top] = gap.polygon[0], right = gap.polygon[2][0], bottom = gap.centroid[1]*2-top;
      const crop = document.createElement('canvas');
      crop.width = 320;
      crop.height = 112;
      const c = crop.getContext('2d')!;
      c.fillStyle = 'white';
      c.fillRect(0, 0, 320, 112);
      c.translate(160, 56);
      c.rotate(Math.PI / 2);
      c.drawImage(img, (left + (right-left)*.29)*img.naturalWidth/g.width,
        (top + (bottom-top)*.25)*img.naturalHeight/g.height,
        (right-left)*.42*img.naturalWidth/g.width, (bottom-top)*.5*img.naturalHeight/g.height,
        -48,-128,96,256);
      await worker.setParameters({tessedit_pageseg_mode: PSM.SINGLE_WORD});
      const word = await worker.recognize(crop).catch(()=>null);
      if (/^[li][o0]\s*bb[yv]$/i.test(word?.data.text.trim() || '')) gap.label = 'Lobby';
    }
    const draft = joinBathRecesses({...result, rooms: [...result.rooms.map(room=>completeBalcony(result,room)), ...gaps]});
    const hints = lines.flatMap(({text, bbox}) => {
      const name = names.find(([re]) => re.test(text.toLowerCase()))?.[1];
      const position: Pt = [(bbox.x0+bbox.x1)*g.width/(2*w), (bbox.y0+bbox.y1)*g.height/(2*h)];
      return name ? [{name,position}] : [];
    });
    return recoverLabelledRooms(draft,gray,w,h,hints);
  } finally {
    await worker.terminate();
  }
}
