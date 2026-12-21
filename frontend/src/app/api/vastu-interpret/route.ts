import { NextResponse } from 'next/server';
export async function POST() {
  return NextResponse.json({ error: 'Automatic Vastu interpretation has been retired. Please book an expert consultation.' }, { status: 410 });
}
