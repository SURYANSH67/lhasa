import { isStudioAdmin } from '@/lib/studioSession';
import {localReportsEnabled,localPlan} from '@/lib/localVastuReports';
import { NextRequest, NextResponse } from 'next/server';
import { ensureVastuSchema, getVastuPool } from '@/lib/vastuDb';

export const runtime = 'nodejs';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const {id} = await params;
  if (!(await isStudioAdmin())) return NextResponse.json({error:'Admin access required.'},{status:403});
  const key = process.env.STUDIO_VASTU_REVIEW_KEY;
  if (!key || request.cookies.get('lhasa_vastu_review')?.value !== key) return NextResponse.json({ error: 'Studio review access is required.' }, { status: 401 });
  try {
    let row=localReportsEnabled()?localPlan(id):undefined;
    if(!localReportsEnabled()){
    await ensureVastuSchema();
    const [rows] = await getVastuPool().execute('SELECT plan_name, plan_mime, plan_blob FROM lhasa_vastu_reports WHERE id=? LIMIT 1', [id]);
    row = (rows as Array<{ plan_name: string; plan_mime: string; plan_blob: Buffer }>)[0];
    }
    if (!row) return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    const filename = row.plan_name.replace(/[\r\n"\\]/g, '_');
    return new NextResponse(new Uint8Array(row.plan_blob), { headers: { 'Content-Type': row.plan_mime, 'Content-Disposition': `attachment; filename="${filename}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return NextResponse.json({ error: 'Could not load the floor plan.' }, { status: 503 });
  }
}
