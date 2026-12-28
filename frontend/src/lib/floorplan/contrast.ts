// Normalize faint line drawings without treating canvas padding as paper.
export function enhanceScan(data: Uint8ClampedArray, width: number, height: number, stride: number) {
  const histogram = new Uint32Array(256);
  let coloured = 0;
  const count = width * height;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = 4 * (y * stride + x);
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (Math.max(r,g,b) - Math.min(r,g,b) > 28) coloured++;
    histogram[Math.round(.299*r + .587*g + .114*b)]++;
  }
  if (coloured > count * .05) return;
  function percentile(fraction: number) {
    let remaining = count * fraction;
    for (let n = 0; n < 256; n++) if ((remaining -= histogram[n]) <= 0) return n;
    return 255;
  }
  const ink = percentile(.01), paper = percentile(.95);
  const range = paper - ink;
  if (range < 14 || range >= 215 || paper < 160 || percentile(.5) < paper - 35) return;
  const gain = Math.min(8, 245 / range);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = 4 * (y * stride + x);
    for (let c = i; c < i + 3; c++) data[c] = 255 - (paper - data[c]) * gain;
  }
}
