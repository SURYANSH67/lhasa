import { isStudioAdmin } from '@/lib/studioSession';
import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';

export const runtime = 'nodejs';
const recentAttempts = new Map<string, number[]>();

export async function POST(request: NextRequest) {
  if (!(await isStudioAdmin())) return NextResponse.json({error:'Admin access required.'},{status:403});
  const expected = process.env.STUDIO_VASTU_REVIEW_KEY;
  if (!expected) return NextResponse.json({ error: 'Studio report access is not configured.' }, { status: 503 });
  const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  const attempts = (recentAttempts.get(address) || []).filter((time) => now - time < 5 * 60_000);
  if (attempts.length >= 10) return NextResponse.json({ error: 'Too many attempts. Wait five minutes and try again.' }, { status: 429 });
  attempts.push(now); recentAttempts.set(address, attempts);
  let accessKey = '';
  try { accessKey = String((await request.json()).accessKey || ''); } catch { /* Return generic denial below. */ }
  const provided = Buffer.from(accessKey);
  const expectedBytes = Buffer.from(expected);
  if (provided.length !== expectedBytes.length || !timingSafeEqual(provided, expectedBytes)) {
    return NextResponse.json({ error: 'The studio access key is incorrect.' }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set('lhasa_vastu_review', expected, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api', maxAge: 4 * 60 * 60 });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set('lhasa_vastu_review', '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api', maxAge: 0 });
  response.cookies.set('lhasa_vastu_review', '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/vastu-reports', maxAge: 0 });
  return response;
}
