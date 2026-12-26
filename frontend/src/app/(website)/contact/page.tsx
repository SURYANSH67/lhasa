'use client';

import { DetectCity } from '@/components/website/DetectCity';
import React, { useState } from 'react';
import Link from "next/link";
import { Phone, Mail, MessageCircle, MapPin, Clock, Send, CalendarCheck, ArrowUpRight, UserRound, ChevronDown, MessageSquareText } from 'lucide-react';
import s from './contact.module.css';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: 'Noida / Greater Noida West',
    message: '',
  });

  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const openWhatsApp = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.form?.reportValidity()) return;
    const message = [
      'Hello Lhasa Interiors, I would like to enquire about interior design.',
      `Name: ${form.name.trim()}`,
      `Mobile: ${form.phone.trim()}`,
      `Email: ${form.email.trim()}`,
      `Location: ${form.city}`,
      '',
      form.message.trim(),
    ].join('\n');
    window.open(`https://wa.me/918448333561?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    setFeedback('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({...form,website:new FormData(e.currentTarget).get('website')}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send your message.');
      setStatus('sent');
      setFeedback('Thank you. Our studio has received your enquiry.');
      setForm({ name: '', phone: '', email: '', city: 'Noida / Greater Noida West', message: '' });
    } catch (error) {
      setStatus('error');
      setFeedback(error instanceof Error ? error.message : 'Unable to send your message. Please try again.');
    }
  };

  return (
    <main className={s.page}>
      <div className="site-width">
        <header className={s.hero}>
          <p className={s.kicker}>Connect with our studio</p>
          <h1>We are always here for a good conversation.</h1>
          <p>Visit our experience centre in Greater Noida West, connect via WhatsApp for quick answers, or send us an enquiry about your home or commercial space.</p>
        </header>
        <div className={s.panels}>
          <section className={s.studio} aria-labelledby="studio-details">
            <div className={s.heading}>
              <span><MapPin /></span>
              <div><h2 id="studio-details">Studio Details</h2><p>Get in touch or visit our studio.</p></div>
            </div>
            <div className={s.details}>
              <a href="tel:+918448333561"><Phone />+91 84483 33561</a>
              <a href="mailto:care@lhasainteriors.com"><Mail />care@lhasainteriors.com</a>
              <a href="https://wa.me/918448333561" target="_blank" rel="noopener noreferrer">
                <MessageCircle className={s.whatsapp} /><span>WhatsApp: +91 84483 33561 ↗</span>
              </a>
              <div><MapPin /><p><strong>Lhasa Interiors Studio</strong>Golden I, T3-841, Techzone 4,<br />Greater Noida West, Uttar Pradesh 201306, Delhi NCR</p></div>
              <div><Clock /><p><strong>Visiting Hours</strong>Mon – Sat: 10:00&nbsp;AM – 7:30&nbsp;PM<br /><small>Sunday by prior appointment</small></p></div>
            </div>
            <Link className={s.visit} href="/consultation?type=studio"><CalendarCheck size={19} />Book a Studio Visit <ArrowUpRight size={16} /></Link>
          </section>
          <section className={s.enquiry} aria-labelledby="enquiry-title">
            <div className={s.heading}>
              <span><MessageSquareText /></span>
              <div>
                <h2 id="enquiry-title">Request a Quote or Send a Message</h2>
                <p>Share your project details or <Link href="/get-a-quote">get an instant estimate</Link>.</p>
              </div>
            </div>
            <form onSubmit={handleSubmit} className={s.form}>
              <input type="hidden" name="website" />
              <label>Your Name *
                <span className={s.field}><UserRound />
                  <input name="name" autoComplete="name" required maxLength={100} pattern=".*\S.*" placeholder="e.g. Rohini Gupta" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </span>
              </label>
              <label>Mobile Number *
                <span className={s.field}><Phone />
                  <input name="phone" autoComplete="tel" type="tel" required maxLength={20} pattern="[+]?(?: *[0-9]){7,15} *" placeholder="e.g. 9811002233" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </span>
              </label>
              <label>Email Address *
                <span className={s.field}><Mail />
                  <input name="email" autoComplete="email" type="email" required maxLength={190} placeholder="e.g. rohini@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </span>
              </label>
              <div>
                <div className={s.location}>
                  <label htmlFor="contact-city">Property Location</label>
                  <DetectCity value={form.city} noidaLabel="Noida / Greater Noida West" onCity={city => setForm(prev => ({ ...prev, city }))} />
                </div>
                <span className={s.field}><MapPin />
                  <select name="city" id="contact-city" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })}>
                    <option>Noida / Greater Noida West</option>
                    <option>Delhi</option>
                    <option>Gurugram</option>
                    <option>Ghaziabad</option>
                    <option>Faridabad</option>
                    <option>Other / Remote Consultation</option>
                  </select>
                  <ChevronDown />
                </span>
              </div>
              <label className={s.full}>How Can We Help? *
                <span className={s.field}><MessageSquareText />
                  <textarea name="message" rows={4} required maxLength={4000} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Tell us about your space, preferred style or specific requirements…" />
                </span>
              </label>
              {feedback && <p role={status === 'error' ? 'alert' : 'status'} className={s.full + (status === 'error' ? ' text-red-800' : ' text-emerald-800')}>{feedback}</p>}
              <div className={s.actions}>
                <button type="submit" disabled={status === 'sending'}><Send size={18} />{status === 'sending' ? 'Sending…' : 'Send Message'}</button>
                <button type="button" onClick={openWhatsApp}><MessageCircle size={19} className="text-green-800" />Continue on WhatsApp <ArrowUpRight size={16} /></button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
