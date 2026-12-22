'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, CalendarDays, Check, MapPin, Monitor, ShieldCheck, Store, Headphones, UploadCloud, UserRound, Phone, Mail } from 'lucide-react';
import s from './VastuBookingForm.module.css';
type Type = 'online' | 'studio' | 'onsite';
const labels: Record<Type, string> = { online: 'Online consultation', studio: 'Studio consultation', onsite: 'On-site visit' };
const icons = { online: Monitor, studio: Store, onsite: MapPin };
type Options = { types: { type: Type; fee: number; active: number }[]; slots: { id: string; type: Type; starts: string }[]; checkoutEnabled: boolean };
type Payment = { ref: string; paid?: boolean; pending?: boolean; status?: string; test?: boolean; order?: string; key?: string; amount?: number };
type Receipt = { razorpay_payment_id: string; razorpay_signature: string };
type Checkout = new (options: Record<string, unknown>) => { open(): void };
const money = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const format = (value: string) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value + ':00+05:30')) + ' IST';
async function loadRazorpay() {
  const w = window as Window & { Razorpay?: Checkout };
  if (!w.Razorpay) await new Promise<void>((resolve, reject) => {
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(); s.onerror = () => reject(Error('Could not load secure checkout.')); document.head.appendChild(s);
  });
  if (!w.Razorpay) throw Error('Checkout is unavailable.');
  return w.Razorpay;
}
export function VastuBookingForm() {
  const [step, setStep] = useState<1 | 2>(1);
  const formCard = useRef<HTMLElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const firstHeading = useRef<HTMLLegendElement>(null);
  const stepChanged = useRef(false);
  const [options, setOptions] = useState<Options | null>(null);
  const [type, setType] = useState<Type>('online');
  const [slot, setSlot] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [payment, setPayment] = useState<Payment | null>(null);
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [email, setEmail] = useState(''), [location, setLocation] = useState('');
  const [plan, setPlan] = useState<File | null>(null), [consent, setConsent] = useState(false);
  async function refresh(preferAvailable = false) {
    try {
      const res = await fetch('/api/vastu-bookings', { cache: 'no-store' }); const data = await res.json();
      if (!res.ok) throw Error(data.error);
      setOptions(data);
      if (preferAvailable) {
        const first = data.types.find((t: {type: Type; active: number}) => t.active && data.slots.some((s: {type: Type}) => s.type === t.type))
          || data.types.find((t: { active: number }) => t.active);
        if (first) setType(current => data.slots.some((s: {type: Type}) => s.type === current) ? current : first.type);
      }
    } catch { setError('Appointments are temporarily unavailable. Please try again.'); }
  }
  useEffect(() => {
    void refresh(true);
    try { const ref = sessionStorage.getItem('vastu-booking-ref'); if (ref) void verify(ref); } catch {}
  }, []);
  function changeStep(next: 1 | 2) {
    stepChanged.current = true;
    setError('');
    setStep(next);
  }
  useEffect(() => {
    if (stepChanged.current) {
      stepChanged.current = false;
      (step === 2 ? stepHeading.current : firstHeading.current)?.focus({ preventScroll: true });
      formCard.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }, [step]);
  async function verify(ref: string, receipt?: Receipt) {
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/vastu-bookings/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref, payment: receipt?.razorpay_payment_id, signature: receipt?.razorpay_signature }) });
      const data = await res.json(); if (!res.ok) throw Error(data.error);
      setPayment(data);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not verify payment.'); }
    finally { setBusy(false); }
  }
  async function checkout(p: Payment) {
    if (!p.order || !p.key) throw Error('This reservation has expired. Please choose another slot.');
    const Razorpay = await loadRazorpay();
    const widget = new Razorpay({ key: p.key, order_id: p.order, amount: p.amount, currency: 'INR', name: 'Lhasa Interiors',
      description: 'Vastu consultation', theme: { color: '#54145f' }, prefill: { name, email, contact: phone },
      handler: (r: Receipt) => void verify(p.ref, r), modal: { ondismiss: () => void verify(p.ref) } });
    widget.open();
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === 1) { changeStep(2); return; }
    setBusy(true); setError('');
    try {
      const data = new FormData();
      for (const [key, value] of Object.entries({ type, slot, name, phone, email, location, consent: String(consent) })) data.set(key, value);
      if (plan) data.set('plan', plan);
      const res = await fetch('/api/vastu-bookings/checkout', { method: 'POST', body: data });
      const result: Payment = await res.json();
      if (!res.ok) throw Error((result as Payment & {error?: string}).error || 'Booking could not be started.');
      try { sessionStorage.setItem('vastu-booking-ref', result.ref); } catch {}
      setPayment(result);
      await checkout(result);
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); void refresh(); }
    finally { setBusy(false); }
  }
  const fee = options?.types.find(t => t.type === type)?.fee;
  function reset() {
    try { sessionStorage.removeItem('vastu-booking-ref'); } catch {}
    setPayment(null); setSlot(''); setError(''); setStep(1); void refresh();
  }
  const field = s.field;
  return <div className={s.page}>
    <div className={s.inner}>
      <header className={s.header}>
        <p className={s.kicker}>Vastu Consultation</p>
        <h1>Expert Vastu Guidance,<br/><em>Made Simple.</em></h1>
        <p className={s.intro}>Book a consultation with our Vastu experts and get guidance for your home or workspace.</p>
      </header>
      <div className={s.layout}>
      <section ref={formCard} className={s.formCard} aria-label="Book your Vastu consultation">
        {payment ? <div className="space-y-4">
          <h2 className="text-2xl font-medium">{payment.paid ? (payment.status === 'Confirmed' ? 'Booking confirmed' : 'Payment received — booking under review') : payment.pending ? 'Payment processing' : 'Complete your payment'}</h2>
          <p className="text-[#62536a]">Reference {payment.ref}</p>
          {payment.paid && <p>{payment.test ? 'Test payment verified. No customer messages were sent.' : payment.status === 'Confirmed' ? 'Your confirmation is queued for the studio’s configured delivery channels.' : 'The studio needs to review your booking. Please contact us with your reference.'}</p>}
          {!payment.paid && <div className="flex flex-wrap gap-3">
            {payment.order && <button type="button" disabled={busy} className="rounded-full bg-[#481548] px-5 py-3 text-white" onClick={() => { setBusy(true); setError(''); void checkout(payment).catch(e => setError(e.message)).finally(() => setBusy(false)); }}>Resume payment</button>}
            <button type="button" disabled={busy} className="rounded-full border px-5 py-3" onClick={() => void verify(payment.ref)}>Check payment status</button>
          </div>}
          <button type="button" onClick={reset} className="text-sm underline">{payment.paid ? 'Book another consultation' : 'Start a new booking'}</button>
        </div> : <form onSubmit={submit} className={s.form}>
          <ol className={s.progress} aria-label="Booking progress">
            <li aria-current={step === 1 ? 'step' : undefined}><span>{step === 2 ? <Check size={15}/> : '1'}</span> Consultation details</li>
            <li aria-current={step === 2 ? 'step' : undefined}><span>2</span> Schedule & payment</li>
          </ol>
          <div hidden={step !== 1} className={s.panel}>
          <fieldset className={s.step} disabled={step !== 1}>
            <legend ref={firstHeading} tabIndex={-1} className={s.legend}>Choose consultation type</legend>
            <div className={s.types}>{options?.types.filter(t => t.active).map(t => {
              const Icon = icons[t.type]; return <button key={t.type} type="button" aria-pressed={type === t.type} onClick={() => { setType(t.type); setSlot(''); }}
                className={s.type}>
                <Icon size={24} strokeWidth={1.7} /><span><strong>{labels[t.type]}</strong><small>{money(t.fee)}</small></span>
                {type === t.type && <Check className={s.selected} size={17}/>}
              </button>;
            })}</div>
            {!options && <p className={s.note}>Loading consultation options…</p>}
            {options && !options.types.some(t => t.active) && <p className={s.note}>No consultation types are currently available.</p>}
          </fieldset>
          <fieldset className={s.step} disabled={step !== 1}>
            <legend className={s.legend}>Share your details</legend>
            <div className={s.fields}>
              <label>Full name<span className={s.inputWrap}><UserRound/><input required minLength={2} maxLength={160} autoComplete="name" placeholder="Enter your name" value={name} onChange={e => setName(e.target.value)} className={field}/></span></label>
              <label>Mobile number<span className={s.inputWrap}><Phone/><input required type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} className={field}/></span></label>
              <label>Email address<span className={s.inputWrap}><Mail/><input required type="email" autoComplete="email" maxLength={190} placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className={field}/></span></label>
              <label>Property location<span className={s.inputWrap}><MapPin/><input required minLength={type === 'onsite' ? 8 : 2} maxLength={300} placeholder={type === 'onsite' ? 'Full visit address' : 'City or locality'} value={location} onChange={e => setLocation(e.target.value)} className={field}/></span></label>
            </div>
            <label className={s.fileLabel}>Floor plan <small>(optional, PDF, JPG or PNG up to 5 MB, images up to 32 megapixels)</small>
              <span className={s.upload}><UploadCloud size={19}/><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => { const f = e.target.files?.[0] || null; setPlan(f); if (f && f.size > 5*1024*1024) setError('Floor plan must be 5 MB or smaller.'); else setError(''); }}/></span></label>
          </fieldset>
          <div className={s.actions}><button type="submit" disabled={!options?.types.some(t => t.active) || !!(plan && plan.size > 5*1024*1024)} className={s.primary}>Continue to schedule <ArrowRight size={18}/></button></div>
          </div>
          <div hidden={step !== 2} className={s.panel}>
          <h2 ref={stepHeading} tabIndex={-1} className={s.legend}>Select date and time</h2>
          <fieldset className={s.step} disabled={step !== 2} aria-label="Available appointment times">
            <p className="mb-2 flex items-center gap-2 text-sm text-[#62536a]"><CalendarDays size={16}/> All appointments are in India Standard Time.</p>
            {options?.slots.some(s => s.type === type) ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-label="Available appointment times">
                {options.slots.filter(s => s.type === type).map(s => <button key={s.id} type="button"
                  aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}
                  className={'rounded-xl border px-4 py-3 text-left text-sm ' + (slot === s.id ? 'border-[#703576] bg-[#f0e6ef] text-[#481548]' : 'border-[#ddd2df] bg-white')}>
                  {format(s.starts)} {slot === s.id && <Check size={15} className="inline"/>}
                </button>)}
              </div>
            ) : options && <div className="mt-3 rounded-xl border border-[#ddd2df] bg-white p-4 text-sm text-[#62536a]">
              <p>No appointment times have been published for this consultation type.</p>
              <a href="https://wa.me/918448333561" target="_blank" rel="noreferrer" className="mt-2 inline-block text-[#703576] underline">Ask the studio on WhatsApp</a>
            </div>}
            {options && <button type="button" className="mt-3 text-sm text-[#703576] underline" onClick={() => { setSlot(''); void refresh(); }}>Refresh availability</button>}
          </fieldset>
          <label className="flex items-start gap-3 text-sm text-[#62536a]"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-1"/>I agree to receive booking updates on WhatsApp. Email confirmation is included with the booking.</label>
          <div className={s.actions}><button type="button" onClick={() => changeStep(1)} className={s.back}><ArrowLeft size={17}/> Back</button><button disabled={busy || !options?.checkoutEnabled || !slot || !fee || !!(plan && plan.size > 5*1024*1024)} className={s.primary}>
            {busy ? 'Please wait…' : 'Pay ' + (fee ? money(fee) : '') + ' and book'} <ArrowRight size={18}/>
          </button></div>
          {options && !options.checkoutEnabled && <p className="text-sm text-[#62536a]">Online payment is temporarily unavailable. Please contact the studio.</p>}
          </div>
        </form>}
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      </section>
      <aside className={s.summary}>
        <div className={s.arch}>
          <Image src="/hero-sunlit-living-4k.webp" alt="Warm sunlit living room" fill sizes="(min-width: 1024px) 26vw, 90vw" className={s.archImage}/>
        </div>
        <div className={s.summaryCard}>
          <h2>Your Consultation</h2>
          <p>Direct guidance from a Vastu expert.</p>
          <p>Your selected consultation fee is <strong>{fee ? money(fee) : 'shown before payment'}.</strong></p>
          <div className={s.summaryBenefits}>
            <p><ShieldCheck size={21}/> Secure payment through Razorpay</p>
            <p><Headphones size={21}/> Get expert guidance</p>
          </div>
          <a href="https://wa.me/918448333561" target="_blank" rel="noreferrer">Contact the studio on WhatsApp <ArrowRight size={15}/></a>
        </div>
      </aside>
      </div>
    </div>
  </div>;
}
