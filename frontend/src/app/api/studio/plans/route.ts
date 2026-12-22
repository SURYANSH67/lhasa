import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { currentStaff } from '@/lib/studioSession';
import { getVastuPool } from '@/lib/vastuDb';
import { readPlan, storePlan } from '@/lib/enquiryPlan';

const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function GET(req: NextRequest) {
  if (!await currentStaff()) return new Response(null,{status:401});
  const lead = req.nextUrl.searchParams.get('lead');
  const id = req.nextUrl.searchParams.get('id');
  if (!lead) return new Response(null,{status:400});
  const db = getVastuPool();
  if (!id) {
    const [files] = await db.execute<RowDataPacket[]>(
      'SELECT id,file_name AS name,mime_type AS mime FROM lhasa_floor_plans WHERE lead_id=? ORDER BY created_at DESC',[lead]);
    return NextResponse.json(files,{headers});
  }
  const [rows] = await db.execute<RowDataPacket[]>(
    'SELECT file_blob,mime_type,file_name FROM lhasa_floor_plans WHERE lead_id=? AND id=?',[lead,id]);
  const file = rows[0];
  if (!file) return new Response(null,{status:404});
  const disposition = req.nextUrl.searchParams.has('download') ? 'attachment' : 'inline';
  return new Response(new Uint8Array(file.file_blob),{headers:{
    ...headers,'Content-Type':file.mime_type,'Cross-Origin-Resource-Policy':'same-origin',
    'Content-Disposition':disposition+"; filename*=UTF-8''"+encodeURIComponent(file.file_name).replace(/'/g,'%27'),
  }});
}

export async function POST(req: NextRequest) {
  if (req.headers.get('x-studio-request')!=='1' || !await currentStaff()) return new Response(null,{status:401});
  const lead = req.nextUrl.searchParams.get('lead');
  if (!lead) return new Response(null,{status:400});
  const db = getVastuPool();
  const [rows] = await db.execute<RowDataPacket[]>('SELECT id FROM lhasa_leads WHERE id=?',[lead]);
  if (!rows.length) return new Response(null,{status:404});
  const upload = await readPlan(req).catch(()=>null);
  if (!upload?.plan) return new Response(null,{status:400});
  return NextResponse.json(await storePlan(db,lead,upload.plan),{headers});
}
