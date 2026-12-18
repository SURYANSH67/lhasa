import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60;
const recentCalls = new Map<string, number[]>();

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'AI interpretation is not configured.' }, { status: 503 });
  let body: { dataUrl?: string; filename?: string; mimeType?: string; north?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid plan upload.' }, { status: 400 }); }
  const { dataUrl = '', filename = '', mimeType = '', north = 'unknown' } = body;
  const clientAddress = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  const calls = (recentCalls.get(clientAddress) || []).filter((time) => now - time < 60_000);
  if (calls.length >= 3) return NextResponse.json({ error: 'Please wait a minute before requesting another AI reading.' }, { status: 429 });
  calls.push(now); recentCalls.set(clientAddress, calls);
  if (!/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(dataUrl) || !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(mimeType) || !dataUrl.startsWith(`data:${mimeType};base64,`) || !['Top', 'Right', 'Bottom', 'Left'].includes(north) || !filename || filename.length > 160) {
    return NextResponse.json({ error: 'Upload a JPG, PNG, WebP or PDF plan to request interpretation.' }, { status: 400 });
  }
  const base64 = dataUrl.split(',')[1];
  if (base64.length > 14_000_000) return NextResponse.json({ error: 'Plan is too large for AI interpretation. Keep it under 10 MB.' }, { status: 413 });

  const instructions = `You are producing a cautious draft visual reading of an uploaded residential floor-plan drawing for Lhasa Interiors. You are not a licensed architect or Vastu authority. Clearly call this an AI visual interpretation, not a rule-based analysis. Only describe visible drawing features and possible room labels; do not claim you can reliably detect compass direction, dimensions, or construction details. The client says north is toward ${north} on the page, but treat this as user-provided and unverified. Give at most 5 short bullets: visible room labels and approximate positions relative to the user-supplied north; what is uncertain; up to 2 optional traditional Vastu considerations only when the drawing clearly supports them; and what an architect should verify. Do not provide a score. Do not present Vastu traditions as scientifically validated, guaranteed, or authoritative architectural advice. Say when the plan is unclear. Keep the answer under 160 words.`;
  const document = mimeType === 'application/pdf'
    ? { type: 'input_file', filename, file_data: dataUrl }
    : { type: 'input_image', image_url: dataUrl, detail: 'high' };
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_VASTU_MODEL || process.env.OPENAI_CHAT_MODEL || 'gpt-5.4-mini', instructions, input: [{ role: 'user', content: [{ type: 'input_text', text: 'Provide the separate AI visual interpretation draft for this plan. The north direction is only the user-supplied orientation above.' }, document] }], max_output_tokens: 250, store: false }),
    });
    if (!response.ok) return NextResponse.json({ error: 'AI interpretation is temporarily unavailable. Your rule-based report can still be saved.' }, { status: 502 });
    const data = await response.json();
    const text = (data.output || []).flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || []).filter((item: { type?: string }) => item.type === 'output_text').map((item: { text?: string }) => item.text || '').join('\n').trim();
    return text ? NextResponse.json({ text }) : NextResponse.json({ error: 'No interpretation was returned. You can still save the rule-based report.' }, { status: 502 });
  } catch {
    return NextResponse.json({ error: 'AI interpretation is temporarily unavailable. Your rule-based report can still be saved.' }, { status: 502 });
  }
}
