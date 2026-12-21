import { createHash, createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import { ensureVastuSchema, getVastuPool } from './vastuDb';
import { localReportsEnabled, withReports } from './localVastuReports';
import type { VastuReport } from './vastu';
import { NextResponse } from 'next/server';

const fee = 9900;
export function configured() {
  const {
    RAZORPAY_KEY_ID: id,
    RAZORPAY_KEY_SECRET: secret,
    RAZORPAY_WEBHOOK_SECRET: webhook,
    MYSQL_URL,
  } = process.env;
  return !!(id && secret && webhook && (MYSQL_URL || (localReportsEnabled() && id.startsWith('rzp_test_'))));
}
export function failure(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
export function signed(value: string, signature: string, secret?: string) {
  return (
    !!secret &&
    /^[a-f0-9]{64}$/.test(signature) &&
    timingSafeEqual(createHmac('sha256', secret).update(value).digest(), Buffer.from(signature, 'hex'))
  );
}
export async function gateway(path: string, body?: object) {
  const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET).toString(
    'base64',
  );
  const res = await fetch('https://api.razorpay.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error('Payment provider unavailable');
  return res.json();
}
type Booking = {
  ref: string;
  fingerprint: string;
  gateway_id: string;
  payment: string | null;
  draft: string;
  drawing: Buffer;
  mime: string;
};
const schema = `CREATE TABLE IF NOT EXISTS lhasa_vastu_bookings(
ref VARCHAR(40) PRIMARY KEY, fingerprint CHAR(64) UNIQUE NOT NULL,gateway_id VARCHAR(80) UNIQUE NOT NULL,
payment VARCHAR(80) UNIQUE, draft LONGTEXT, drawing LONGBLOB, mime VARCHAR(40) NOT NULL)`;
async function ready() {
  if (localReportsEnabled()) return withReports((db) => db.exec(schema));
  await ensureVastuSchema();
  await getVastuPool().execute(schema);
}
async function lookup(field: 'fingerprint' | 'ref' | 'gateway_id', value: string) {
  const sql = 'SELECT * FROM lhasa_vastu_bookings WHERE ' + field + '=?';
  if (localReportsEnabled()) return withReports((db) => db.prepare<Booking>(sql).get(value));
  const [rows] = await getVastuPool().execute(sql, [value]);
  return (rows as Booking[])[0];
}
export async function begin(report: VastuReport, file: File | null) {
  if (!configured()) return failure('Online payment is unavailable. No charge was made.', 503);
  if (!/^[6-9]\d{9}$/.test(report.phone)) return failure('Enter a valid Indian mobile number.');
  await ready();
  const bytes = file ? Buffer.from(await file.arrayBuffer()) : Buffer.alloc(0);
  const fingerprint = createHash('sha256')
    .update(process.env.RAZORPAY_KEY_ID + '|' + report.phone + '|')
    .update(
      JSON.stringify([
        report.clientName,
        report.requestDetails,
        report.north,
        report.entrance,
        report.rooms,
        report.findings,
      ]),
    )
    .update(bytes)
    .digest('hex');
  let row = await lookup('fingerprint', fingerprint);
  if (!row) {
    const ref = (process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_') ? 'VT-' : 'VS-') + randomUUID();
    const order = await gateway('orders', { amount: fee, currency: 'INR', receipt: ref });
    if (!/^order_[a-zA-Z0-9]+$/.test(order.id) || order.amount !== fee || order.currency !== 'INR')
      throw Error('Invalid order');
    const sql =
      'INSERT INTO lhasa_vastu_bookings(ref,fingerprint,gateway_id,draft,drawing,mime) VALUES(?,?,?,?,?,?)';
    const args = [
      ref,
      fingerprint,
      order.id,
      JSON.stringify(report),
      bytes,
      file?.type || 'application/octet-stream',
    ];
    try {
      if (localReportsEnabled()) withReports((db) => db.prepare(sql).run(...args));
      else await getVastuPool().execute(sql, args);
    } catch (e) {
      if (!(await lookup('fingerprint', fingerprint))) throw e;
    }
    row = await lookup('fingerprint', fingerprint);
  }
  if (!row) throw Error('Cannot open booking');
  return reconcile(row);
}
type Payment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  captured: boolean;
};
async function fulfil(row: Booking, p: Payment) {
  const paid = { ref: row.ref, paid: true, test: process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_') };
  const update =
    'UPDATE lhasa_vastu_bookings SET payment=?,draft=NULL,drawing=NULL WHERE ref=? AND payment IS NULL';
  if (localReportsEnabled()) {
    withReports((db) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        const current = db.prepare<Booking>('SELECT * FROM lhasa_vastu_bookings WHERE ref=?').get(row.ref)!;
        if (!current.payment) {
          const r = makeReport(current, p.id);
          db.prepare('INSERT INTO reports(id,data,filename,mime,plan) VALUES(?,?,?,?,?)').run(
            r.id,
            JSON.stringify(r),
            r.planName,
            current.mime,
            Buffer.from(current.drawing),
          );
          db.prepare(update).run(p.id, row.ref);
        }
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    });
  } else {
    const conn = await getVastuPool().getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.execute('SELECT * FROM lhasa_vastu_bookings WHERE ref=? FOR UPDATE', [
        row.ref,
      ]);
      const current = (rows as Booking[])[0];
      if (!current.payment) {
        const r = makeReport(current, p.id),
          date = new Date(r.createdAt);
        await conn.execute(
          'INSERT INTO lhasa_vastu_leads (id,name,phone,city,created_at) VALUES(?,?,?,?,?)',
          [r.leadId, r.clientName, r.phone, r.city, date],
        );
        await conn.execute(
          `INSERT INTO lhasa_vastu_reports(id,lead_id,client_name,phone,city,plan_name,plan_mime,plan_blob,north,entrance,rooms_json,score,score_basis,findings_json,status,created_at)
 VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [
            r.id,
            r.leadId,
            r.clientName,
            r.phone,
            r.city,
            r.planName.slice(0, 255),
            current.mime,
            current.drawing,
            r.north,
            r.entrance,
            JSON.stringify({
              directions: r.rooms,
              lockedDesign: r.lockedDesign,
              consultation: r.consultation,
            }),
            r.score,
            r.scoreBasis,
            JSON.stringify(r.findings),
            r.status,
            date,
          ],
        );
        await conn.execute(update, [p.id, row.ref]);
      }
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }
  return NextResponse.json(paid);
}
function makeReport(row: Booking, id: string): VastuReport {
  const { requestDetails, ...draft } = JSON.parse(row.draft);
  return {
    ...draft,
    leadId: row.ref,
    createdAt: new Date().toISOString(),
    consultation: {
      details: requestDetails,
      appointment: { stage: 'New', expert: '', slot: '' },
      paymentId: id,
      amount: fee,
      test: process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_'),
    },
  };
}
async function reconcile(row: Booking, callback?: { payment: string; signature: string }) {
  if (
    callback &&
    (!/^pay_[a-zA-Z0-9]+$/.test(callback.payment) ||
      !signed(row.gateway_id + '|' + callback.payment, callback.signature, process.env.RAZORPAY_KEY_SECRET))
  )
    return failure('Payment confirmation did not match. Check payment status.', 400);
  if (row.payment) {
    const sql = localReportsEnabled()
      ? "SELECT json_extract(data,'$.consultation.appointment.stage') AS stage,json_extract(data,'$.consultation.appointment.slot') AS slot FROM reports WHERE json_extract(data,'$.leadId')=?"
      : "SELECT JSON_UNQUOTE(JSON_EXTRACT(rooms_json,'$.consultation.appointment.stage')) AS stage, JSON_UNQUOTE(JSON_EXTRACT(rooms_json,'$.consultation.appointment.slot')) AS slot FROM lhasa_vastu_reports WHERE lead_id=?";
    type Schedule = { stage: string; slot: string };
    const found = localReportsEnabled()
      ? withReports((db) => db.prepare<Schedule>(sql).get(row.ref))
      : ((await getVastuPool().execute(sql, [row.ref]))[0] as Schedule[])[0];
    return NextResponse.json({
      stage: found?.stage || 'New',
      slot: found?.stage === 'Scheduled' ? found.slot : undefined,
      ref: row.ref,
      paid: true,
      test: process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_'),
    });
  }
  const payments: Payment[] = (await gateway('orders/' + row.gateway_id + '/payments')).items;
  if (!Array.isArray(payments)) throw Error('Invalid payment list');
  const captured = payments.find(
    (p) =>
      p.status === 'captured' &&
      p.captured === true &&
      p.order_id === row.gateway_id &&
      p.currency === 'INR' &&
      p.amount === fee &&
      /^pay_[a-zA-Z0-9]+$/.test(p.id),
  );
  if (captured) return fulfil(row, captured);
  const pending = !!callback || payments.some((p) => p.status !== 'failed');
  return NextResponse.json({
    ref: row.ref,
    paid: false,
    pending,
    ...(pending ? {} : { order: row.gateway_id, key: process.env.RAZORPAY_KEY_ID, amount: fee }),
  });
}
export async function check(
  field: 'ref' | 'gateway_id',
  value: string,
  callback?: { payment: string; signature: string },
) {
  await ready();
  const row = await lookup(field, value);
  if (!row || row.ref.startsWith('VT-') !== process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_'))
    return failure('Consultation not found.', 404);
  return reconcile(row, callback);
}
