// One shared calendar for the three design consultation formats. Times are IST.
export const designSlots = [
  '10:00 AM - 11:30 AM', '11:30 AM - 01:00 PM', '02:30 PM - 04:00 PM',
  '04:30 PM - 06:00 PM', '06:30 PM - 08:00 PM',
];
export function studioDate(days = 0) {
  return new Date(Date.now()+19800000+days*86400000).toISOString().slice(0,10);
}
export function slotStart(date: string, slot: string) {
  const time = ['10:00','11:30','14:30','16:30','18:30'][designSlots.indexOf(slot)];
  if (!time || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  const midnight = new Date(date+'T00:00:00Z');
  if (!Number.isFinite(+midnight) || midnight.toISOString().slice(0,10)!==date) return '';
  const start = new Date(date+'T'+time+':00+05:30');
  return +start>Date.now() ? start.toISOString().slice(0,19).replace('T',' ') : '';
}
