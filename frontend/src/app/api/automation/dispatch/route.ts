import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { ensureStudioSchema } from '@/lib/studioDb';
import { getVastuPool } from '@/lib/vastuDb';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';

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
  if (!isAuthorized(request)) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  const pool = getVastuPool();
  let connection: PoolConnection | undefined;
  try {
    await ensureStudioSchema();
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.query<Job[]>(`SELECT id, lead_id, channel, event_type, payload FROM lhasa_notifications WHERE status = 'queued' AND scheduled_at <= UTC_TIMESTAMP(3) ORDER BY scheduled_at LIMIT 20 FOR UPDATE SKIP LOCKED`);
    const jobs = rows;
    if (jobs.length) {
      const ids = jobs.map((job) => job.id);
      await connection.query(`UPDATE lhasa_notifications SET status = 'sending' WHERE id IN (${ids.map(() => '?').join(',')})`, ids);
    }
    await connection.commit();
    let sent = 0; let failed = 0; let skipped = 0;
    for (const job of jobs) {
      const payload = typeof job.payload === 'string' ? JSON.parse(job.payload) : job.payload;
      if (payload.consent !== true) { skipped++; await finishJob(pool, job, 'blocked_consent', 'Consent flag missing'); continue; }
      try {
        let response: Response;
        let providerId = '';
        if (job.channel === 'whatsapp') {
          if (!process.env.META_WHATSAPP_TOKEN || !process.env.META_PHONE_NUMBER_ID || !process.env.META_GRAPH_API_VERSION) throw new Error('WhatsApp provider is not configured.');
          const variables = payload.variables && typeof payload.variables === 'object' ? Object.values(payload.variables as Record<string, unknown>).map(String) : [];
          response = await fetch(`https://graph.facebook.com/${process.env.META_GRAPH_API_VERSION}/${process.env.META_PHONE_NUMBER_ID}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.META_WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: String(payload.recipient).replace(/\D/g, ''), type: 'template', template: { name: String(payload.templateKey), language: { code: process.env.META_TEMPLATE_LANGUAGE || 'en' }, ...(variables.length ? { components: [{ type: 'body', parameters: variables.map((text) => ({ type: 'text', text })) }] } : {}) } }) });
          const result = await response.json();
          if (!response.ok) throw new Error(String(result?.error?.message || 'WhatsApp provider rejected the message.'));
          providerId = String(result?.messages?.[0]?.id || '');
        } else {
          if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error('Email provider is not configured.');
          const variables = payload.variables && typeof payload.variables === 'object' ? payload.variables as Record<string, unknown> : {};
          response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [String(payload.recipient)], subject: String(variables.subject || 'A message from Lhasa Interiors'), text: String(variables.body || `You have an update from Lhasa Interiors (${job.event_type}).`) }) });
          const result = await response.json();
          if (!response.ok) throw new Error(String(result?.message || 'Email provider rejected the message.'));
          providerId = String(result?.id || '');
        }
        await finishJob(pool, job, 'sent', null, providerId); sent++;
      } catch (error) { await finishJob(pool, job, 'failed', error instanceof Error ? error.message.slice(0, 500) : 'Provider error'); failed++; }
    }
    return NextResponse.json({ processed: jobs.length, sent, failed, skipped });
  } catch {
    if (connection) await connection.rollback().catch(() => undefined);
    return NextResponse.json({ error: 'Automation queue could not be processed. Verify MySQL setup.' }, { status: 503 });
  } finally { connection?.release(); }
}

async function finishJob(pool: ReturnType<typeof getVastuPool>, job: Job, status: string, error: string | null, providerId = '') {
  const payload = typeof job.payload === 'string' ? JSON.parse(job.payload) : job.payload;
  const recipient = String(payload.recipient || '').slice(0, 190);
  const consent = payload.consent === true;
  const now = new Date();
  await pool.execute('UPDATE lhasa_notifications SET status = ?, sent_at = ?, error = ? WHERE id = ?', [status, status === 'sent' ? now : null, error, job.id]);
  await pool.execute(`INSERT INTO lhasa_message_logs (id, lead_id, channel, template_key, recipient, consent_snapshot, status, provider_id, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [job.id, job.lead_id, job.channel, String(payload.templateKey || job.event_type).slice(0, 100), recipient, consent, status, providerId || null, error, now]);
}
