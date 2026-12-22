import { isStudioAdmin } from '@/lib/studioSession';
import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { ensureStudioSchema } from '@/lib/studioDb';
import { ensureVastuSchema } from '@/lib/vastuDb';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!(await isStudioAdmin())) return NextResponse.json({error:'Admin access required.'},{status:403});
  const expected = process.env.STUDIO_VASTU_REVIEW_KEY || '';
  const provided = request.cookies.get('lhasa_vastu_review')?.value || '';
  const a = Buffer.from(expected); const b = Buffer.from(provided);
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: 'Unlock studio Vastu report access first.' }, { status: 401 });
  try {
    await ensureVastuSchema();
    await ensureStudioSchema();
    return NextResponse.json({ ok: true, message: 'Studio MySQL tables are ready.' });
  } catch {
    return NextResponse.json({ error: 'MySQL setup failed. Check the server MYSQL_URL and database permissions.' }, { status: 503 });
  }
}
