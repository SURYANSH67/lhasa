export const propertyTypes = ['Apartment', 'Independent house', 'Villa', 'Plot', 'Commercial'];
export const modes = ['Office consultation', 'Site visit'];
export const stages = ['New', 'Assigned', 'Scheduled', 'Completed', 'Cancelled'] as const;
export const emptyDetails = {
  email: '',
  city: '',
  pin: '',
  property: propertyTypes[0],
  area: '',
  floors: '',
  construction: 'Existing',
  mode: modes[0],
  address: '',
  date: '',
  time: '',
  concerns: '',
};
export type Details = typeof emptyDetails;
export type Appointment = { expert: string; slot: string; stage: (typeof stages)[number] };
export const indiaDate = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export function readDetails(value: unknown): Details | null {
  if (!value || typeof value !== 'object') return null;
  const d = { ...emptyDetails };
  for (const k of Object.keys(d) as (keyof Details)[]) {
    const v = (value as Details)[k];
    if (typeof v !== 'string' || v.length > (k === 'concerns' ? 700 : k === 'address' ? 300 : 120))
      return null;
    d[k] = v.trim();
  }
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) ||
    d.city.length < 2 ||
    !/^\d{6}$/.test(d.pin) ||
    !propertyTypes.includes(d.property) ||
    !modes.includes(d.mode) ||
    !['Existing', 'Under construction', 'Planning'].includes(d.construction)
  )
    return null;
  if (d.mode === modes[1] && d.address.length < 8) return null;
  if (d.mode === modes[0]) d.address = '';
  if ((d.area && !/^[1-9]\d{0,6}$/.test(d.area)) || (d.floors && !/^[1-9]\d{0,2}$/.test(d.floors)))
    return null;
  return validSlot(d.date + 'T' + d.time) ? d : null;
}
export function validSlot(slot: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(slot)) return false;
  const ms = Date.parse(slot + ':00+05:30');
  return (
    Number.isFinite(ms) && ms > Date.now() && new Date(ms + 19800000).toISOString().slice(0, 16) === slot
  );
}

export function readAppointment(input: unknown): Appointment | null {
  if (!input || typeof input !== 'object') return null;
  const { stage, expert, slot } = input as Appointment;
  if (
    !stages.includes(stage) ||
    typeof expert !== 'string' ||
    expert.length > 100 ||
    typeof slot !== 'string'
  )
    return null;
  if (['Assigned', 'Scheduled', 'Completed'].includes(stage) && expert.trim().length < 2) return null;
  if (stage === 'Scheduled' && !validSlot(slot)) return null;
  if (slot && !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(slot)) return null;
  return { stage, expert: expert.trim(), slot };
}
