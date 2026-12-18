import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60;
const recentCalls = new Map<string, number[]>();

type DetectedRoom = { name: string; kind: string; x: number; y: number; width: number; height: number; widthMeters: number | null; lengthMeters: number | null; confidence: number };

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'Automatic plan recognition is not configured yet. You can still trace the plan manually in the editor.' }, { status: 503 });
  let body: { dataUrl?: string; filename?: string; mimeType?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Could not read that floor plan.' }, { status: 400 }); }
  const { dataUrl = '', filename = '', mimeType = '' } = body;
  const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  const calls = (recentCalls.get(address) || []).filter((time) => now - time < 60_000);
  if (calls.length >= 3) return NextResponse.json({ error: 'Please wait a minute before analyzing another plan.' }, { status: 429 });
  calls.push(now); recentCalls.set(address, calls);
  if (!/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(dataUrl) || !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(mimeType) || !dataUrl.startsWith('data:' + mimeType + ';base64,') || !filename || filename.length > 160) {
    return NextResponse.json({ error: 'Upload a JPG, PNG, WebP or PDF floor plan to recognize its layout.' }, { status: 400 });
  }
  if (dataUrl.length > 14_000_000) return NextResponse.json({ error: 'This plan is too large to analyze. Keep it under 10 MB.' }, { status: 413 });

  const instructions = 'Read the uploaded residential 2D floor plan and return a JSON object with a rooms array. Each room must have name, kind (bedroom, kitchen, bathroom, prayer, living, dining, store, porch, or other), x, y, width, height as normalized values on a 0..1000 page coordinate system (origin top-left), widthMeters and lengthMeters as numbers only when explicitly printed on the drawing otherwise null, and confidence from 0 to 1. Bounding boxes should cover room interiors, not labels. Include clearly legible named rooms only; do not invent rooms. Do not infer compass directions, dimensions, doors, windows, or hidden geometry. Ignore furniture symbols. Return {"rooms":[]} when the plan cannot be understood. This is an approximate AI draft that people must verify; never describe it as exact.';
  const document = mimeType === 'application/pdf' ? { type: 'input_file', filename, file_data: dataUrl } : { type: 'input_image', image_url: dataUrl, detail: 'high' };
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_VASTU_MODEL || process.env.OPENAI_CHAT_MODEL || 'gpt-5.4-mini', instructions, input: [{ role: 'user', content: [{ type: 'input_text', text: 'Create a cautious editable room layout draft from this drawing.' }, document] }], text: { format: { type: 'json_object' } }, max_output_tokens: 1200, store: false }),
    });
    if (!response.ok) {
      const providerError = await response.json().catch(() => ({})) as { error?: { code?: string; type?: string } };
      const code = providerError.error?.code || providerError.error?.type || '';
      console.error('Vastu plan recognition provider rejected the request', { status: response.status, code });
      if (response.status === 401 || response.status === 403) return NextResponse.json({ error: 'Automatic plan recognition is not configured correctly on this server. You can continue with the editable plan tools.' }, { status: 503 });
      if (response.status === 429) return NextResponse.json({ error: 'The recognition service has reached its usage limit. Please try again later or use the editable plan tools.' }, { status: 503 });
      return NextResponse.json({ error: 'Plan recognition is temporarily unavailable. You can continue with the editable plan tools.' }, { status: 502 });
    }
    const data = await response.json();
    const output = (data.output || []).flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || []).filter((item: { type?: string }) => item.type === 'output_text').map((item: { text?: string }) => item.text || '').join('');
    const parsed = JSON.parse(output) as { rooms?: unknown[] };
    const candidates = (Array.isArray(parsed.rooms) ? parsed.rooms : []).slice(0, 24).filter((value) => value && typeof value === 'object') as Record<string, unknown>[];
    const coordinateValues = candidates.flatMap((room) => ['x', 'y', 'width', 'height'].map((key) => typeof room[key] === 'number' && Number.isFinite(room[key]) ? Math.abs(room[key] as number) : 0));
    const coordinateMax = Math.max(0, ...coordinateValues);
    // Vision models sometimes return normalized fractions (0..1) or percentages (0..100)
    // despite the requested 0..1000 page grid. Convert those variants before validation.
    const coordinateScale = coordinateMax > 0 && coordinateMax <= 1.5 ? 1000 : coordinateMax > 1.5 && coordinateMax <= 100 ? 10 : 1;
    const rooms: DetectedRoom[] = candidates.flatMap((room) => {
      const number = (key: string, fallback = 0) => typeof room[key] === 'number' && Number.isFinite(room[key]) ? room[key] as number : fallback;
      const x = Math.max(0, Math.min(1000, number('x') * coordinateScale)), y = Math.max(0, Math.min(1000, number('y') * coordinateScale));
      const width = Math.max(0, Math.min(1000 - x, number('width') * coordinateScale)), height = Math.max(0, Math.min(1000 - y, number('height') * coordinateScale));
      if (width < 25 || height < 25) return [];
      return [{ name: String(room.name || 'Room').slice(0, 50), kind: String(room.kind || 'other').toLowerCase().slice(0, 30), x, y, width, height, widthMeters: number('widthMeters', 0) || null, lengthMeters: number('lengthMeters', 0) || null, confidence: Math.max(0, Math.min(1, number('confidence', .45))) }];
    });
    return NextResponse.json({ rooms, draft: true, note: 'AI recognition is an approximate draft. Review room boundaries and dimensions in the 2D editor before creating the 3D view.' });
  } catch {
    return NextResponse.json({ error: 'The plan could not be recognized. You can still trace it manually in the 2D editor.' }, { status: 502 });
  }
}
