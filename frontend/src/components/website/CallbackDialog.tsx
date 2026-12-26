'use client';

import { ProjectCity } from './ProjectCity';
import { useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { callbackBudgets, mobileDigits } from '@/lib/callback';
import { propertyTypes } from '@/lib/consultationDetails';

import styles from './CallbackDialog.module.css';

const action = 'site-action bg-coffee-brown text-white hover:bg-dark-walnut';

export function CallbackDialog() {
  const [city, setCity] = useState('');
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== 'idle') return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (!/^[6-9]\d{9}$/.test(mobileDigits(String(data.phone)))) {
      setError('Enter a 10-digit Indian mobile number, with or without +91.');
      return;
    }
    setError('');
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, kind: 'callback' }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setError(result.error || 'Unable to request a callback. Please try again.');
        setStatus('idle');
        return;
      }
      setStatus('sent');
    } catch {
      setError('We couldn’t confirm your request. Check your connection and try again.');
      setStatus('idle');
    }
  }

  return (
    <>
      <button type="button" className={action} aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
        Get a Free Consultation <ArrowUpRight size={16} aria-hidden />
      </button>
      <dialog ref={dialog} aria-labelledby="callback-heading" data-lenis-prevent=""
        onClose={() => { setOpen(false); if (status === 'sent') { setStatus('idle'); setCity(''); } setError(''); }}
        className="m-auto max-h-[90dvh] w-[min(36rem,92vw)] overflow-y-auto overscroll-contain rounded-2xl bg-soft-cream p-5 text-left text-dark-walnut shadow-xl backdrop:bg-[#271528]/50 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <h2 id="callback-heading" className="text-3xl leading-tight">{status === 'sent' ? 'Request received' : 'Request a callback'}</h2>
          <button type="button" aria-label="Close callback form" onClick={() => dialog.current?.close()} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-sand-beige"><X size={18} /></button>
        </div>
        {status === 'sent' ? (
          <p role="status" className="mt-4">Thank you. Our team will call you to discuss your project.</p>
        ) : (
          <form onSubmit={submit} className={styles.form}>
            <div className={styles.pair}>
            <label>Full name<input placeholder="Your name" autoComplete="name" name="name" required maxLength={100} pattern=".*\S.*" /></label>
            <label>Mobile number<input type="tel" name="phone" autoComplete="tel" required maxLength={20} placeholder="+91 98765 43210" /></label>
            </div>
            <ProjectCity city={city} setCity={setCity} disabled={!open || status === 'sending'} />
            <div className={styles.pair}>
            <label>Property type<select name="propertyType" required defaultValue="">
              <option value="" disabled>Select type</option>
              {propertyTypes.map(item => <option key={item}>{item}</option>)}
            </select></label>
            <label>Estimated budget <span className="font-normal">(optional)</span><select name="budget" defaultValue="">
              <option value="">Undecided</option>
              {callbackBudgets.map(item => <option key={item}>{item}</option>)}
            </select></label>
            </div>
            <p className="text-xs font-normal text-dark-walnut/80">We’ll call you about your project. <a className="underline" href="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy policy</a></p>
            {error && <p role="alert" className="text-red-800">{error}</p>}
            <button type="submit" disabled={status === 'sending'} className={action + ' disabled:opacity-60'}>
              {status === 'sending' ? 'Sending…' : 'Request a Callback'}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
