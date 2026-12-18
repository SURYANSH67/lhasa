import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const place = process.env.GOOGLE_PLACE_ID?.trim() || 'ChIJBegiYjXvDDkRVZ8FVEMSuiU';
  const unavailable = () => new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  if (!key) return unavailable();
  try {
    const result = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(place), {
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews,attributions',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!result.ok) return unavailable();
    const data = await result.json();
    if (!data.googleMapsUri || !data.reviews?.length) return unavailable();
    return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return unavailable();
  }
}
