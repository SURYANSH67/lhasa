import { NextRequest, NextResponse } from 'next/server';
import { studioChatGuide } from '@/lib/studioChatGuide';

export const runtime = 'nodejs';
const requests = new Map<string, { count: number; until: number }>();
const windowMs = 60_000;

function allowAI(request: NextRequest) {
  const now = Date.now();
  requests.forEach((entry, key) => { if (entry.until <= now) requests.delete(key); });
  const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const entry = requests.get(address);
  if (entry && entry.count >= 12) return false;
  if (!entry && requests.size >= 10000) return false;
  requests.set(address, { count: (entry?.count || 0) + 1, until: entry?.until || now + windowMs });
  return true;
}

async function readChatBody(request: NextRequest): Promise<unknown> {
  const limit = 32_768;
  if (Number(request.headers.get('content-length') || 0) > limit || !request.body) throw new Error('Invalid body');
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error('Invalid body');
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

const instructions = `You are Lhasa, the website assistant for Lhasa Interiors, an interior design studio serving Delhi NCR. Help visitors understand residential and commercial interior design, modular kitchens, renovation, consultations, quotations, and the site's preliminary Vastu planner. Be warm, concise, and ask one useful follow-up question when needed. Do not invent prices, project availability, guarantees, or company policies. For a quote, point to /get-a-quote; for a consultation, /consultation; for preliminary room-direction guidance, /vastu-planner. Vastu is traditional guidance, not scientific or architectural certification; never make health, financial, or guaranteed outcome claims. For a plan-specific or complex question, recommend human review via WhatsApp at +91 84483 33561 (https://wa.me/918448333561). You cannot book appointments or submit forms on the visitor's behalf. Do not request sensitive personal information.`;

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  let body: unknown;
  try { body = await readChatBody(request); } catch { return NextResponse.json({ error: 'Please send a valid message.' }, { status: 400 }); }
  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 12) {
    return NextResponse.json({ error: 'Please send up to 12 recent chat messages.' }, { status: 400 });
  }
  const safeMessages = messages.filter((message): message is { role: 'user' | 'assistant'; content: string } =>
    !!message && typeof message === 'object' && ['user', 'assistant'].includes((message as { role?: string }).role || '') &&
    typeof (message as { content?: unknown }).content === 'string' && (message as { content: string }).content.length <= ((message as { role: string }).role === 'user' ? 1200 : 4000)
  );
  if (safeMessages.length !== messages.length || safeMessages[safeMessages.length - 1]?.role !== 'user') {
    return NextResponse.json({ error: 'Please send a message under 1,200 characters.' }, { status: 400 });
  }

  const question = safeMessages[safeMessages.length - 1].content.trim();
  if (!question) return NextResponse.json({ error: 'Please enter a message.' }, { status: 400 });
  const guide = () => NextResponse.json({ answer: studioChatGuide(question), mode: 'guide' });
  if (!apiKey || !allowAI(request)) return guide();

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || 'gpt-5.4-mini',
        instructions,
        input: safeMessages.map(({ role, content }) => ({ role, content })),
        max_output_tokens: 1000,
        store: false,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      console.warn('Chat provider request failed', { status: response.status });
      return guide();
    }
    const data = await response.json();
    const answer = (data.output || []).flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || [])
      .filter((item: { type?: string }) => item.type === 'output_text')
      .map((item: { text?: string }) => item.text || '').join('\n').trim();
    if (!answer) return guide();
    return NextResponse.json({ answer: answer.slice(0, 4000), mode: 'ai' });
  } catch {
    console.warn('Chat provider unavailable');
    return guide();
  }
}
