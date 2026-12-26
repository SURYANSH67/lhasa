'use client';

import { DetectCity } from '@/components/website/DetectCity';
import s from './booking.module.css';
import Image from 'next/image';
import { submitDesign } from '@/lib/designSubmission';
import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  MapPin,
  Video,
  Home,
  Check,
  User,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { studioDate } from '@/lib/designSlots';

export default function ConsultationPage({ searchParams }: { searchParams: Promise<{ type?: string | string[] }> }) {
  const {type} = React.use(searchParams);
  const [consultType, setConsultType] = useState<'studio' | 'video' | 'site'>(() => type === 'site' ? 'site' : type === 'video' ? 'video' : 'studio');
  const [selectedDate,setSelectedDate] = useState(()=>studioDate(1));
  const [selectedSlot,setSelectedSlot] = useState('');
  const [slots,setSlots] = useState<string[]>([]);
  const [error,setError] = useState('');
  const [saving,setSaving] = useState(false);
  const [loading,setLoading] = useState(true);
  const [refresh,reload] = useState(0);
  const minimumDate = studioDate();
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);
    setSlots([]);
    setSelectedSlot('');
    fetch('/api/design-requests?date='+encodeURIComponent(selectedDate),{signal:controller.signal,cache:'no-store'})
      .then(async res=>{
        if (!res.ok) throw new Error();
        const {slots}=await res.json();
        if (!controller.signal.aborted) { setSlots(slots); setLoading(false); }
      }).catch(()=>{
        if (!controller.signal.aborted) {setError('Unable to load appointments. Please retry.');setLoading(false);}
      });
    return ()=>controller.abort();
  },[selectedDate,refresh]);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    city: 'Noida / Greater Noida',
    propertyType: '3BHK Apartment',
    area: '',
    budget: '',
    notes: '',
  });

  const [planFile,setPlanFile] = useState<File | null>(null);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [bookingId, setBookingId] = useState('');
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !selectedSlot || activeStep!==3) return;
    setSaving(true);
    setError('');
    try {
      const response=await submitDesign({...formData,kind:'consultation',type:consultType,date:selectedDate,slot:selectedSlot,whatsappConsent,emailConsent}, planFile);
      const result=await response.json();
      if (!response.ok) {
        if (response.status===409) { setActiveStep(2); reload(n=>n+1); }
        setError(result.error || 'Unable to save. Please retry.');
        return;
      }
      const id=result.appointment.id;
      setBookingId(id);
      setBookingConfirmed(true);
    } catch {
      setError('Unable to confirm the appointment. Please check with the studio.');
    } finally {setSaving(false);}
  };

  return (
    <main className={s.page}>
      <section className={s.hero}>
        <div className={s.photo}>
          <Image fill priority sizes="(max-width: 760px) 100vw, 52vw" src="/hero-sunlit-living-4k.webp" alt="" />
        </div>
        <div className={s.copy}>
          <p className="lhasa-home-kicker">Personalized design consultation</p>
          <h1>Book an Architectural <em>Design Session</em></h1>
          <p>Meet our senior interior architects at our Greater Noida West studio, connect over a virtual 3D screen share, or schedule an in-person site visit.</p>
          <div className={s.features}>
            <span><CalendarIcon />Flexible Slots</span>
            <span><Video />Virtual Consultation</span>
            <span><User />Expert Architects</span>
          </div>
        </div>
      </section>

      {bookingConfirmed ? (
        <section className="relative z-10 mx-auto -mt-12 max-w-4xl px-4 sm:px-6">
          <div className="rounded-3xl border border-white/80 bg-[#fffdfa]/95 p-7 text-center shadow-[0_24px_70px_-38px_rgba(62,39,24,.42)] backdrop-blur-xl sm:p-12">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#edf3e9] text-[#587048]"><Check className="h-7 w-7" /></div>
            <span className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#8a5a3c]">Booking request received</span>
            <h2 className="mt-2 font-serif text-3xl text-[#30231c]">We look forward to meeting you</h2>
            <p className="mt-2 text-sm text-[#46372d]/70">Our studio will confirm your selected time shortly.</p>
            <p className="mt-2 text-sm text-[#46372d]/70">Booking reference: <strong className="font-mono text-[#85512f]">{bookingId}</strong></p>
            <div className="mx-auto my-6 max-w-lg space-y-3 rounded-2xl border border-[#eadfd3] bg-[#f8f2ea] p-5 text-left text-xs">
              <div className="flex justify-between gap-4"><span className="text-[#46372d]/60">Session</span><strong className="text-right capitalize text-[#30231c]">{consultType} consultation</strong></div>
              <div className="flex justify-between gap-4"><span className="text-[#46372d]/60">Date &amp; time</span><strong className="text-right text-[#30231c]">{selectedDate} · {selectedSlot}</strong></div>
              <div className="flex justify-between gap-4"><span className="text-[#46372d]/60">Client</span><strong className="text-right text-[#30231c]">{formData.name} ({formData.phone})</strong></div>
              <div className="flex justify-between gap-4"><span className="text-[#46372d]/60">Location / venue</span><strong className="max-w-[65%] text-right text-[#30231c]">{consultType === 'studio' ? 'Golden I, T3-841, Greater Noida West' : consultType === 'site' ? `${formData.city} (On-site)` : 'Google Meet video link (sent via WhatsApp)'}</strong></div>
            </div>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href={`https://wa.me/918448333561?text=${encodeURIComponent(`Hello Lhasa Interiors, my Consultation Booking ID is ${bookingId} on ${selectedDate} at ${selectedSlot}. Please confirm my meeting.`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#20b859] sm:w-auto"><MessageSquare className="h-4 w-4"/> Message Studio on WhatsApp ↗</a>
              <Button href="/" variant="outline" size="md">Back to Homepage</Button>
            </div>
          </div>
        </section>
      ) : (
        <section className={s.panel} aria-label="Book a consultation">
          <form onSubmit={handleBooking}>
            <ol className={s.steps} aria-label="Booking progress">
              {['Consultation Format', 'Date & Time', 'Project & Contact Details'].map((title, i) => (
                <li key={title} aria-current={activeStep === i + 1 ? 'step' : undefined}>
                  <span>{i + 1 < activeStep ? <Check size={18} aria-label="Completed" /> : i + 1}</span>
                  {title}
                </li>
              ))}
            </ol>
            {error && <div role="alert" className="px-6 pt-4 text-red-800">{error} {activeStep===2 && <button type="button" onClick={()=>{setError('');reload(n=>n+1);}}>Retry</button>}</div>}

            {activeStep === 1 ? <div className={s.body}>
              <section>
                <h2>1. Select a consultation format</h2>
                <div className={s.options}>
                  {[
                    { id: 'studio', title: 'Studio Visit', desc: 'Visit our Greater Noida West Experience Center. Explore material swatches and live kitchens.', icon: MapPin },
                    { id: 'video', title: 'Video Consultation', desc: 'A personal design session with screen sharing and a 3D floor plan review.', icon: Video },
                    { id: 'site', title: 'On-Site Visit', desc: 'In-person visit across Delhi NCR for measurements and a space review.', icon: Home },
                  ].map(({ id, title, desc, icon: Icon }) => (
                    <button key={id} type="button" onClick={() => setConsultType(id as typeof consultType)}
                      aria-pressed={consultType === id}>
                      <Icon strokeWidth={1.6} aria-hidden />
                      <span><strong>{title}</strong>{desc}</span>
                      <span className={s.check}>{consultType === id && <Check size={14} aria-hidden />}</span>
                    </button>
                  ))}
                </div>
              </section>
              <div className={s.actions}>
                <p><ShieldCheck strokeWidth={1.5} />Complimentary first consultation. No commitment required.</p>
                <button type="button" onClick={() => setActiveStep(2)}>Next: Date &amp; Time <ArrowRight size={18} /></button>
              </div>
            </div> : activeStep === 2 ? <div className={s.body}>
              <section>
                <h2>2. Select a date &amp; convenient time</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Preferred date<input type="date" value={selectedDate} min={minimumDate} onChange={(e) => {setSelectedDate(e.target.value);setError('');}} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-2.5 text-xs text-[#30231c] outline-none transition focus:border-[#9b6d43] focus:ring-2 focus:ring-[#9b6d43]/10"/></label>
                  <div>
                  <label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">{consultType === 'site' ? 'Site city' : 'Property city'}<select value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-2.5 text-xs text-[#30231c] outline-none transition focus:border-[#9b6d43] focus:ring-2 focus:ring-[#9b6d43]/10"><option>Noida / Greater Noida</option><option>Delhi</option><option>Gurugram</option><option>Ghaziabad</option><option>Faridabad</option>{consultType !== 'site' && <option>Online Worldwide</option>}</select></label>
                    <DetectCity value={formData.city} noidaLabel="Noida / Greater Noida" onCity={city => setFormData(prev => ({ ...prev, city }))} />
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <p className="col-span-full text-sm" role="status">{loading ? 'Checking availability…' : slots.length ? 'Available times (IST)' : 'No available times. Choose another date.'}</p>
                  {slots.map((slot) => <button key={slot} type="button" onClick={() =>  {setSelectedSlot(slot);setError('');}} aria-pressed={selectedSlot === slot} className={`rounded-xl border px-2.5 py-2.5 text-[10px] font-medium transition sm:text-xs ${selectedSlot === slot ? 'border-[#754624] bg-[#754624] text-white shadow-[0_7px_18px_-12px_rgba(62,39,24,.8)]' : 'border-[#e6d8c9] bg-[#f9f2e9] text-[#48382c] hover:border-[#b98f6a] hover:bg-[#f6eadb]'}`}>{slot}</button>)}
                </div>
              </section>
              <div className={s.actions}><button type="button" onClick={() => setActiveStep(1)} disabled={saving} className="rounded-full border border-[#cdb9a7] px-5 py-3 text-xs font-medium text-[#754624] transition hover:bg-[#f8f2ea]">← Back to format</button><button type="button" disabled={loading || !selectedSlot} onClick={() => setActiveStep(3)} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#754624] px-5 py-3 text-xs font-semibold text-white shadow-[0_12px_24px_-16px_rgba(62,39,24,.7)] transition hover:bg-[#50311f]">Next: Project &amp; Contact Details <span aria-hidden="true">→</span></button></div>
            </div> : <div className={s.body}>
              <div><h2>3. Project &amp; contact details</h2><p className="mt-1 text-xs text-[#5c4e44]/70">Share a few details so our architect can prepare for your session.</p></div>
              <div className="grid gap-3 sm:grid-cols-2"><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Full name *<input type="text" required autoComplete="name" minLength={2} placeholder="Your full name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Mobile phone *<input type="tel" required autoComplete="tel" inputMode="tel" minLength={7} maxLength={18} pattern="[+]?(?:[ \(\)\-]*[0-9]){7,15}" title="Enter a valid phone number, including country code if needed." placeholder="WhatsApp-enabled number" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Approximate area<input type="number" min="100" placeholder="Area in sq.ft. (optional)" value={formData.area} onChange={(e) => setFormData({ ...formData, area: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Project budget<select value={formData.budget} onChange={(e) => setFormData({ ...formData, budget: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"><option value="">Choose a budget (optional)</option><option>Under ₹10 lakh</option><option>₹10–20 lakh</option><option>₹20–40 lakh</option><option>₹40 lakh+</option><option>Not decided yet</option></select></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Email address<input type="email" autoComplete="email" placeholder="Email (optional)" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Property type<input type="text" placeholder="e.g. 3BHK apartment" value={formData.propertyType} onChange={(e) => setFormData({ ...formData, propertyType: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label></div>
              <label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Project notes<textarea rows={3} placeholder="Design preferences, Vastu questions, or priorities (optional)" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label>
              <div className="space-y-1 text-sm">
                <label className="block">Floor plan (optional) · JPG, PNG or PDF up to 10 MB
                  <input type="file" accept=".png,.jpg,.jpeg,.pdf" className="mt-2 block w-full"
                    onChange={e=>{ setPlanFile(e.target.files?.[0] ?? null); e.target.value=''; }}/>
                </label>
                {planFile && <p className="break-all">{planFile.name} <button type="button" className="underline" onClick={()=>setPlanFile(null)}>Remove</button></p>}
              </div>
              <div className="space-y-2 rounded-2xl border border-[#eadfd3] bg-[#f8f2ea] p-4 text-[10px] leading-relaxed text-[#5c4e44]/85 sm:text-xs"><label className="flex items-start gap-2.5"><input type="checkbox" checked={whatsappConsent} onChange={(event) => setWhatsappConsent(event.target.checked)} className="mt-0.5 accent-[#603B27]"/><span>I agree to receive consultation confirmations and project updates on WhatsApp. I can opt out at any time.</span></label>{formData.email && <label className="flex items-start gap-2.5"><input type="checkbox" checked={emailConsent} onChange={(event) => setEmailConsent(event.target.checked)} className="mt-0.5 accent-[#603B27]"/><span>I agree to receive consultation confirmations and project updates by email. I can opt out at any time.</span></label>}</div>
              <div className={s.actions}><button type="button" onClick={() => setActiveStep(2)} disabled={saving} className="rounded-full border border-[#cdb9a7] px-5 py-3 text-xs font-medium text-[#754624] transition hover:bg-[#f8f2ea]">← Back to date &amp; time</button><button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#754624] px-5 py-3 text-xs font-semibold text-white shadow-[0_12px_24px_-16px_rgba(62,39,24,.7)] transition hover:bg-[#50311f]">{saving ? 'Saving…' : 'Confirm appointment'} <span aria-hidden="true">↗</span></button></div>
            </div>}
          </form>
        </section>
      )}
    </main>
  );
}
