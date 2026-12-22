import { customerMessage } from '@/lib/customerMessage';
import type { RowDataPacket } from 'mysql2/promise';
import { NextResponse } from 'next/server';
import { isStudioAdmin } from '@/lib/studioSession';
import { getVastuPool } from '@/lib/vastuDb';

export const dynamic='force-dynamic';

// Only server transactions can create customer messages.
export async function GET() {
  if (!await isStudioAdmin()) return NextResponse.json({error:'Administrator access required.'},{status:403});
  const local=process.env.NODE_ENV==='development';
  const [rows]=await getVastuPool().query<RowDataPacket[]>(`SELECT ${local?'payload,':''} id,channel,event_type,status,scheduled_at,created_at,
    COALESCE(JSON_EXTRACT(payload,'$.attempts'),0) AS attempts FROM lhasa_notifications ORDER BY (status='needs_review') DESC, created_at DESC LIMIT 100`);
  const jobs=rows.map(({payload,...job})=>{
    if(!local || !payload) return job;
    const data=typeof payload==='string'?JSON.parse(payload):payload;
    return {...job,preview:customerMessage(job.channel,data)};
  });
  const [history]=await getVastuPool().query(`SELECT id,channel,template_key,status,created_at FROM lhasa_message_logs ORDER BY created_at DESC LIMIT 100`);
  return NextResponse.json({jobs,history},{headers:{'Cache-Control':'no-store'}});
}
