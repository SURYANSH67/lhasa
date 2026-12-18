import { check, configured, failure } from '@/lib/vastuCheckout';
export async function POST(request: Request) {
  if (!configured()) return failure('Checkout is currently unavailable.', 503);
  try {
    const { ref, payment, signature } = await request.json();
    if (!/^V[ST]-[a-f0-9-]{36}$/.test(ref)) return failure('Invalid reference.');
    return await check('ref', ref, payment ? { payment, signature } : undefined);
  } catch {
    return failure('Verification unavailable. Check payment status before retrying.', 503);
  }
}
