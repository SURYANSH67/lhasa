import { NextResponse } from 'next/server';
import { BookingError, reconcileBooking } from '@/lib/vastuBookingPayment';
import { configured } from '@/lib/vastuCheckout';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!configured()) return NextResponse.json({ error: 'Payment verification unavailable.' }, { status: 503 });
  try {
    const { ref, payment, signature } = await request.json();
    if (typeof ref !== 'string' || !/^[a-f0-9-]{36}$/.test(ref) || (payment && (typeof payment !== 'string' || typeof signature !== 'string'))) throw new BookingError('Invalid payment reference.');
    return NextResponse.json(await reconcileBooking('id', ref, payment ? { payment, signature } : undefined));
  } catch (e) { return NextResponse.json({ error: e instanceof BookingError ? e.message : 'Verification unavailable. Check your booking status before retrying.' }, { status: e instanceof BookingError ? e.status : 503 }); }
}
