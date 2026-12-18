import type { Pt, Wall } from './types';

// Input is the unpadded luminance plane at the segmentation resolution (512 long edge).
export function structure(gray: Uint8Array, w: number, h: number) {
  const horizontal = new Uint8Array(w * h),
    vertical = new Uint8Array(w * h);
  const dense = new Uint8Array(w * h);
  for (let y = 3; y < h - 3; y++)
    for (let x = 3; x < w - 3; x++) {
      let n = 0;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (gray[(y + j) * w + x + i] < 230) n++;
      dense[y * w + x] = Number(n >= 32);
    }
  // Thick, continuous strokes distinguish partitions from text, cars and furniture outlines.
  function runs(lines: number, length: number, step: number, stride: number, out: Uint8Array, min = 16) {
    for (let a = 0; a < lines; a++) {
      let start = 0;
      for (let b = 0; b <= length; b++) {
        if (b < length && dense[a * stride + b * step]) continue;
        if (b - start >= min) {
          let left = start,
            right = b;
          // Bridge door-sized breaks only when another structural stroke terminates the gap.
          if (min > 16) {
            const gap = Math.min(68, Math.floor((b - start) * 0.62));
            for (let k = start - 1; k >= Math.max(0, start - gap); k--)
              if (solid[a * stride + k * step]) {
                left = k;
                break;
              }
            for (let k = b; k < Math.min(length, b + gap); k++)
              if (solid[a * stride + k * step]) {
                right = k + 1;
                break;
              }
          }
          for (let k = left; k < right; k++) out[a * stride + k * step] = 1;
        }
        start = b + 1;
      }
    }
  }
  runs(h, w, 1, w, horizontal);
  runs(w, h, w, 1, vertical);
  const solid = horizontal.map((v, i) => v | vertical[i]);
  const count = solid.reduce((a, b) => a + b, 0);
  // Leave outline-only drawings and heavily shaded photos to the original detector.
  if (count < w * h * 0.018 || count > w * h * 0.24) return;
  function supported(poly: Pt[]) {
    const xs = poly.map((p) => p[0]),
      ys = poly.map((p) => p[1]);
    const x = Math.round(Math.min(...xs)),
      y = Math.round(Math.min(...ys)),
      r = Math.round(Math.max(...xs)),
      b = Math.round(Math.max(...ys));
    function side(k: number, start: number, end: number, vert: boolean) {
      let found = 0;
      for (let j = start; j < end; j++) {
        for (let i = k - 10; i <= k + 10; i++) {
          if (i < 0 || i >= (vert ? w : h)) continue;
          if (vert ? vertical[j * w + i] : horizontal[i * w + j]) {
            found++;
            break;
          }
        }
      }
      return found / Math.max(1, end - start);
    }
    const sides = [side(x, y, b, true), side(r, y, b, true), side(y, x, r, false), side(b, x, r, false)].sort(
      (a, b) => b - a,
    );
    if (Math.min(r - x, b - y) < 26 && sides[2] < 0.75) return false;
    return sides[2] >= 0.42 || (sides[1] >= 0.62 && sides[2] >= 0.24 && Math.min(r - x, b - y) >= 32);
  }
  const divisions = new Uint8Array(w * h);
  // Reconstruct faint partitions only on drawings with predominantly pale walls.
  const pale = solid.reduce((sum, v, i) => sum + Number(v && gray[i] > 100), 0);
  if (pale > count * 0.5) {
    runs(h, w, 1, w, divisions, 42);
    runs(w, h, w, 1, divisions, 42);
  }
  // A flight has repeated narrow, parallel tread lines visible across most of its width.
  function stairs(x: number, y: number, width: number, height: number) {
    if (Math.max(width, height) > 145 || Math.min(width, height) < 20) return false;
    function flight(start: number, end: number, low: number, high: number, vertical: boolean) {
      const lines: number[] = [];
      let last = -10;
      for (let i = start; i < end; i++) {
        let ink = 0;
        for (let j = low; j < high; j++) if (gray[vertical ? j * w + i : i * w + j] < 230) ink++;
        if (ink < (high - low) * 0.55) continue;
        if (i - last > 1) lines.push(i);
        last = i;
      }
      for (let k = 6; k < lines.length; k++) {
        const pitch = (lines[k] - lines[k - 6]) / 6;
        if (pitch < 4 || pitch > 17 || pitch * 6 < (end - start) * 0.4) continue;
        if (lines.slice(k - 6, k + 1).every((v, i) => Math.abs(v - lines[k - 6] - pitch * i) < 1.6))
          return true;
      }
      return false;
    }
    return flight(x, x + width, y, y + height, true) || flight(y, y + height, x, x + width, false);
  }
  // Test the centreline against parallel ink, so a perpendicular crossing cannot
  // validate a furniture edge. Permit breaks at windows and doorways.
  function coverage(a: Pt, b: Pt, radius: number) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      steps = Math.ceil(Math.hypot(dx, dy));
    const upright = Math.abs(dy) > Math.abs(dx);
    const diagonal = Math.min(Math.abs(dx), Math.abs(dy)) > Math.max(Math.abs(dx), Math.abs(dy)) * 0.25;
    let hits = 0;
    for (let k = 0; k < steps; k++) {
      const x = Math.round(a[0] + (dx * k) / steps),
        y = Math.round(a[1] + (dy * k) / steps);
      for (let j = -radius; j <= radius; j++) {
        const col = upright ? x + j : x,
          row = upright ? y : y + j;
        if (
          col >= 0 &&
          col < w &&
          row >= 0 &&
          row < h &&
          (diagonal ? dense : upright ? vertical : horizontal)[row * w + col]
        ) {
          hits++;
          break;
        }
      }
    }
    return hits / Math.max(1, steps);
  }
  function wallSupported({ p1: a, p2: b }: Wall) {
    const dx = Math.abs(a[0] - b[0]),
      dy = Math.abs(a[1] - b[1]);
    if (Math.min(dx, dy) > Math.max(dx, dy) * 0.25)
      return Math.hypot(dx, dy) > 18 && coverage(a, b, 2) >= 0.32;
    return coverage(a, b, 3) >= 0.32;
  }
  return { divisions, supported, stairs, wallSupported, coverage, pale: pale > count * 0.5 };
}
