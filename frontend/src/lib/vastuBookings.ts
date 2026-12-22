import { randomUUID, timingSafeEqual } from 'node:crypto';
import { getVastuPool } from './vastuDb';
import { localReportsEnabled } from './localVastuReports';
import { ensureStudioSchema } from './studioDb';

export const consultationTypes = ['online', 'studio', 'onsite'] as const;
export type ConsultationType = typeof consultationTypes[number];
export const typeLabels: Record<ConsultationType, string> = {
  online: 'Online consultation', studio: 'Studio consultation', onsite: 'On-site visit',
};
const defaults: Record<ConsultationType, number> = { online: 9900, studio: 19900, onsite: 49900 };
export type Slot = { id: string; type: ConsultationType; starts: string; expert: string; instructions: string; booking_id: string | null; held_until: number | null };
export type Booking = { id: string; type: ConsultationType; slot_id: string; starts: string; name: string; phone: string; email: string; location: string; consent: number; fee: number; status: string; payment: string | null; order_id: string | null; test_mode: number; created: number; plan_name: string; plan_mime: string };
type Arg = string | number | Buffer | null;
type Sqlite = { exec(sql: string): void; close(): void; prepare(sql: string): { all(...args: Arg[]): unknown[]; run(...args: Arg[]): { changes: number } } };
type Query = { rows<T>(sql: string, args?: Arg[]): Promise<T[]>; run(sql: string, args?: Arg[]): Promise<number> };
const schema = [
  'CREATE TABLE IF NOT EXISTS lhasa_vc_payment_events (event_id VARCHAR(100) PRIMARY KEY, kind VARCHAR(12) NOT NULL, payment_id VARCHAR(80) NOT NULL, order_id VARCHAR(80), amount BIGINT NOT NULL, test_mode INTEGER NOT NULL, recorded BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS lhasa_vc_types (type VARCHAR(20) PRIMARY KEY, fee BIGINT NOT NULL, active INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS lhasa_vc_slots (id VARCHAR(48) PRIMARY KEY, type VARCHAR(20) NOT NULL, starts VARCHAR(16) NOT NULL, expert VARCHAR(100) NOT NULL, instructions TEXT NOT NULL, booking_id VARCHAR(48), held_until BIGINT, UNIQUE(type, starts), UNIQUE(expert, starts))',
  'CREATE TABLE IF NOT EXISTS lhasa_vc_bookings (id VARCHAR(48) PRIMARY KEY, type VARCHAR(20) NOT NULL, slot_id VARCHAR(48) NOT NULL, starts VARCHAR(16) NOT NULL, name VARCHAR(160) NOT NULL, phone VARCHAR(24) NOT NULL, email VARCHAR(190) NOT NULL, location VARCHAR(300) NOT NULL, consent INTEGER NOT NULL, fee BIGINT NOT NULL, status VARCHAR(32) NOT NULL, payment VARCHAR(80) UNIQUE, order_id VARCHAR(80) UNIQUE, test_mode INTEGER NOT NULL, created BIGINT NOT NULL, plan_name VARCHAR(255) NOT NULL, plan_mime VARCHAR(80) NOT NULL, plan LONGBLOB)',
];
let chain: Promise<unknown> = Promise.resolve();
async function local<T>(fn: () => Promise<T>): Promise<T> {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
}
async function ready(q: Query) {
  for (const sql of schema) await q.run(sql);
  for (const type of consultationTypes) {
    if (!(await q.rows('SELECT type FROM lhasa_vc_types WHERE type=?', [type])).length) {
      try { await q.run('INSERT INTO lhasa_vc_types(type,fee,active) VALUES(?,?,1)', [type, defaults[type]]); }
      catch (error) { if (!(await q.rows('SELECT type FROM lhasa_vc_types WHERE type=?', [type])).length) throw error; }
    }
  }
}
export async function database<T>(fn: (q: Query) => Promise<T>): Promise<T> {
  if (localReportsEnabled()) return local(async () => {
    const fs = await import('node:fs'); const path = await import('node:path');
    const dir = path.join(process.cwd(), '.private-vastu');
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const sqlite = process.getBuiltinModule('node:sqlite') as { DatabaseSync: new (file: string) => Sqlite };
    const db = new sqlite.DatabaseSync(path.join(dir, 'consultations.sqlite3'));
    const q: Query = {
      rows: async <R>(sql: string, args: Arg[] = []) => db.prepare(sql).all(...args) as R[],
      run: async (sql, args = []) => Number(db.prepare(sql).run(...args).changes),
    };
    try {
      db.exec('PRAGMA busy_timeout=4000');
      await ready(q);
      db.exec('BEGIN IMMEDIATE');
      try { const result = await fn(q); db.exec('COMMIT'); return result; }
      catch (e) { db.exec('ROLLBACK'); throw e; }
    } finally { db.close(); }
  });
  const pool = getVastuPool();
  await ensureStudioSchema();
  const conn = await pool.getConnection();
  const q: Query = {
    rows: async <R>(sql: string, args: Arg[] = []) => (await conn.execute(sql, args))[0] as R[],
    run: async (sql, args = []) => ((await conn.execute(sql, args))[0] as { affectedRows: number }).affectedRows || 0,
  };
  try {
    await ready(q);
    await conn.beginTransaction();
    try { const result = await fn(q); await conn.commit(); return result; }
    catch (e) { await conn.rollback(); throw e; }
  } finally { conn.release(); }
}
export function isType(value: unknown): value is ConsultationType {
  return typeof value === 'string' && (consultationTypes as readonly string[]).includes(value);
}
export function validStart(value: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return false;
  const ms = Date.parse(value + ':00+05:30');
  return Number.isFinite(ms) && ms > Date.now() && new Date(ms + 19800000).toISOString().slice(0, 16) === value;
}
export function authorized(cookie: string | undefined) {
  const expected = process.env.STUDIO_VASTU_REVIEW_KEY || '';
  const a = Buffer.from(expected), b = Buffer.from(cookie || '');
  return !!expected && a.length === b.length && timingSafeEqual(a, b);
}
export async function publicOptions() {
  return database(async q => ({
    types: await q.rows<{ type: ConsultationType; fee: number; active: number }>('SELECT * FROM lhasa_vc_types'),
    slots: (await q.rows<Slot>('SELECT * FROM lhasa_vc_slots ORDER BY starts')).filter(s =>
      validStart(s.starts) && (!s.booking_id || (s.held_until !== null && s.held_until < Date.now())))
      .map(({ id, type, starts }) => ({ id, type, starts })),
  }));
}
export async function queueConfirmation(q: Query, b: Booking, instructions: string, revision = 'paid') {
  if (b.test_mode || localReportsEnabled()) return;
  const label = typeLabels[b.type];
  const body = `Your ${label} is booked.\nReference: ${b.id}\nAppointment: ${b.starts.replace('T', ' ')} IST\n${instructions}\nPayment: ₹${b.fee / 100}\nLhasa Interiors`;
  const channels: { channel: string; recipient: string; templateKey: string; variables: Record<string, string> }[] = [
    { channel: 'email', recipient: b.email, templateKey: 'vastu_booking_confirmation', variables: { subject: 'Your Lhasa Interiors Vastu consultation', body } },
  ];
  if (b.consent && process.env.META_VASTU_BOOKING_TEMPLATE) channels.push({
    channel: 'whatsapp', recipient: '91' + b.phone, templateKey: process.env.META_VASTU_BOOKING_TEMPLATE,
    variables: { name: b.name, type: label, time: b.starts.replace('T', ' ') + ' IST', reference: b.id, instructions },
  });
  for (const item of channels) {
    const payload = JSON.stringify({ ...item, consent: true });
    await q.run('INSERT INTO lhasa_notifications(id,lead_id,channel,event_type,status,payload,idempotency_key,scheduled_at,created_at) VALUES(?,NULL,?,?,?,?,?,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3))',
      [randomUUID(), item.channel, 'consultation_confirmation', 'queued', payload, 'vastu:' + b.id + ':' + revision + ':' + item.channel]);
  }
}

// Booking and CRM changes share the same MySQL transaction. The booking UUID
// is also the lead ID, so no matching by unverified customer phone is needed.
export async function syncVastuLead(q: Query, booking: Booking, event: string, actor: string | null = null) {
  if (localReportsEnabled() || !booking.payment) return;
  const [lead] = await q.rows<{payload: {history?: unknown[]}}>(
    'SELECT payload FROM lhasa_leads WHERE id=? FOR UPDATE',[booking.id]);
  const scheduled = booking.status === 'Confirmed';
  const activity = { time:new Date().toISOString(), action:event+' · '+booking.starts+' IST' };
  if (!lead) {
    const customer = randomUUID();
    await q.run(`INSERT INTO lhasa_customers(id,name,phone,email,city,created_at,updated_at)
      VALUES(?,?,?,?,?,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3))`,
      [customer,booking.name,booking.phone,booking.email,booking.location.slice(0,120)]);
    const crm = {services:'Vastu consultation',assigned:'Vastu Review Desk',property:booking.location};
    await q.run(`INSERT INTO lhasa_leads(id,customer_id,status,source,payload,created_at,updated_at)
      VALUES(?,?,?,?,?,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3))`,
      [booking.id,customer,scheduled?'Consultation Scheduled':'New',booking.test_mode?'Vastu consultation (test)':'Vastu consultation',
       JSON.stringify({crm,history:[activity]})]);
  } else {
    const history=[activity,...(lead.payload.history ?? [])].slice(0,100);
    await q.run(`UPDATE lhasa_leads SET payload=JSON_SET(payload,'$.history',CAST(? AS JSON),
      '$.revision',COALESCE(JSON_EXTRACT(payload,'$.revision'),0)+1),
      status=CASE WHEN status IN ('Won','Lost') THEN status WHEN ? THEN 'Consultation Scheduled'
        WHEN status='Consultation Scheduled' THEN 'Contacted' ELSE status END,
      updated_at=UTC_TIMESTAMP(3) WHERE id=?`,[JSON.stringify(history),Number(scheduled),booking.id]);
  }
  await q.run(`INSERT INTO lhasa_lead_activities(id,lead_id,actor_user_id,event_type,details,created_at)
    VALUES(?,?,?,'vastu_booking',?,UTC_TIMESTAMP(3))`,[randomUUID(),booking.id,actor,JSON.stringify(activity)]);
}
