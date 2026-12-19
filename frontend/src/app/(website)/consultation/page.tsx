'use client';

import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  MapPin,
  Video,
  Home,
  Check,
  User,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { StudioLead } from '@/lib/studioMockData';
import { addLeadActivity, loadStudioLeads, saveStudioLeads } from '@/lib/studioLeads';

export default function ConsultationPage({ searchParams }: { searchParams?: { type?: string | string[] } }) {
  const [consultType, setConsultType] = useState<'studio' | 'video' | 'site'>(() => searchParams?.type === 'site' ? 'site' : 'studio');
  const [selectedDate, setSelectedDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
  });
  const [selectedSlot, setSelectedSlot] = useState('11:30 AM - 01:00 PM');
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

  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [bookingId, setBookingId] = useState('');
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  const today = new Date();
  const minimumDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  // Sample slots
  const slots = [
    '10:00 AM - 11:30 AM',
    '11:30 AM - 01:00 PM',
    '02:30 PM - 04:00 PM',
    '04:30 PM - 06:00 PM',
    '06:30 PM - 08:00 PM',
  ];

  const handleBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;

    const id = `LHASA-APT-${Math.floor(1000 + Math.random() * 9000)}`;
    setBookingId(id);
    setBookingConfirmed(true);

    // Save into localStorage for Studio CRM
    try {
      const existing = JSON.parse(localStorage.getItem('lhasa_consultations') || '[]');
      const newBooking = {
        id,
        clientName: formData.name,
        phone: formData.phone,
        email: formData.email,
        whatsappConsent,
        emailConsent: Boolean(formData.email && emailConsent),
        type: consultType,
        typeLabel:
          consultType === 'studio'
            ? 'Studio Experience Center'
            : consultType === 'video'
            ? 'Virtual Video Design Session'
            : 'On-site Laser Measurement Visit',
        date: selectedDate,
        slot: selectedSlot,
        city: formData.city,
        property: formData.propertyType,
        area: formData.area,
        budget: formData.budget,
        notes: formData.notes,
        status: 'Confirmed',
        linkedLeadId: '',
        assignedDesigner: 'Senior Interior Architect',
        created: new Date().toISOString(),
      };
      localStorage.setItem('lhasa_consultations', JSON.stringify([newBooking, ...existing]));
      const leads = loadStudioLeads();
      const match = leads.find((lead) => lead.phone.replace(/\D/g, '') === formData.phone.replace(/\D/g, ''));
      if (match) {
        newBooking.linkedLeadId = match.id;
        localStorage.setItem('lhasa_consultations', JSON.stringify([newBooking, ...existing]));
        const updated = leads.map((lead) => lead.id === match.id ? addLeadActivity({ ...lead, whatsappConsent: whatsappConsent || lead.whatsappConsent, emailConsent: emailConsent || lead.emailConsent, city: formData.city || lead.city, budget: formData.budget || lead.budget, propertyType: formData.area ? `${formData.propertyType} · ${formData.area} sq.ft.` : formData.propertyType || lead.propertyType, status: ['Won', 'Lost'].includes(lead.status) ? lead.status : 'Consultation Scheduled', consultationIds: [...(lead.consultationIds || []), id] }, `Consultation booked for ${selectedDate} at ${selectedSlot}`) : lead);
        saveStudioLeads(updated);
      } else {
        const propertySummary = formData.area ? `${formData.propertyType} · ${formData.area} sq.ft.` : formData.propertyType;
        const lead: StudioLead = { id: `LHASA-CN-${id}`, name: formData.name, phone: formData.phone, email: formData.email, whatsappConsent, emailConsent: Boolean(formData.email && emailConsent), city: formData.city, pincode: '', budget: formData.budget || 'Not specified', property: propertySummary, propertyType: propertySummary, services: 'Design consultation', status: 'Consultation Scheduled', assigned: 'Senior Interior Architect', created: new Date().toISOString(), leadSource: 'Website Consultation Booking', quoteAmount: 0, quoteVersion: 'v1.0', approvalStatus: 'Indicative Estimate', floorPlan: 'Not provided', finishTier: 'Not selected', consultationIds: [id], history: [{ time: new Date().toLocaleString('en-IN'), action: `Lead created through consultation booking · ${id}` }, { time: new Date().toLocaleString('en-IN'), action: `Consultation booked for ${selectedDate} at ${selectedSlot}` }] };
        saveStudioLeads([lead, ...leads]);
        newBooking.linkedLeadId = lead.id;
        localStorage.setItem('lhasa_consultations', JSON.stringify([newBooking, ...existing]));
      }
      const queueNotification = (channel: 'whatsapp' | 'email', recipient: string, consent: boolean) => {
        if (!consent || !recipient) return;
        void fetch('/api/automation/queue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ channel, eventType: 'consultation_confirmation', recipient, consent: true, idempotencyKey: `${id}:consultation:${channel}`, templateKey: 'consultation_confirmation', variables: { customer: formData.name, date: selectedDate, time: selectedSlot } }) }).catch(() => undefined);
      };
      queueNotification('whatsapp', formData.phone, whatsappConsent);
      queueNotification('email', formData.email, emailConsent);
    } catch (err) {
      console.error('Storage write skipped:', err);
    }
  };

  return (
    <main className="min-h-screen bg-[#f5eef7] pb-16 sm:pb-20">
      <section className="relative isolate min-h-[410px] overflow-hidden bg-[#eaddef] sm:min-h-[445px]">
        <div className="absolute inset-0 z-0">
          <img src="/hero-plum-luxury-4k.webp" alt="Lavender and plum luxury living room designed by Lhasa Interiors" className="h-full w-full object-cover object-center" />
        </div>
        <div className="absolute inset-0 z-10" style={{ background: 'linear-gradient(90deg, rgba(251,248,252,.99) 0%, rgba(251,248,252,.97) 30%, rgba(251,248,252,.88) 49%, rgba(251,248,252,.58) 66%, rgba(251,248,252,.12) 100%)' }} />
        <div className="relative z-20 mx-auto max-w-7xl px-6 pb-24 pt-12 sm:px-10 sm:pb-28 sm:pt-16 lg:px-14">
          <div className="max-w-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#54145f] sm:text-[11px]">Personalized design consultation <span className="ml-3 inline-block w-10 align-middle border-t border-[#a98552]" /></p>
            <h1 className="mt-4 max-w-lg font-serif text-4xl leading-[1.05] tracking-[-.04em] text-[#2d1733] sm:text-5xl lg:text-[3.5rem]">Book an architectural <span className="block font-normal text-[#54145f]">design session.</span></h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#4c3453]/85 sm:text-base">Meet our senior interior architects at our Greater Noida West studio, connect over a virtual 3D screen share, or schedule an in-person site measurement visit.</p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[#4c3453]/90 sm:text-xs"><span className="inline-flex items-center gap-2"><CalendarIcon className="h-4 w-4 text-[#54145f]"/> Flexible slots</span><span className="hidden h-5 border-l border-[#a98552]/45 sm:block"/><span className="inline-flex items-center gap-2"><Video className="h-4 w-4 text-[#54145f]"/> Virtual or on-site</span><span className="hidden h-5 border-l border-[#a98552]/45 sm:block"/><span className="inline-flex items-center gap-2"><User className="h-4 w-4 text-[#54145f]"/> Expert architects</span></div>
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
        <section className="relative z-10 mx-auto -mt-12 max-w-5xl px-4 sm:px-6">
          <form onSubmit={handleBooking} className="overflow-hidden rounded-3xl border border-white/85 bg-[#fffdfa]/95 shadow-[0_24px_70px_-38px_rgba(62,39,24,.42)] backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-b border-[#eee4d9] px-4 py-4 sm:gap-x-6 sm:px-8 sm:py-5">
              {[{ number: 1, title: 'Consultation Format' }, { number: 2, title: 'Date & Time' }, { number: 3, title: 'Project & Contact Details' }].map(({ number, title }, index) => {
                const complete = number < activeStep;
                const current = activeStep === number;
                return <React.Fragment key={number}><div className="flex items-center gap-2"><span className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${current ? 'border-[#6f4024] bg-[#754624] text-white shadow-md' : complete ? 'border-[#e8d7c5] bg-[#f5eadd] text-[#754624]' : 'border-[#e6ddd3] bg-[#faf7f2] text-[#76685d]'}`}>{complete && number === 1 && activeStep === 3 ? <Check className="h-4 w-4"/> : number}</span><span className={`text-[10px] sm:text-xs ${current ? 'font-semibold text-[#30231c]' : 'text-[#6b5d52]'}`}>{title}</span></div>{index < 2 && <span className="hidden w-8 border-t border-[#c8b6a5] sm:block sm:w-12"/>}</React.Fragment>;
              })}
            </div>

            {activeStep === 1 ? <div className="space-y-5 px-5 py-5 sm:px-8 sm:py-6">
              <section>
                <h2 className="text-sm font-semibold text-[#30231c] sm:text-base">1. Select consultation format</h2>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  {[
                    { id: 'studio', title: 'Studio Visit', desc: 'Visit our Greater Noida West Experience Center. Explore material swatches and live kitchens.', icon: MapPin },
                    { id: 'video', title: 'Video Consultation', desc: 'A personal design session with screen sharing and a 3D floor plan review.', icon: Video },
                    { id: 'site', title: 'On-Site Visit', desc: 'In-person visit across Delhi NCR for measurements and a space review.', icon: Home },
                  ].map((item) => { const Icon = item.icon; const selected = consultType === item.id; return <button key={item.id} type="button" onClick={() => setConsultType(item.id as typeof consultType)} aria-pressed={selected} className={`relative flex min-h-[112px] items-start gap-3 rounded-2xl border p-4 text-left transition duration-200 ${selected ? 'border-[#8a5734] bg-[#fbf3e9] shadow-[0_8px_22px_-18px_rgba(62,39,24,.6)] ring-1 ring-[#8a5734]/15' : 'border-[#e5dbcf] bg-white/55 hover:border-[#c9a98b] hover:bg-[#fdfaf6]'}`}><Icon className="mt-0.5 h-6 w-6 shrink-0 text-[#754624]" strokeWidth={1.7}/><span className="min-w-0"><strong className="block text-xs font-semibold text-[#30231c] sm:text-sm">{item.title}</strong><span className="mt-1.5 block text-[10px] leading-relaxed text-[#5c4e44]/80 sm:text-[11px]">{item.desc}</span></span><span className={`absolute right-3 top-3 flex h-4 w-4 items-center justify-center rounded-full border ${selected ? 'border-[#754624] bg-[#754624] text-white' : 'border-[#b8a797] bg-white/60'}`}>{selected && <Check className="h-2.5 w-2.5"/>}</span></button>; })}
                </div>
              </section>

              <div className="flex flex-col gap-3 border-t border-[#eee4d9] pt-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2 text-[10px] leading-relaxed text-[#5c4e44]/75"><ShieldCheck className="h-4 w-4 shrink-0 text-[#8a5a3c]"/>Complimentary first consultation · no commitment required.</div><button type="button" onClick={() => setActiveStep(2)} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#754624] px-5 py-3 text-xs font-semibold text-white shadow-[0_12px_24px_-16px_rgba(62,39,24,.7)] transition hover:bg-[#50311f]">Next: Date &amp; Time <span aria-hidden="true">→</span></button></div>
            </div> : activeStep === 2 ? <div className="space-y-5 px-5 py-5 sm:px-8 sm:py-6">
              <section>
                <h2 className="text-sm font-semibold text-[#30231c] sm:text-base">2. Select a date &amp; convenient time</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Preferred date<input type="date" value={selectedDate} min={minimumDate} onChange={(e) => setSelectedDate(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-2.5 text-xs text-[#30231c] outline-none transition focus:border-[#9b6d43] focus:ring-2 focus:ring-[#9b6d43]/10"/></label>
                  <label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">{consultType === 'site' ? 'Site city' : 'Property city'}<select value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-2.5 text-xs text-[#30231c] outline-none transition focus:border-[#9b6d43] focus:ring-2 focus:ring-[#9b6d43]/10"><option>Noida / Greater Noida</option><option>Delhi</option><option>Gurugram</option><option>Ghaziabad</option><option>Faridabad</option>{consultType !== 'site' && <option>Online Worldwide</option>}</select></label>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {slots.map((slot) => <button key={slot} type="button" onClick={() => setSelectedSlot(slot)} aria-pressed={selectedSlot === slot} className={`rounded-xl border px-2.5 py-2.5 text-[10px] font-medium transition sm:text-xs ${selectedSlot === slot ? 'border-[#754624] bg-[#754624] text-white shadow-[0_7px_18px_-12px_rgba(62,39,24,.8)]' : 'border-[#e6d8c9] bg-[#f9f2e9] text-[#48382c] hover:border-[#b98f6a] hover:bg-[#f6eadb]'}`}>{slot}</button>)}
                </div>
              </section>
              <div className="flex flex-col-reverse gap-3 border-t border-[#eee4d9] pt-4 sm:flex-row sm:items-center sm:justify-between"><button type="button" onClick={() => setActiveStep(1)} className="rounded-full border border-[#cdb9a7] px-5 py-3 text-xs font-medium text-[#754624] transition hover:bg-[#f8f2ea]">← Back to format</button><button type="button" onClick={() => setActiveStep(3)} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#754624] px-5 py-3 text-xs font-semibold text-white shadow-[0_12px_24px_-16px_rgba(62,39,24,.7)] transition hover:bg-[#50311f]">Next: Project &amp; Contact Details <span aria-hidden="true">→</span></button></div>
            </div> : <div className="space-y-5 px-5 py-5 sm:px-8 sm:py-6">
              <div><h2 className="text-sm font-semibold text-[#30231c] sm:text-base">3. Project &amp; contact details</h2><p className="mt-1 text-xs text-[#5c4e44]/70">Share a few details so our architect can prepare for your session.</p></div>
              <div className="grid gap-3 sm:grid-cols-2"><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Full name *<input type="text" required autoComplete="name" minLength={2} placeholder="Your full name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Mobile phone *<input type="tel" required autoComplete="tel" inputMode="tel" minLength={7} maxLength={18} pattern="[+]?(?:[ \(\)\-]*[0-9]){7,15}" title="Enter a valid phone number, including country code if needed." placeholder="WhatsApp-enabled number" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Approximate area<input type="number" min="100" placeholder="Area in sq.ft. (optional)" value={formData.area} onChange={(e) => setFormData({ ...formData, area: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Project budget<select value={formData.budget} onChange={(e) => setFormData({ ...formData, budget: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"><option value="">Choose a budget (optional)</option><option>Under ₹10 lakh</option><option>₹10–20 lakh</option><option>₹20–40 lakh</option><option>₹40 lakh+</option><option>Not decided yet</option></select></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Email address<input type="email" autoComplete="email" placeholder="Email (optional)" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label><label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Property type<input type="text" placeholder="e.g. 3BHK apartment" value={formData.propertyType} onChange={(e) => setFormData({ ...formData, propertyType: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label></div>
              <label className="block text-[10px] font-medium text-[#5c4e44] sm:text-xs">Project notes<textarea rows={3} placeholder="Design preferences, Vastu questions, or priorities (optional)" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfd3c7] bg-white/75 px-3.5 py-3 text-xs outline-none focus:border-[#9b6d43]"/></label>
              <div className="space-y-2 rounded-2xl border border-[#eadfd3] bg-[#f8f2ea] p-4 text-[10px] leading-relaxed text-[#5c4e44]/85 sm:text-xs"><label className="flex items-start gap-2.5"><input type="checkbox" checked={whatsappConsent} onChange={(event) => setWhatsappConsent(event.target.checked)} className="mt-0.5 accent-[#603B27]"/><span>I agree to receive consultation confirmations and project updates on WhatsApp. I can opt out at any time.</span></label>{formData.email && <label className="flex items-start gap-2.5"><input type="checkbox" checked={emailConsent} onChange={(event) => setEmailConsent(event.target.checked)} className="mt-0.5 accent-[#603B27]"/><span>I agree to receive consultation confirmations and project updates by email. I can opt out at any time.</span></label>}</div>
              <div className="flex flex-col-reverse gap-3 border-t border-[#eee4d9] pt-4 sm:flex-row sm:items-center sm:justify-between"><button type="button" onClick={() => setActiveStep(2)} className="rounded-full border border-[#cdb9a7] px-5 py-3 text-xs font-medium text-[#754624] transition hover:bg-[#f8f2ea]">← Back to date &amp; time</button><button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#754624] px-5 py-3 text-xs font-semibold text-white shadow-[0_12px_24px_-16px_rgba(62,39,24,.7)] transition hover:bg-[#50311f]">Confirm appointment <span aria-hidden="true">↗</span></button></div>
            </div>}
          </form>
        </section>
      )}
    </main>
  );
}
