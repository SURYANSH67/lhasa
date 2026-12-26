// Inline local textures because SVG loaded as an image cannot load external references.
async function texture(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Missing texture');
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function planSnapshot(svg: SVGSVGElement, width: number, height: number) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const scale = 2048 / Math.max(width, height);
  copy.setAttribute('width', String(Math.round(width * scale)));
  copy.setAttribute('height', String(Math.round(height * scale)));
  copy.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  copy.removeAttribute('class');
  copy.querySelector('[data-source-plan]')?.remove();
  copy.querySelectorAll('text').forEach(label => label.setAttribute('font-family', '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif'));
  const assets = new Map<string, Promise<string>>();
  await Promise.all(Array.from(copy.querySelectorAll('image'), async node => {
    const url = node.href.baseVal;
    if (!assets.has(url)) assets.set(url, texture(url));
    node.setAttribute('href', await assets.get(url)!);
  }));
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await img.decode();
  return img;
}

export function downloadPreview(source: HTMLImageElement | HTMLCanvasElement, name: string, three: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const height = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const footer = Math.max(40, Math.round(canvas.width / 24));
  canvas.height = height + footer;
  const ctx = canvas.getContext('2d');
  if (!ctx || !height || !canvas.width) throw new Error('Preview unavailable');
  ctx.fillStyle = '#f8f5f1';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0);
  ctx.fillStyle = '#48153f';
  ctx.font = Math.round(footer * .36) + 'px "Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Lhasa Interiors  ·  ' + name + '  ·  Concept preview', footer*.4, height + footer*.63, canvas.width-footer*.8);
  const link = document.createElement('a');
  link.download = (name || 'Lhasa') + (three ? '-3D.png' : '-2D.png');
  link.href = canvas.toDataURL('image/png');
  link.click();
}
