import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { ensureStudioSchema } from '@/lib/studioDb';
import { getVastuPool } from '@/lib/vastuDb';

export const runtime = 'nodejs';
const attempts = new Map<string, number[]>();
const channels = new Set(['whatsapp', 'email']);
const events = new Set(['enquiry_confirmation', 'estimate_notification', 'quote_delivery', 'consultation_confirmation', 'follow_up', 'customer_reminder', 'team_notification', 'lead_status_update']);

/** Adds an idempotent, consent-gated notification to the MySQL outbox. Delivery is a separate provider-backed worker. */
export async function POST(request: NextRequest) {
  const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  const recent = (attempts.get(address) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 20) return NextResponse.json({ error: 'Too many notification requests.' }, { status: 429 });
  recent.push(now); attempts.set(address, recent);
  try {
    const body = await request.json();
    const channel = String(body.channel || '').toLowerCase();
    const eventType = String(body.eventType || '');
    const recipient = String(body.recipient || '').trim().slice(0, 190);
    const key = String(body.idempotencyKey || '').trim().slice(0, 160);
    if (!channels.has(channel) || !events.has(eventType) || !recipient || !key) return NextResponse.json({ error: 'A valid channel, event, recipient, and idempotency key are required.' }, { status: 400 });
    if (body.consent !== true && eventType !== 'team_notification') return NextResponse.json({ queued: false, reason: 'No communication consent recorded.' }, { status: 200 });
    await ensureStudioSchema();
    const configured = channel === 'whatsapp'
      ? Boolean(process.env.META_WHATSAPP_TOKEN && process.env.META_PHONE_NUMBER_ID && process.env.META_GRAPH_API_VERSION)
      : Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
    const status = configured ? 'queued' : 'blocked_provider_setup';
    const pool = getVastuPool();
    const [result] = await pool.execute(
      `INSERT IGNORE INTO lhasa_notifications (id, lead_id, channel, event_type, status, payload, idempotency_key, scheduled_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [randomUUID(), body.leadId ? String(body.leadId).slice(0, 48) : null, channel, eventType, status, JSON.stringify({ recipient, consent: body.consent === true, templateKey: String(body.templateKey || eventType).slice(0, 100), variables: body.variables && typeof body.variables === 'object' ? body.variables : {} }), key, body.scheduledAt ? new Date(body.scheduledAt) : new Date(), new Date()]
    );
    const inserted = (result as { affectedRows?: number }).affectedRows === 1;
    return NextResponse.json({ queued: inserted, duplicate: !inserted, status: inserted ? status : 'already_queued', deliveryEnabled: configured }, { status: inserted ? 201 : 200 });
  } catch {
    return NextResponse.json({ error: 'Notification outbox is unavailable. Configure MYSQL_URL and initialize the studio database.' }, { status: 503 });
  }
}
