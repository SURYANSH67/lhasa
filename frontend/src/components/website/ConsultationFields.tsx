import { DetectCity } from '@/components/website/DetectCity';
import { indiaDate, propertyTypes, modes, type Details } from '@/lib/consultationDetails';
export default function ConsultationFields({
  details: d,
  personal,
  update,
}: {
  details: Details;
  personal: boolean;
  update: (v: Details) => void;
}) {
  const set = (key: keyof Details, v: string) => update({ ...d, [key]: v });
  const cls = 'mt-1 block min-w-0 w-full rounded-xl border bg-white p-2.5';
  function input(key: keyof Details, title: string, type = 'text') {
    return (
      <label className="block min-w-0">
        {title}
        <input
          className={cls}
          type={type}
          min={type === 'date' ? indiaDate() : undefined}
          maxLength={key === 'pin' ? 6 : key === 'address' ? 300 : 120}
          value={d[key]}
          onChange={(e) => set(key, e.target.value)}
        />
      </label>
    );
  }
  function select(key: keyof Details, title: string, options: string[]) {
    return (
      <label className="min-w-0">
        {title}
        <select className={cls} value={d[key]} onChange={(e) => set(key, e.target.value)}>
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  if (personal)
    return (
      <>
        {' '}
        {input('email', 'Email address', 'email')}
        <div className="grid grid-cols-2 gap-3">
          <div>{input('city', 'City')}<DetectCity value={d.city} onCity={city => set('city', city)} /></div>
          {input('pin', 'PIN code')}
        </div>
      </>
    );
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {select('property', 'Property type', propertyTypes)}
        {select('construction', 'Property status', ['Existing', 'Under construction', 'Planning'])}
      </div>
      <details>
        <summary className="cursor-pointer text-coffee-brown">Additional details (optional)</summary>
        <div className="my-3 grid grid-cols-2 gap-3">
          {input('area', 'Area in sq ft')}
          {input('floors', 'Floors')}
        </div>
        <label className="block">
          Questions for the expert
          <textarea
            className={cls}
            rows={2}
            maxLength={700}
            value={d.concerns}
            onChange={(e) => set('concerns', e.target.value)}
          />
        </label>
      </details>
      <h4 className="font-semibold">Where would you like to meet?</h4>
      <div className="grid grid-cols-2 gap-2">
        {modes.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={d.mode === m}
            onClick={() => set('mode', m)}
            className="rounded-xl border p-3 aria-pressed:border-purple-900 aria-pressed:bg-purple-50"
          >
            {m}
          </button>
        ))}
      </div>
      {d.mode === modes[1] && (
        <>
          {input('address', 'Full site address')}
          <p className="text-xs">
            Site visits depend on service area. Travel or visit charges may apply in addition to ₹99. The team
            will quote them for approval before scheduling.
          </p>
        </>
      )}
      <div className="grid grid-cols-2 gap-3">
        {input('date', 'Preferred date', 'date')}
        {input('time', 'Preferred time (IST)', 'time')}
      </div>
      <p className="text-xs">Choose a future time. Lhasa will confirm availability separately.</p>
    </>
  );
}
