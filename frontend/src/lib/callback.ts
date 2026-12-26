export const callbackBudgets = ['Under ₹5 lakh', '₹5–10 lakh', '₹10–20 lakh', '₹20–40 lakh', 'Above ₹40 lakh'];

export function mobileDigits(value: string) {
  return value.replace(/[ ()-]/g, '').replace(/^\+?91(?=[6-9]\d{9}$)/, '');
}
