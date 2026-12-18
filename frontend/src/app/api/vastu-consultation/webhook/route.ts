import { check, configured, failure, signed } from '@/lib/vastuCheckout';
export async function POST(request: Request) {
  const raw = await request.text();
  if (
    !configured() ||
    !signed(raw, request.headers.get('x-razorpay-signature') || '', process.env.RAZORPAY_WEBHOOK_SECRET)
  )
    return failure('Invalid notification.', 400);
  try {
    const event = JSON.parse(raw);
    if (!['payment.captured', 'order.paid'].includes(event.event)) return new Response(null, { status: 204 });
    const id = event.payload.payment?.entity?.order_id || event.payload.order?.entity?.id;
    if (!id) return failure('Missing order.');
    const result = await check('gateway_id', id);
    if (result.status === 404) return new Response(null, { status: 204 });
    if (!(await result.json()).paid) return failure('Capture pending.', 503);
    return new Response(null, { status: 204 });
  } catch {
    return failure('Retry notification.', 503);
  }
}
