import { planFormat } from '@/lib/floorPlan';
import { currentStaff } from '@/lib/studioSession';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { authorized, syncVastuLead, database, isType, queueConfirmation, validStart, type Booking, type Slot } from '@/lib/vastuBookings';
import { BookingError } from '@/lib/vastuBookingPayment';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function allowed(request: NextRequest) { return authorized(request.cookies.get('lhasa_vastu_review')?.value); }
function denied() { return NextResponse.json({ error: 'Unlock studio access first.' }, { status: 401 }); }
export async function GET(request: NextRequest) {
  const staff = await currentStaff();
  if (!allowed(request) || staff?.role !== 'Admin') return denied();
  try {
    const planId = request.nextUrl.searchParams.get('plan');
    if (planId) {
      const [file] = await database(q => q.rows<{plan: Buffer}>('SELECT plan FROM lhasa_vc_bookings WHERE id=?', [planId]));
      if (!file?.plan?.length) return new Response(null, { status: 404 });
      const format = planFormat(Buffer.from(file.plan));
      if (!format) return new Response(null, { status: 404 });
      return new Response(new Uint8Array(file.plan), { headers: { 'Content-Type': format.mime, 'Content-Disposition': 'attachment; filename="' + format.filename + '"', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    }
    const requestedPage = Number(request.nextUrl.searchParams.get('page') || '1');
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1000000 ? requestedPage : 1;
    const result = await database(async q => ({
      types: await q.rows('SELECT * FROM lhasa_vc_types'),
      slots: await q.rows('SELECT * FROM lhasa_vc_slots ORDER BY starts'),
      bookings: await q.rows('SELECT id,type,slot_id,starts,name,phone,email,location,consent,fee,status,payment,order_id,test_mode,created,plan_name FROM lhasa_vc_bookings ORDER BY created DESC,id DESC LIMIT 50 OFFSET ' + ((page - 1) * 50)),
      total: Number((await q.rows<{ total: number }>('SELECT COUNT(*) AS total FROM lhasa_vc_bookings'))[0]?.total || 0),
    }));
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'Studio booking storage is unavailable.' }, { status: 503 }); }
}
export async function POST(request: NextRequest) {
  const staff = await currentStaff();
  if (!allowed(request) || staff?.role !== 'Admin') return denied();
  if (request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 403 });
  try {
    const data = await request.json();
    await database(async q => {
      if (data.action === 'type') {
        if (!isType(data.type) || !Number.isInteger(data.fee) || data.fee < 100 || data.fee > 10000000 || typeof data.active !== 'boolean') throw new BookingError('Enter a valid fee and availability.');
        await q.run('UPDATE lhasa_vc_types SET fee=?,active=? WHERE type=?', [data.fee, Number(data.active), data.type]);
      } else if (data.action === 'addSlot') {
        const expert = String(data.expert || '').trim(), instructions = String(data.instructions || '').trim();
        if (!isType(data.type) || !validStart(String(data.starts || '')) || expert.length < 2 || expert.length > 100 || instructions.length < 5 || instructions.length > 1000) throw new BookingError('Enter a future time, expert and connection or visit instructions.');
        await q.run('INSERT INTO lhasa_vc_slots(id,type,starts,expert,instructions) VALUES(?,?,?,?,?)', [randomUUID(), data.type, data.starts, expert, instructions]);
      } else if (data.action === 'removeSlot') {
        const n = await q.run('DELETE FROM lhasa_vc_slots WHERE id=? AND (booking_id IS NULL OR (held_until IS NOT NULL AND held_until<?))', [String(data.id), Date.now()]);
        if (!n) throw new BookingError('This slot is reserved or does not exist.');
      } else if (data.action === 'status') {
        await q.run('UPDATE lhasa_vc_bookings SET status=status WHERE id=?', [String(data.id)]);
        const [b] = await q.rows<Booking>('SELECT * FROM lhasa_vc_bookings WHERE id=?', [String(data.id)]);
        if (!b || ['Completed','Cancelled'].includes(b.status) || !['Completed','Cancelled','Needs review'].includes(data.status) || (data.status === 'Completed' && (b.status !== 'Confirmed' || !b.payment))) throw new BookingError('This status change is unavailable.');
        await q.run('UPDATE lhasa_vc_bookings SET status=? WHERE id=?', [data.status, b.id]);
        await syncVastuLead(q,{...b,status:data.status},'Vastu consultation · '+data.status,staff.id);
        if (data.status === 'Cancelled') await q.run('UPDATE lhasa_vc_slots SET booking_id=NULL,held_until=NULL WHERE booking_id=?', [b.id]);
      } else if (data.action === 'assignSlot') {
        await q.run('UPDATE lhasa_vc_bookings SET status=status WHERE id=?', [String(data.id)]);
        const [b] = await q.rows<Booking>('SELECT * FROM lhasa_vc_bookings WHERE id=?', [String(data.id)]);
        const [slot] = await q.rows<Slot>('SELECT * FROM lhasa_vc_slots WHERE id=?', [String(data.slot)]);
        if (!b?.payment || !['Confirmed','Needs review'].includes(b.status) || !slot || slot.type !== b.type || !validStart(slot.starts)) throw new BookingError('Choose an available slot of the same type for a paid booking.');
        const n = await q.run('UPDATE lhasa_vc_slots SET booking_id=?,held_until=NULL WHERE id=? AND (booking_id IS NULL OR booking_id=? OR (held_until IS NOT NULL AND held_until<?))', [b.id, slot.id, b.id, Date.now()]);
        if (!n) throw new BookingError('That slot is no longer available.');
        await q.run('UPDATE lhasa_vc_slots SET booking_id=NULL,held_until=NULL WHERE booking_id=? AND id<>?', [b.id, slot.id]);
        await q.run("UPDATE lhasa_vc_bookings SET slot_id=?,starts=?,status='Confirmed' WHERE id=?", [slot.id, slot.starts, b.id]);
        await syncVastuLead(q,{...b,starts:slot.starts,status:'Confirmed'},'Vastu consultation rescheduled',staff.id);
        await queueConfirmation(q, { ...b, starts: slot.starts, slot_id: slot.id, status: 'Confirmed' }, slot.instructions, randomUUID());
      } else throw new BookingError('Unknown action.');
    });
    return NextResponse.json({ ok: true });
  } catch (e) { return NextResponse.json({ error: e instanceof BookingError ? e.message : 'Could not save. Check for a duplicate slot or database error.' }, { status: e instanceof BookingError ? e.status : 503 }); }
}
