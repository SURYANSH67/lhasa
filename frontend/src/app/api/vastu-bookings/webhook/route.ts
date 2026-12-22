import { recordPaymentEvent } from '@/lib/vastuPaymentHistory';
import { configured, signed } from '@/lib/vastuCheckout';
import { BookingError, reconcileBooking } from '@/lib/vastuBookingPayment';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const raw = await request.text();
  if (!configured() || !signed(raw, request.headers.get('x-razorpay-signature') || '', process.env.RAZORPAY_WEBHOOK_SECRET)) return new Response('Invalid notification', { status: 400 });
  try {
    const event = JSON.parse(raw);
    if (event.event === 'payment.failed' || event.event === 'refund.processed') {
      const refund = event.event === 'refund.processed';
      const entity = refund ? event.payload?.refund?.entity : event.payload?.payment?.entity;
      const valid = await recordPaymentEvent(refund ? 'refund' : 'failed',entity);
      return new Response(null,{status:valid ? 204 : 400});
    }
    if (!['payment.captured','order.paid'].includes(event.event)) return new Response(null, { status: 204 });
    const order = event.payload.payment?.entity?.order_id || event.payload.order?.entity?.id;
    if (typeof order !== 'string' || !/^order_[a-zA-Z0-9]+$/.test(order)) return new Response('Invalid order', { status: 400 });
    const result = await reconcileBooking('order_id', order);
    return new Response(null, { status: result.paid ? 204 : 503 });
  } catch (e) { return new Response(null, { status: e instanceof BookingError && e.status === 404 ? 204 : 503 }); }
}
