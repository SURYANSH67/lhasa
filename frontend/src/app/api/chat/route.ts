import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const instructions = `You are Lhasa, the website assistant for Lhasa Interiors, an interior design studio serving Delhi NCR. Help visitors understand residential and commercial interior design, modular kitchens, renovation, consultations, quotations, and the site's preliminary Vastu planner. Be warm, concise, and ask one useful follow-up question when needed. Do not invent prices, project availability, guarantees, or company policies. For a quote, point to /get-a-quote; for a consultation, /consultation; for preliminary room-direction guidance, /vastu-planner. Vastu is traditional guidance, not scientific or architectural certification; never make health, financial, or guaranteed outcome claims. For a plan-specific or complex question, recommend human review via WhatsApp at +91 84483 33561 (https://wa.me/918448333561). You cannot book appointments or submit forms on the visitor's behalf. Do not request sensitive personal information.`;

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'The chat assistant is not connected yet. Please contact our team on WhatsApp.' }, { status: 503 });
  }

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Please send a valid message.' }, { status: 400 }); }
  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 12) {
    return NextResponse.json({ error: 'Please send up to 12 recent chat messages.' }, { status: 400 });
  }
  const safeMessages = messages.filter((message): message is { role: 'user' | 'assistant'; content: string } =>
    !!message && typeof message === 'object' && ['user', 'assistant'].includes((message as { role?: string }).role || '') &&
    typeof (message as { content?: unknown }).content === 'string' && (message as { content: string }).content.length <= 1200
  );
  if (safeMessages.length !== messages.length || safeMessages[safeMessages.length - 1]?.role !== 'user') {
    return NextResponse.json({ error: 'Please send a message under 1,200 characters.' }, { status: 400 });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || 'gpt-5.4-mini',
        instructions,
        input: safeMessages.map(({ role, content }) => ({ role, content })),
        max_output_tokens: 350,
        store: false,
      }),
    });
    if (!response.ok) return NextResponse.json({ error: 'The assistant is temporarily unavailable. Please try again or contact us on WhatsApp.' }, { status: 502 });
    const data = await response.json();
    const answer = (data.output || []).flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || [])
      .filter((item: { type?: string }) => item.type === 'output_text')
      .map((item: { text?: string }) => item.text || '').join('\n').trim();
    if (!answer) return NextResponse.json({ error: 'I could not prepare an answer just now. Please try again.' }, { status: 502 });
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ error: 'The assistant is temporarily unavailable. Please try again or contact us on WhatsApp.' }, { status: 502 });
  }
}
