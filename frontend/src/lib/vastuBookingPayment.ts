import { planLimit, validatePlan } from './floorPlan';
import { randomUUID } from 'node:crypto';
import { configured, gateway, signed } from './vastuCheckout';
import { database, syncVastuLead, isType, queueConfirmation, validStart, type Booking, type Slot } from './vastuBookings';

export type CustomerInput = { type: string; slot: string; name: string; phone: string; email: string; location: string; consent: boolean };
export class BookingError extends Error { constructor(message: string, public status = 400) { super(message); } }
export function validateCustomer(data: Record<string, unknown>): CustomerInput {
  const field = (key: string) => typeof data[key] === 'string' ? (data[key] as string).trim() : '';
  const type = field('type'), slot = field('slot'), name = field('name'), phone = field('phone').replace(/^\+91[\s-]*/, '').replace(/[\s-]/g, ''), email = field('email'), location = field('location');
  if (!isType(type) || !/^[a-f0-9-]{36}$/.test(slot) || name.length < 2 || name.length > 160 ||
    !/^[6-9]\d{9}$/.test(phone) || email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    location.length < 2 || location.length > 300 || (type === 'onsite' && location.length < 8)) throw new BookingError('Please check your details and select an available slot.');
  return { type, slot, name, phone, email, location, consent: data.consent === true };
}
export async function openBooking(input: CustomerInput, plan: File | null) {
  if (!configured()) throw new BookingError('Online payment is currently unavailable. Please contact the studio.', 503);
  let bytes = Buffer.alloc(0), mime = '', filename = '';
  if (plan && plan.size) {
    if (plan.size > planLimit) throw new BookingError('Floor plan must be 5 MB or smaller.');
    bytes = Buffer.from(await plan.arrayBuffer());
    const format = await validatePlan(bytes);
    if (!format) throw new BookingError('Choose a readable PDF, JPG or PNG floor plan. Images must be at most 32 megapixels.');
    ({mime, filename} = format);
  }
  const id = randomUUID();
  const booking = await database(async q => {
    const [slot] = await q.rows<Slot>('SELECT * FROM lhasa_vc_slots WHERE id=?', [input.slot]);
    const [setting] = await q.rows<{fee: number; active: number}>('SELECT * FROM lhasa_vc_types WHERE type=?', [input.type]);
    if (!slot || slot.type !== input.type || !validStart(slot.starts) || !setting?.active) throw new BookingError('This slot is no longer available.', 409);
    const held = await q.run('UPDATE lhasa_vc_slots SET booking_id=?,held_until=? WHERE id=? AND (booking_id IS NULL OR (held_until IS NOT NULL AND held_until<?))',
      [id, Date.now() + 30 * 60_000, slot.id, Date.now()]);
    if (!held) throw new BookingError('This slot has just been reserved. Please choose another.', 409);
    await q.run('INSERT INTO lhasa_vc_bookings(id,type,slot_id,starts,name,phone,email,location,consent,fee,status,test_mode,created,plan_name,plan_mime,plan) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [id, input.type, slot.id, slot.starts, input.name, input.phone, input.email, input.location, Number(input.consent), Number(setting.fee), 'Awaiting payment', Number(process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')), Date.now(), filename, mime, bytes]);
    return { fee: Number(setting.fee) };
  });
  try {
    const order = await gateway('orders', { amount: booking.fee, currency: 'INR', receipt: id });
    if (!/^order_[a-zA-Z0-9]+$/.test(order.id) || order.amount !== booking.fee || order.currency !== 'INR') throw Error('Invalid order');
    await database(q => q.run('UPDATE lhasa_vc_bookings SET order_id=? WHERE id=?', [order.id, id]));
    return { ref: id, order: order.id, key: process.env.RAZORPAY_KEY_ID, amount: booking.fee };
  } catch {
    await database(async q => {
      await q.run("UPDATE lhasa_vc_bookings SET status='Payment setup failed' WHERE id=?", [id]);
      await q.run('UPDATE lhasa_vc_slots SET booking_id=NULL,held_until=NULL WHERE booking_id=?', [id]);
    });
    throw new BookingError('Payment could not be started. Please try again.', 503);
  }
}
type Payment = { id: string; order_id: string; amount: number; currency: string; status: string; captured: boolean };
export async function reconcileBooking(field: 'id' | 'order_id', value: string, callback?: { payment: string; signature: string }) {
  const [b] = await database(q => q.rows<Booking>('SELECT * FROM lhasa_vc_bookings WHERE ' + field + '=?', [value]));
  if (!b || !!b.test_mode !== !!process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_') || !b.order_id) throw new BookingError('Booking not found.', 404);
  if (callback && (!/^pay_[a-zA-Z0-9]+$/.test(callback.payment) || !signed(b.order_id + '|' + callback.payment, callback.signature, process.env.RAZORPAY_KEY_SECRET))) throw new BookingError('Payment verification failed.');
  if (b.payment) return { paid: true, status: b.status, ref: b.id, test: !!b.test_mode };
  const payments: Payment[] = (await gateway('orders/' + b.order_id + '/payments')).items;
  if (!Array.isArray(payments)) throw Error('Invalid payment response');
  const captured = payments.find(p => p.status === 'captured' && p.captured === true && p.order_id === b.order_id && p.currency === 'INR' && p.amount === Number(b.fee) && /^pay_[a-zA-Z0-9]+$/.test(p.id));
  if (!captured) {
    const [slot] = await database(q => q.rows<Slot>('SELECT * FROM lhasa_vc_slots WHERE id=?', [b.slot_id]));
    const pending = !!callback || payments.some(p => p.status !== 'failed');
    const canPay = !pending && b.status === 'Awaiting payment' && slot?.booking_id === b.id && !!slot.held_until && slot.held_until > Date.now();
    return { paid: false, pending, ref: b.id, ...(canPay ? { order: b.order_id, key: process.env.RAZORPAY_KEY_ID, amount: Number(b.fee) } : {}) };
  }
  return database(async q => {
    // Lock the booking before checking whether another callback already fulfilled it.
    await q.run('UPDATE lhasa_vc_bookings SET status=status WHERE id=?', [b.id]);
    const [current] = await q.rows<Booking>('SELECT * FROM lhasa_vc_bookings WHERE id=?', [b.id]);
    if (current.payment) return { paid: true, status: current.status, ref: b.id, test: !!b.test_mode };
    const [slot] = await q.rows<Slot>('SELECT * FROM lhasa_vc_slots WHERE id=?', [b.slot_id]);
    const eligible = slot && slot.booking_id === b.id && validStart(slot.starts) && current.status === 'Awaiting payment';
    const secured = eligible && await q.run('UPDATE lhasa_vc_slots SET held_until=NULL WHERE id=? AND booking_id=? AND held_until IS NOT NULL', [b.slot_id, b.id]);
    const status = secured ? 'Confirmed' : 'Needs review';
    await q.run('UPDATE lhasa_vc_bookings SET payment=?,status=? WHERE id=?', [captured.id, status, b.id]);
    await q.run('INSERT INTO lhasa_vc_payment_events(event_id,kind,payment_id,order_id,amount,test_mode,recorded) VALUES(?,?,?,?,?,?,?)',
      ['capture:'+captured.id,'capture',captured.id,b.order_id,captured.amount,b.test_mode,Date.now()]);
    await syncVastuLead(q, {...current,payment:captured.id,status},
      (current.test_mode ? 'Test payment' : 'Payment')+' captured · '+status);
    if (secured) {
      await queueConfirmation(q, { ...current, payment: captured.id, status }, slot.instructions);
    } else if (slot?.booking_id === b.id) {
      await q.run('UPDATE lhasa_vc_slots SET booking_id=NULL,held_until=NULL WHERE id=? AND booking_id=?', [b.slot_id, b.id]);
    }
    return { paid: true, status, ref: b.id, test: !!b.test_mode };
  });
}
