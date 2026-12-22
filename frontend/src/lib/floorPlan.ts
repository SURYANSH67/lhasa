import sharp from 'sharp';

export const requestLimit = 6 * 1024 * 1024;
export const planLimit = 5 * 1024 * 1024;

export async function boundedForm(request: Request, limit = requestLimit) {
  if (!request.body) throw new TypeError();
  const reader = request.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(new Uint8Array(value));
    }
  } finally {
    reader.releaseLock();
  }
  return new Response(new Blob(chunks), {headers:{'Content-Type':request.headers.get('content-type') || ''}}).formData();
}

export function planFormat(bytes: Buffer) {
  if (bytes.subarray(0,5).toString() === '%PDF-') return {mime:'application/pdf', filename:'floor-plan.pdf'};
  if (bytes[0]===255 && bytes[1]===216 && bytes[2]===255) return {mime:'image/jpeg', filename:'floor-plan.jpg'};
  if (bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return {mime:'image/png', filename:'floor-plan.png'};
  return null;
}

export async function validatePlan(bytes: Buffer, limit = planLimit) {
  if (bytes.length > limit) return null;
  const format = planFormat(bytes);
  if (!format) return null;
  if (format.mime === 'application/pdf') {
    const header = bytes.subarray(0,10).toString('latin1');
    const tail = bytes.subarray(-1024).toString('latin1');
    const end = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(tail);
    if (!/^%PDF-(1\.[0-7]|2\.0)[\r\n]/.test(header) || !end) return null;
    const offset = Number(end[1]);
    if (!/^(xref\s|\d+\s+\d+\s+obj\b)/.test(bytes.subarray(offset,offset+64).toString('latin1'))) return null;
  } else {
    try {
      const image = sharp(bytes,{limitInputPixels:32_000_000,failOn:'warning'});
      const info = await image.metadata();
      if ((info.pages || 1)>1 || 'image/'+info.format !== format.mime) return null;
      await image.resize(64,64,{fit:'inside'}).raw().toBuffer();
    } catch { return null; }
  }
  return format;
}
