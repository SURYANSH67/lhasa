'use client';
import { useState } from 'react';
import { stages, type Appointment } from '@/lib/consultationDetails';
import type { VastuReport } from '@/lib/vastu';
export default function AppointmentEditor({
  report,
  save,
}: {
  report: VastuReport;
  save: (v: Appointment) => Promise<void>;
}) {
  const info = report.consultation!;
  const d = info.details;
  const [draft, set] = useState<Appointment>(info.appointment ?? { expert: '', stage: 'New', slot: '' });
  const [message, say] = useState('');
  const [busy, working] = useState(false);
  const field = 'block w-full rounded-lg border bg-white p-2';
  return (
    <section className="space-y-3 rounded-xl bg-warm-ivory p-4 text-sm">
      <h3 className="font-semibold">
        {d?.mode || 'Consultation'} · {info.appointment?.stage || 'New'}
      </h3>
      {d && (
        <div className="space-y-1 break-words">
          <p>
            {d.email} · {d.city} {d.pin}
          </p>
          <p>
            {d.property} · {d.construction} {d.area && '· ' + d.area + ' sq ft'}{' '}
            {d.floors && '· Floors ' + d.floors}
          </p>
          {d.address && <p>{d.address}</p>}
          <p>
            Requested {d.date} at {d.time} IST
          </p>
          {d.concerns && <p className="whitespace-pre-wrap">{d.concerns}</p>}
        </div>
      )}
      <div className="grid gap-2 md:grid-cols-2">
        <label>
          Assigned expert
          <input
            className={field}
            maxLength={100}
            value={draft.expert}
            onChange={(e) => set({ ...draft, expert: e.target.value })}
          />
        </label>
        <label>
          Booking status
          <select
            className={field}
            value={draft.stage}
            onChange={(e) => set({ ...draft, stage: e.target.value as Appointment['stage'] })}
          >
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Appointment (IST)
          <input
            type="datetime-local"
            className={field}
            value={draft.slot}
            onChange={(e) => set({ ...draft, slot: e.target.value })}
          />
        </label>
      </div>
      <button
        type="button"
        className="rounded-full bg-coffee-brown px-4 py-2 text-white"
        disabled={busy}
        onClick={async () => {
          working(true);
          try {
            await save(draft);
            say('Saved. Contact the client and assigned expert to confirm.');
          } catch (e) {
            say(e instanceof Error ? e.message : 'Save failed');
          } finally {
            working(false);
          }
        }}
      >
        Save appointment
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
