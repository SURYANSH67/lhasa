'use client';
import Link from 'next/link';
import { PageHeading, Sections } from '@/components/studio/WorkspaceControls';
import { useEffect, useState, type FormEvent } from 'react';
import { StudioLayout } from '@/components/studio/StudioLayout';
type Type = 'online' | 'studio' | 'onsite';
const labels: Record<Type,string> = { online: 'Online consultation', studio: 'Studio consultation', onsite: 'On-site visit' };
type Data = {
  total: number;
  types: {type: Type; fee: number; active: number}[];
  slots: {id: string; type: Type; starts: string; expert: string; instructions: string; booking_id: string | null; held_until: number | null}[];
  bookings: {id: string; type: Type; starts: string; name: string; phone: string; email: string; location: string; fee: number; status: string; order_id: string | null; payment: string | null; test_mode: number; plan_name: string}[];
};
const field = 'w-full rounded-lg border border-sand-beige bg-white px-3 py-2 text-sm';
const button = 'rounded-lg bg-[#481548] px-4 py-2 text-sm text-white disabled:opacity-50';
export default function Page() {
  const [data, setData] = useState<Data | null>(null), [locked, setLocked] = useState(false);
  const [view,setView]=useState('Bookings');
  const [page, setPage] = useState(1);
  const [key, setKey] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const [type, setType] = useState<Type>('online'), [starts, setStarts] = useState(''), [expert, setExpert] = useState(''), [instructions, setInstructions] = useState('');
  const [fees, setFees] = useState<Record<string,string>>({}), [active, setActive] = useState<Record<string,boolean>>({});
  async function load() {
    const res = await fetch('/api/vastu-bookings/admin?page=' + page, { cache: 'no-store' }); const result = await res.json();
    if (res.status === 401) { setLocked(true); setData(null); return; }
    if (!res.ok) throw Error(result.error);
    setLocked(false); setData(result);
    setFees(Object.fromEntries(result.types.map((t: Data['types'][number]) => [t.type, String(t.fee / 100)])));
    setActive(Object.fromEntries(result.types.map((t: Data['types'][number]) => [t.type, !!t.active])));
  }
  useEffect(() => { void load().catch(e => setMessage(e.message)); }, [page]);
  async function action(body: object) {
    setBusy(true); setMessage('');
    try {
      const res = await fetch('/api/vastu-bookings/admin', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
      const result = await res.json(); if (!res.ok) throw Error(result.error);
      await load(); setMessage('Changes saved.'); return true;
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Could not save.'); return false; }
    finally { setBusy(false); }
  }
  async function unlock(e: FormEvent) {
    e.preventDefault(); setMessage('');
    try {
      const res = await fetch('/api/vastu-review-session', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ accessKey: key }) });
      const result = await res.json(); if (!res.ok) throw Error(result.error);
      setKey(''); await load();
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Could not unlock.'); }
  }
  async function addSlot(e: FormEvent) {
    e.preventDefault(); if (await action({ action: 'addSlot', type, starts, expert, instructions })) setStarts('');
  }
  return <StudioLayout><div className="mx-auto max-w-7xl space-y-5 text-dark-walnut">
    <PageHeading title="Vastu bookings" description="Manage consultations, expert availability and fees."><Link href="/studio/payments" className="text-coffee-brown underline underline-offset-4">View payments →</Link></PageHeading>
    {message && <p role="status" className="rounded-xl bg-warm-ivory p-3 text-sm">{message}</p>}
    {locked && <form onSubmit={unlock} className="max-w-md space-y-3 rounded-xl bg-white p-5">
      <h2 className="text-xl">Unlock booking management</h2><label className="block text-sm">Studio access key<input required type="password" value={key} onChange={e => setKey(e.target.value)} className={field}/></label><button className={button}>Unlock</button>
    </form>}
    {data && <>
      <Sections label="Booking management" options={['Bookings','Appointment slots','Fees']} value={view} onChange={setView}/>
      <section hidden={view!=='Fees'} className="rounded-xl border border-sand-beige bg-white p-5">
        <h2 className="mb-4 text-xl">Consultation types and fees</h2>
        <div className="grid gap-4 md:grid-cols-3">{data.types.map(t => <form key={t.type} className="space-y-3 rounded-xl border border-sand-beige p-4" onSubmit={e => { e.preventDefault(); void action({ action: 'type', type: t.type, fee: Math.round(Number(fees[t.type]) * 100), active: active[t.type] }); }}>
          <h3 className="font-medium">{labels[t.type]}</h3><label className="block text-sm">Fee in ₹<input required min="1" max="100000" step=".01" type="number" className={field} value={fees[t.type] || ''} onChange={e => setFees({...fees,[t.type]:e.target.value})}/></label>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={!!active[t.type]} onChange={e => setActive({...active,[t.type]:e.target.checked})}/>Available for booking</label><button disabled={busy} className={button}>Save type</button>
        </form>)}</div>
      </section>
      <section hidden={view!=='Appointment slots'} className="rounded-xl border border-sand-beige bg-white p-5">
        <h2 className="mb-4 text-xl">Appointment slots</h2>
        <form onSubmit={addSlot} className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Type<select className={field} value={type} onChange={e => setType(e.target.value as Type)}>{Object.entries(labels).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="text-sm">Date and time (IST)<input required type="datetime-local" className={field} value={starts} onChange={e => setStarts(e.target.value)}/></label>
          <label className="text-sm">Expert name<input required minLength={2} maxLength={100} className={field} value={expert} onChange={e => setExpert(e.target.value)}/></label>
          <label className="text-sm">Connection or visit instructions<input required minLength={5} maxLength={1000} className={field} placeholder="Meeting link or studio address" value={instructions} onChange={e => setInstructions(e.target.value)}/></label>
          <button disabled={busy} className={button + ' justify-self-start'}>Add slot</button>
        </form>
        <div className="mt-5 space-y-2">{data.slots.map(s => <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-sand-beige py-3 text-sm">
          <span>{s.starts.replace('T',' ')} IST · {labels[s.type]} · {s.expert} · {s.booking_id && (!s.held_until || s.held_until > Date.now()) ? 'Reserved' : 'Available'}</span>
          {(!s.booking_id || (s.held_until && s.held_until < Date.now())) && <button disabled={busy} className="underline" onClick={() => void action({action:'removeSlot',id:s.id})}>Remove</button>}
        </div>)}</div>
      </section>
      <section hidden={view!=='Bookings'} className="rounded-xl border border-sand-beige bg-white p-5"><h2 className="mb-4 text-xl">Consultation bookings</h2>
        {!data.bookings.length && <p className="text-sm">No bookings yet.</p>}
        <div className="space-y-4">{data.bookings.map(b => <article key={b.id} className="rounded-xl border border-sand-beige p-4">
          <h3 className="font-medium">{b.name} · {labels[b.type]}</h3>
          <p className="mt-1 text-sm">{b.starts.replace('T',' ')} IST · {b.status} · {b.test_mode ? 'Test · ' : ''}{b.payment ? 'Paid' : 'Unpaid'} · ₹{b.fee/100}</p>
          {b.order_id && <p className="break-all text-sm">Order {b.order_id}{b.payment && <> · Payment {b.payment} · <a href={'/studio/leads?lead='+b.id} className="underline">View CRM lead</a></>}</p>}
          <p className="mt-1 break-words text-sm">{b.phone} · {b.email} · {b.location}</p><p className="text-sm text-stone-500">Reference {b.id}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {b.plan_name && <a className="underline" href={'/api/vastu-bookings/admin?plan=' + b.id}>Download floor plan</a>}
            {b.status === 'Confirmed' && <button disabled={busy} className="underline" onClick={() => void action({action:'status',id:b.id,status:'Completed'})}>Mark completed</button>}
            {!['Cancelled','Completed'].includes(b.status) && <button disabled={busy} className="underline" onClick={() => { if (confirm('Cancel this booking? Any refund must be handled separately in Razorpay.')) void action({action:'status',id:b.id,status:'Cancelled'}); }}>Cancel booking</button>}
          </div>
          {b.payment && ['Confirmed','Needs review'].includes(b.status) && <label className="mt-3 block text-sm">Assign or reschedule slot
            <select className={field} value="" onChange={e => { if (e.target.value) void action({action:'assignSlot',id:b.id,slot:e.target.value}); }}>
              <option value="">Choose a slot</option>{data.slots.filter(s => s.type === b.type && (!s.booking_id || s.booking_id === b.id) && new Date(s.starts + ':00+05:30').getTime() > Date.now()).map(s => <option key={s.id} value={s.id}>{s.starts.replace('T',' ')} IST · {s.expert}</option>)}
            </select></label>}
        </article>)}</div>
        {data.total > 50 && <div className="mt-4 flex items-center gap-4 text-sm">
          <button disabled={page <= 1} className={button} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {Math.ceil(data.total / 50)}</span>
          <button disabled={page * 50 >= data.total} className={button} onClick={() => setPage(page + 1)}>Next</button>
        </div>}
      </section>
    </>}
  </div></StudioLayout>;
}
