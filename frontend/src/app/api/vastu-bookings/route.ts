import { publicOptions } from '@/lib/vastuBookings';
import { configured } from '@/lib/vastuCheckout';
import { NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try { return NextResponse.json({ ...await publicOptions(), checkoutEnabled: configured() }); }
  catch { return NextResponse.json({ error: 'Appointments are temporarily unavailable.' }, { status: 503 }); }
}
