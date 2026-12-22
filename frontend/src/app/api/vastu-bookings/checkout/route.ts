import { boundedForm, requestLimit } from '@/lib/floorPlan';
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
  if (Number(request.headers.get('content-length') || 0) > requestLimit) return NextResponse.json({ error: 'Upload is too large.' }, { status: 413 });
  try {
    const form = await boundedForm(request).catch(()=>{throw new BookingError('Invalid booking form.');});
    if (!form) throw new BookingError('Upload is too large.',413);
    if (form.getAll('plan').length>1 || Array.from(form.entries()).some(([key,value])=>value instanceof File && key!=='plan'))
      throw new BookingError('Choose only one floor plan.');
    const raw: Record<string, unknown> = {};
    for (const key of ['type','slot','name','phone','email','location']) raw[key] = form.get(key);
    raw.consent = form.get('consent') === 'true';
    const plan = form.get('plan');
    return NextResponse.json(await openBooking(validateCustomer(raw), plan instanceof File ? plan : null));
  } catch (error) {
    return NextResponse.json({ error: error instanceof BookingError ? error.message : 'Could not start the booking. Please try again.' }, { status: error instanceof BookingError ? error.status : 503 });
  }
}
