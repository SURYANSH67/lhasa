import { NextRequest, NextResponse } from 'next/server';
import { BookingError, openBooking, validateCustomer } from '@/lib/vastuBookingPayment';
export const runtime = 'nodejs';
const attempts = new Map<string, { count: number; until: number }>();
export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  attempts.forEach((item, key) => { if (item.until < now) attempts.delete(key); });
  const entry = attempts.get(ip);
  if ((entry?.count || 0) >= 10 || (!entry && attempts.size >= 10000)) return NextResponse.json({ error: 'Please try again later.' }, { status: 429 });
  attempts.set(ip, { count: (entry?.count || 0) + 1, until: entry?.until || now + 600000 });
  if (Number(request.headers.get('content-length') || 0) > 6 * 1024 * 1024) return NextResponse.json({ error: 'Upload is too large.' }, { status: 413 });
  try {
    const form = await request.formData();
    const raw: Record<string, unknown> = {};
    for (const key of ['type','slot','name','phone','email','location']) raw[key] = form.get(key);
    raw.consent = form.get('consent') === 'true';
    const plan = form.get('plan');
    return NextResponse.json(await openBooking(validateCustomer(raw), plan instanceof File ? plan : null));
  } catch (error) {
    return NextResponse.json({ error: error instanceof BookingError ? error.message : 'Could not start the booking. Please try again.' }, { status: error instanceof BookingError ? error.status : 503 });
  }
}
