'use client';
import ConsultationFields from './ConsultationFields';
import { emptyDetails, modes, readDetails } from '@/lib/consultationDetails';
import { useRef, useState } from 'react';
import { X, MessageCircle, Smartphone, QrCode, CreditCard } from 'lucide-react';
type Status = {
  ref: string;
  paid: boolean;
  stage?: string;
  slot?: string;
  pending?: boolean;
  test?: boolean;
  order?: string;
  amount?: number;
  key?: string;
};
type Receipt = { razorpay_payment_id: string; razorpay_signature: string };
type Checkout = new (options: Record<string, unknown>) => { open: () => void };
async function loadCheckout() {
  const api = window as Window & { Razorpay?: Checkout };
  if (!api.Razorpay)
    await new Promise<void>((ok, fail) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => ok();
      script.onerror = () => fail(Error('Could not load checkout. Please retry.'));
      document.head.appendChild(script);
    });
  if (!api.Razorpay) throw Error('Checkout unavailable.');
  return api.Razorpay;
}
export default function VastuConsultation({
  plan,
  north,
  facing,
  rooms,
  layout,
  project,
  enabled,
}: {
  plan?: File;
  north: string;
  facing: string;
  rooms: Record<string, string>;
  layout: unknown;
  project?: string;
  enabled: boolean;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(''),
    [phone, setPhone] = useState(''),
    [consent, agree] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState<Status>();
  const [details, setDetails] = useState(emptyDetails);
  const [attachment, attach] = useState<File>();
  const store = project ? 'lhasa-consultation-' + project : !plan ? 'lhasa-consultation-direct' : null;
  const number = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const valid = name.trim().length >= 2 && /^[6-9]\d{9}$/.test(number) && consent && !!readDetails(details);
  const [step, setStep] = useState(0);
  const drawing = plan || attachment;
  const summary = [
    [name, phone, details.email].join(' · '),
    [
      details.property,
      details.construction,
      details.area && details.area + ' sq ft',
      details.floors && details.floors + ' floor(s)',
    ]
      .filter(Boolean)
      .join(' · '),
    [details.mode, details.mode === modes[1] && details.address, details.city, details.pin]
      .filter(Boolean)
      .join(', '),
    'Preferred time · ' + details.date + ' at ' + details.time + ' IST',
    details.concerns,
    drawing ? 'Floor plan · ' + drawing.name : '',
  ].filter(Boolean);
  function move(next: number) {
    setStep(next);
    setError('');
    agree(false);
    modal.current?.scrollTo(0, 0);
    modal.current?.querySelector('h3')?.focus();
  }
  function advance() {
    if (step === 0) {
      if (name.trim().length < 2) return setError('Enter your full name.');
      if (!/^[6-9]\d{9}$/.test(number)) return setError('Enter a valid 10-digit Indian mobile number.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim()))
        return setError('Enter a valid email address.');
      if (details.city.trim().length < 2 || !/^\d{6}$/.test(details.pin.trim()))
        return setError('Enter your city and six-digit PIN code.');
    } else {
      if (details.mode === modes[1] && details.address.trim().length < 8)
        return setError('Enter your full site address (at least 8 characters).');
      if (
        (details.area && !/^[1-9]\d{0,6}$/.test(details.area)) ||
        (details.floors && !/^[1-9]\d{0,2}$/.test(details.floors))
      )
        return setError('Check area and floors under Additional details. Use positive whole numbers.');
      if (!readDetails(details)) return setError('Choose a future date and time in India.');
    }
    move(step + 1);
  }
  function enquire() {
    if (!valid) return setError('Check your details and choose a future time.');
    const text = [
      'Hello Lhasa Interiors, I’d like to request a ₹99 Vastu consultation.',
      ...summary,
      'Please confirm availability and payment details.',
    ].join('\n');
    window.open(
      'https://wa.me/918448333561?text=' + encodeURIComponent(text),
      '_blank',
      'noopener,noreferrer',
    );
  }
  function connect(ref: string) {
    return (
      'https://wa.me/918448333561?text=' +
      encodeURIComponent(
        'Hello Lhasa Interiors, I paid ₹99 for a Vastu consultation. My consultation reference is ' +
          ref +
          '. Please confirm my appointment.',
      )
    );
  }
  async function run(ref?: string, receipt?: Receipt, pay = false) {
    if (busy && !receipt) return;
    setBusy(true);
    setError('');
    try {
      const body = new FormData();
      if (!ref) {
        if (!valid) throw Error('Check your details, consent and preferred appointment time.');
        body.set('consultation', 'yes');
        body.set('consent', 'yes');
        body.set('clientName', name.trim());
        body.set('phone', number);
        body.set('details', JSON.stringify(details));
        body.set('city', details.city);
        if (!plan) body.set('direct', 'yes');
        const drawing = plan || attachment;
        if (drawing) body.set('plan', drawing);
        body.set('north', north);
        body.set('entrance', facing);
        body.set('rooms', JSON.stringify(rooms));
        if (layout)
          body.set('lockedDesign', JSON.stringify({ geometry: { rooms: layout }, design: { items: [] } }));
      }
      const res = await fetch(ref ? '/api/vastu-consultation' : '/api/vastu-reports', {
        method: 'POST',
        body: ref
          ? JSON.stringify({
              ref,
              payment: receipt?.razorpay_payment_id,
              signature: receipt?.razorpay_signature,
            })
          : body,
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error || 'Please check your payment status.');
      setStatus(result);
      modal.current?.scrollTo(0, 0);
      if (store)
        try {
          localStorage.setItem(store, result.ref);
        } catch {}
      if (result.paid) {
        return;
      }
      if (result.pending || !pay || !result.order) return;
      const Razorpay = await loadCheckout();
      const checkout = new Razorpay({
        key: result.key,
        order_id: result.order,
        amount: result.amount,
        currency: 'INR',
        name: 'Lhasa Interiors',
        description: 'Vastu consultation',
        theme: { color: '#54145f' },
        prefill: { name, email: details.email, contact: '+91' + number },
        handler: (response: Receipt) => {
          modal.current?.showModal();
          void run(result.ref, response);
        },
        modal: {
          ondismiss: () => {
            modal.current?.showModal();
            void run(result.ref);
          },
        },
      });
      modal.current?.close();
      checkout.open();
    } catch (e) {
      if (!modal.current?.open) modal.current?.showModal();
      setError(e instanceof Error ? e.message : 'Please check your connection.');
    } finally {
      setBusy(false);
    }
  }
  function open() {
    modal.current?.showModal();
    let ref = status?.ref;
    try {
      if (store) ref = localStorage.getItem(store) || ref;
    } catch {}
    if (ref && enabled) void run(ref);
  }
  return (
    <>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full bg-coffee-brown px-5 py-3 text-sm font-medium text-white"
        onClick={open}
      >
        <MessageCircle size={17} />
        Book Vastu Consultation · ₹99
      </button>
      <dialog
        ref={modal}
        aria-labelledby="consult-title"
        data-lenis-prevent=""
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
        }}
        className="m-auto max-h-[92svh] w-[min(92vw,540px)] rounded-3xl bg-white p-5 text-left overscroll-contain text-dark-walnut shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm sm:p-8"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-coffee-brown">
            Lhasa Interiors
          </span>
          <button
            type="button"
            className="rounded-full bg-warm-ivory p-2 focus-visible:outline-purple-800"
            aria-label="Close consultation"
            onClick={() => modal.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <h3 tabIndex={-1} id="consult-title" className="mt-3 mb-2 text-2xl font-semibold">
          {status?.paid ? 'Payment received' : 'Vastu consultation'}
        </h3>
        {status?.paid ? (
          <>
            <p className="break-all text-sm">
              {status.test ? 'Test payment' : '₹99 paid'} · {status.ref}
            </p>
            <p className="my-3 text-sm">
              {' '}
              {status.stage === 'Scheduled'
                ? 'Confirmed appointment · ' + status.slot?.replace('T', ' ') + ' IST'
                : status.stage === 'Cancelled'
                  ? 'Appointment cancelled. Contact Lhasa about payment or rescheduling.'
                  : status.stage === 'Completed'
                    ? 'Consultation completed.'
                    : 'Your appointment request is awaiting confirmation from Lhasa Interiors.'}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(status.ref)}
              className="text-sm underline"
            >
              Refresh appointment status
            </button>
            {!status.test && (
              <a
                className="mt-5 block rounded-full bg-coffee-brown p-3 text-center text-white"
                href={connect(status.ref)}
                target="_blank"
                rel="noreferrer"
              >
                Connect on WhatsApp
              </a>
            )}
          </>
        ) : (
          <>
            {!status?.ref && (
              <>
                <div className="mb-5 mt-4">
                  <div className="flex justify-between text-sm font-semibold">
                    <span>{['Personal details', 'Property & appointment', 'Review your request'][step]}</span>
                    <span className="text-xs font-normal text-stone-500">Step {step + 1} of 3</span>
                  </div>
                  <div className="mt-2 flex gap-1" aria-hidden>
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className={
                          'h-1 flex-1 rounded-full ' + (i <= step ? 'bg-coffee-brown' : 'bg-stone-100')
                        }
                      />
                    ))}
                  </div>
                </div>
                <fieldset className="min-w-0 space-y-3 text-sm" disabled={busy}>
                  {step === 0 && (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          Full name
                          <input
                            value={name}
                            autoComplete="name"
                            maxLength={160}
                            onChange={(e) => setName(e.target.value)}
                            className="mt-1 block w-full rounded-xl border p-3"
                          />
                        </label>
                        <label className="block">
                          WhatsApp number (+91)
                          <input
                            value={phone}
                            type="tel"
                            autoComplete="tel"
                            maxLength={18}
                            onChange={(e) => setPhone(e.target.value)}
                            className="mt-1 block w-full rounded-xl border p-3"
                          />
                        </label>
                      </div>

                      <ConsultationFields personal details={details} update={setDetails} />
                    </>
                  )}
                  {step === 1 && (
                    <>
                      <ConsultationFields personal={false} details={details} update={setDetails} />
                      {drawing ? (
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="break-all">Floor plan · {drawing.name}</span>
                          {!plan && (
                            <button type="button" className="underline" onClick={() => attach(undefined)}>
                              Remove
                            </button>
                          )}
                        </div>
                      ) : (
                        <label className="block">
                          Floor plan <span className="text-xs text-stone-500">(optional · up to 10 MB)</span>
                          <input
                            className="mt-1 block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-warm-ivory file:px-4 file:py-2"
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,.pdf"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (
                                file &&
                                (!file.size ||
                                  file.size > 10485760 ||
                                  !/\.(png|jpe?g|webp|pdf)$/i.test(file.name))
                              ) {
                                e.target.value = '';
                                return setError('Choose a PDF, JPG, PNG or WebP file up to 10 MB.');
                              }
                              attach(file);
                              setError('');
                            }}
                          />
                        </label>
                      )}
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <div className="space-y-2 rounded-xl bg-stone-50 p-4 text-sm leading-relaxed [overflow-wrap:anywhere]">
                        {summary.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                      </div>
                      {details.mode === modes[1] && (
                        <p className="text-xs">
                          Travel or site fees may apply. We’ll confirm these before scheduling.
                        </p>
                      )}
                      <p className="text-xs leading-relaxed">
                        {!enabled && 'Online payment is unavailable. '}Lhasa will confirm your appointment
                        separately.{' '}
                        {drawing && 'For WhatsApp enquiries, attach your plan manually in the chat.'}
                      </p>
                      <label className="flex items-start gap-2 text-xs leading-relaxed">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={consent}
                          onChange={(e) => agree(e.target.checked)}
                        />
                        I agree to share my details with Lhasa and receive email and WhatsApp updates.
                        {enabled &&
                          ' Checkout includes my plan and Vastu findings and uses Razorpay for payment.'}
                      </label>
                    </>
                  )}
                </fieldset>
              </>
            )}
            <div className="mt-4 flex items-center justify-between border-t pt-3 text-sm">
              Booking fee<strong className="text-lg text-coffee-brown">₹99</strong>
            </div>
            {enabled && !status?.paid && (
              <div className="mt-4 rounded-xl border border-sand-beige p-3">
                <p className="text-sm font-semibold text-deep-espresso">Payment options</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-coffee-brown">
                  {[
                    { label: 'UPI', Icon: Smartphone },
                    { label: 'UPI QR', Icon: QrCode },
                    { label: 'Credit / debit card', Icon: CreditCard },
                  ].map(({ label, Icon }) => (
                    <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-sand-beige px-3 py-1.5">
                      <Icon size={15} aria-hidden="true" /> {label}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-deep-espresso/70">
                  Choose an available method in secure Razorpay checkout. QR availability depends on your device and the merchant account.
                </p>
              </div>
            )}
            {!status?.ref && (
              <div className="mt-3 flex items-center gap-3">
                {step > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    className="rounded-full border px-5 py-3 text-sm"
                    onClick={() => move(step - 1)}
                  >
                    Back
                  </button>
                )}
                {step < 2 ? (
                  <button
                    type="button"
                    className="flex-1 rounded-full bg-coffee-brown p-3 text-sm font-semibold text-white"
                    onClick={advance}
                  >
                    {step === 0 ? 'Continue' : 'Review booking'} →
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy || !consent}
                    onClick={enquire}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#087a43] enabled:hover:bg-[#056237] px-2 py-3 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <MessageCircle size={16} />
                    Enquire on WhatsApp
                  </button>
                )}
              </div>
            )}
            {(status?.ref || (enabled && step === 2)) && (
              <>
                {status?.pending ? (
                  <p className="mt-2 text-sm">
                    Awaiting confirmation. Check your payment before trying again.
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={!enabled || busy || (!consent && !status?.ref)}
                    onClick={() => run(status?.ref, undefined, true)}
                    className="mt-4 w-full rounded-full bg-coffee-brown p-3 text-sm font-semibold text-white disabled:opacity-40"
                  >
                    {status?.ref ? 'Resume ₹99 checkout' : 'Pay ₹99 & book consultation'}
                  </button>
                )}
                {status?.ref && (
                  <button
                    type="button"
                    disabled={busy}
                    className="mt-3 w-full text-sm underline"
                    onClick={() => run(status.ref)}
                  >
                    Check payment status
                  </button>
                )}
              </>
            )}
          </>
        )}
        {status?.ref && !status.pending && (
          <button
            type="button"
            className="mt-4 block text-sm underline"
            disabled={busy}
            onClick={() => {
              if (store) localStorage.removeItem(store);
              setStatus(undefined);
              setStep(0);
              setDetails(emptyDetails);
              setName('');
              setPhone('');
              agree(false);
              attach(undefined);
              setError('');
            }}
          >
            Start another request
          </button>
        )}
        {busy && <p role="status">Checking payment…</p>}
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {error}
          </p>
        )}
      </dialog>
    </>
  );
}
