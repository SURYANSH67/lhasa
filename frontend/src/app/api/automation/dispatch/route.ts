import { customerMessage } from '@/lib/customerMessage';
import { isStudioAdmin } from '@/lib/studioSession';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { ensureStudioSchema } from '@/lib/studioDb';
import { getVastuPool } from '@/lib/vastuDb';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';

export const runtime = 'nodejs';
type Job = RowDataPacket & { id: string; lead_id: string | null; channel: 'whatsapp' | 'email'; event_type: string; payload: string | Record<string, unknown>; };

function isAuthorized(request: NextRequest) {
  const expected = process.env.AUTOMATION_CRON_SECRET || '';
  const provided = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  const a = Buffer.from(expected); const b = Buffer.from(provided);
  return !!expected && a.length === b.length && timingSafeEqual(a, b);
}

/** Call from a private scheduled job. Delivery is only attempted for queued, due, consented customer messages. */
export async function POST(request: NextRequest) {
  const local=process.env.NODE_ENV==='development';
  if (local && (request.headers.get('x-studio-request')!=='1' || !await isStudioAdmin()))
    return NextResponse.json({error:'Administrator required.'},{status:403});
  if (!local && !isAuthorized(request)) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const pool = getVastuPool();
  const pending=local?'local_pending':'queued';
  const active=local?'local_sending':'sending';
  const lead=local?request.nextUrl.searchParams.get('lead')||'':'';
  try {
    await ensureStudioSchema();
    // An interrupted request may already have reached the provider.
    const [expired]=await pool.execute<ResultSetHeader>(`UPDATE lhasa_notifications
      SET status='needs_review', error='Interrupted delivery. Check provider records before retrying.'
      WHERE status=? AND scheduled_at <= UTC_TIMESTAMP(3) - INTERVAL 5 MINUTE
      AND (?='' OR lead_id=?) LIMIT 100`,[active,lead,lead]);
    const [jobs]=await pool.execute<Job[]>(`SELECT id, lead_id, channel, event_type, payload
      FROM lhasa_notifications WHERE status=? AND scheduled_at<=UTC_TIMESTAMP(3)
      AND (?='' OR lead_id=?) ORDER BY scheduled_at,id LIMIT 20`,[pending,lead,lead]);
    let processed=0;
    let held=expired.affectedRows;
    let simulated=0;
    let sent = 0; let failed = 0; let skipped = 0;
    for (const job of jobs) {
      const payload = typeof job.payload === 'string' ? JSON.parse(job.payload) : job.payload;
      // Claim only the next message. Other jobs stay available if this worker stops.
      const [claim]=await pool.execute<ResultSetHeader>(`UPDATE lhasa_notifications
        SET status=?,scheduled_at=UTC_TIMESTAMP(3) WHERE id=? AND status=? AND scheduled_at<=UTC_TIMESTAMP(3)
        AND COALESCE(JSON_EXTRACT(payload,'$.attempts'),0)=?`,
        [active,job.id,pending,Number(payload.attempts || 0)]);
      if(!claim.affectedRows) continue;
      processed++;
      if (payload.consent !== true) { skipped++; await finishJob(pool, job, 'blocked_consent', 'Consent flag missing'); continue; }
      const message=customerMessage(job.channel,payload);
      if(!message || typeof payload.recipient!=='string' || !payload.recipient.trim()){
        skipped++;
        await finishJob(pool,job,'blocked_invalid','Incomplete notification');
        continue;
      }
      if(local){
        if(request.nextUrl.searchParams.has('fail')){
          await finishJob(pool,job,'failed','Simulated failure');
          failed++;
        } else {
          await finishJob(pool,job,'simulated',null);
          simulated++;
        }
        continue;
      }
      let providerId='';
      let uncertain=false;
      try {
        let response: Response;

        if (message.parameters) {
          if (!process.env.META_WHATSAPP_TOKEN || !process.env.META_PHONE_NUMBER_ID || !process.env.META_GRAPH_API_VERSION) throw new Error('WhatsApp provider is not configured.');
          const template = message.template==='estimate_notification' ? process.env.META_ESTIMATE_TEMPLATE :
            message.template==='consultation_confirmation' ? process.env.META_CONSULTATION_TEMPLATE : message.template;
          if(!template || !/^[a-z0-9_]+$/.test(template)) throw new Error('Missing approved WhatsApp template.');
          const variables = message.parameters;
          uncertain=true;
          response = await fetch(`https://graph.facebook.com/${process.env.META_GRAPH_API_VERSION}/${process.env.META_PHONE_NUMBER_ID}/messages`, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${process.env.META_WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: String(payload.recipient).replace(/\D/g, ''), type: 'template', template: { name: template, language: { code: process.env.META_TEMPLATE_LANGUAGE || 'en' }, ...(variables.length ? { components: [{ type: 'body', parameters: variables.map((text) => ({ type: 'text', text })) }] } : {}) } }) });
          if(response.status===429) uncertain=false;
          const result = await response.json();
          if (!response.ok) throw new Error(String(result?.error?.message || 'WhatsApp provider rejected the message.'));
          providerId = String(result?.messages?.[0]?.id || '');
        } else {
          if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error('Email provider is not configured.');
          uncertain=true;
          response = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Idempotency-Key': 'lhasa-'+job.id, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [String(payload.recipient)], subject: message.subject, text: message.body }) });
          if(response.status===429) uncertain=false;
          const result = await response.json();
          if (!response.ok) throw new Error(String(result?.message || 'Email provider rejected the message.'));
          providerId = String(result?.id || '');
        }

        if(!providerId.trim()) throw new Error('Missing receipt');
      } catch {
        if(uncertain){
          await finishJob(pool,job,'needs_review','Check provider records before retrying.');
          held++;
        } else {
          await finishJob(pool,job,'failed','Check provider configuration or rate limits.');
          failed++;
        }
        continue;
      }
      await finishJob(pool,job,'sent',null,providerId); sent++;
    }
    return NextResponse.json({ processed, held, sent, simulated, failed, skipped });
  } catch {
    return NextResponse.json({ error: 'Automation queue could not be processed. Verify MySQL setup.' }, { status: 503 });
  }
}

async function finishJob(pool: ReturnType<typeof getVastuPool>, job: Job, status: string, error: string | null, providerId = '') {
  const payload = typeof job.payload === 'string' ? JSON.parse(job.payload) : job.payload;
  const recipient = String(payload.recipient || '').slice(0, 190);
  const consent = payload.consent === true;
  const now = new Date();
  const attempts=Number(payload.attempts || 0)+1;
  const retry=status==='failed' && attempts<4;
  const db=await pool.getConnection();
  try {
    await db.beginTransaction();
    const [update]=await db.execute<ResultSetHeader>(`UPDATE lhasa_notifications SET status=?,sent_at=?,error=?,payload=JSON_SET(payload,'$.attempts',CAST(? AS UNSIGNED)),
    scheduled_at=IF(?,TIMESTAMPADD(MINUTE,?,UTC_TIMESTAMP()),scheduled_at) WHERE id=? AND status=?`,
    [retry?(process.env.NODE_ENV==='development'?'local_pending':'queued'):status,status==='sent'?now:null,error,attempts,retry,Math.pow(5,attempts-1),job.id,process.env.NODE_ENV==='development'?'local_sending':'sending']);
    if(!update.affectedRows) throw new Error('Notification claim expired');
    await db.execute(`INSERT INTO lhasa_message_logs (id, lead_id, channel, template_key, recipient, consent_snapshot, status, provider_id, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [randomUUID(), job.lead_id, job.channel, String(payload.templateKey || job.event_type).slice(0, 100), recipient, consent, status, providerId || null, error, now]);
    await db.commit();
  } catch(error) {
    await db.rollback();
    throw error;
  } finally {
    db.release();
  }
}
