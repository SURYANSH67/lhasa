import type { Item } from './interiors';
import type { Geometry } from './types';

export async function detectFurniture(url: string, g: Geometry, scale: number, signal: AbortSignal) {
  const img = new Image();
  img.src = url;
  await img.decode();
  signal.throwIfAborted();
  const canvas = document.createElement('canvas');
  const side = 512 / Math.max(g.width, g.height);
  const W = (canvas.width = Math.round(g.width * side)),
    H = (canvas.height = Math.round(g.height * side));
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(img, 0, 0, W, H);
  const rgba = ctx.getImageData(0, 0, W, H).data;
  const gray = new Uint8Array(W * H);
  for (let i = 0; i < gray.length; i++) gray[i] = rgba[4 * i + 1];
  const worker = new Worker(new URL('./symbols.worker.ts', import.meta.url));
  try {
    return await new Promise<Item[]>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      worker.onmessage = (e) => resolve(e.data);
      worker.onerror = reject;
      worker.postMessage({ gray, W, H, g, scale }, [gray.buffer]);
    });
  } finally {
    worker.terminate();
  }
}
