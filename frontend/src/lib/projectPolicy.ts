export const draftPolicy = {
  standard: 45, extended: 55, limit: 15,
  exclusions: '', compensation: '', deliveryApproved: false,
  financing: '', financeApproved: false,
};
export type Policy = typeof draftPolicy;
export type PublishedPolicy = {
  delivery?: Pick<Policy, 'standard' | 'extended' | 'limit' | 'exclusions' | 'compensation'>;
  financing?: string;
};

export function validPolicy(p: Policy) {
  return p && [p.standard,p.extended,p.limit].every(n => Number.isInteger(n) && n > 0 && n <= 999)
    && p.extended >= p.standard
    && [p.exclusions,p.compensation,p.financing].every(t => typeof t === 'string' && t.length <= 2000)
    && typeof p.deliveryApproved === 'boolean' && typeof p.financeApproved === 'boolean'
    && (!p.deliveryApproved || !!(p.exclusions.trim() && p.compensation.trim()))
    && (!p.financeApproved || !!p.financing.trim());
}

export function monthlyPayment(amount: number, annualRate: number, months: number) {
  const r = annualRate / 1200;
  return r === 0 ? amount / months : amount * r / -Math.expm1(-months * Math.log1p(r));
}
