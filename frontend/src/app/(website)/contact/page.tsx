'use client';

import React, { useState } from 'react';
import Link from "next/link";
import { Phone, Mail, MessageCircle, MapPin, Clock, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';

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
    <main className="pt-8 pb-16 sm:pt-12 sm:pb-24 bg-transparent min-h-screen">
      <div className="site-width">
        {/* Header */}
        <div className="max-w-3xl mb-16">
          <p className="text-[11px] sm:text-xs uppercase tracking-[0.2em] text-muted-bronze font-medium mb-2.5">
            Connect With Our Studio
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-deep-espresso font-normal leading-[1.18] mb-5 tracking-tight">
            We are always here <br />
            for a <em className="italic font-normal text-muted-bronze">good conversation.</em>
          </h1>
          <p className="text-sm sm:text-base text-deep-espresso/75 leading-relaxed font-normal">
            Visit our experience center in Greater Noida West, connect via WhatsApp for quick answers, or
            submit an enquiry for your upcoming home or commercial space.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12">
          {/* Left Column: Direct Contact & Location Info */}
          <div className="lg:col-span-5 glass-panel rounded-2xl p-8 sm:p-10 flex flex-col gap-6">
            <h2 className="font-serif text-2xl text-deep-espresso">Studio Details</h2>

            <div className="space-y-4 text-sm text-deep-espresso/80">
              <a href="tel:+918448333561" className="flex items-center gap-3 hover:text-muted-bronze transition-colors">
                <Phone className="w-5 h-5 text-muted-bronze shrink-0" />
                <span>+91-8448333561</span>
              </a>
              <a href="mailto:care@lhasainteriors.com" className="flex items-center gap-3 hover:text-muted-bronze transition-colors">
                <Mail className="w-5 h-5 text-muted-bronze shrink-0" />
                <span>care@lhasainteriors.com</span>
              </a>
              <a href="https://wa.me/918448333561" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 text-emerald-700 hover:text-emerald-800 transition-colors font-medium">
                <MessageCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>WhatsApp: +91-8448333561 ↗</span>
              </a>
              <div className="flex items-start gap-3 pt-2 border-t border-sand">
                <MapPin className="w-5 h-5 text-muted-bronze shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-deep-espresso">Lhasa Interiors Studio</strong>
                  <span>Golden I, T3-841, Techzone 4, Greater Noida West, Uttar Pradesh 201306, Delhi NCR</span>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-2 border-t border-sand">
                <Clock className="w-5 h-5 text-muted-bronze shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-deep-espresso">Visiting Hours</strong>
                  <span>Monday – Saturday: 10:00 AM – 7:30 PM</span> <br />
                  <span className="text-xs text-deep-espresso/60">Sunday: By prior confirmed appointment</span>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-4 border-t border-sand">
              <Button href="/consultation" variant="bronze" size="sm" className="w-full">
                Book In-Person Studio Slot ↗
              </Button>
            </div>
          </div>

          {/* Right Column: Direct Message Form */}
          <div id="quote" className="scroll-mt-24 lg:col-span-7 flex flex-col glass-panel rounded-2xl p-8 sm:p-10">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6 lg:flex-1">
              <label hidden aria-hidden="true">Leave blank<input name="website" tabIndex={-1} autoComplete="off" /></label>
              <h2 className="font-serif text-2xl text-deep-espresso">Request a quote or send a message</h2>
              <p className="text-xs text-deep-espresso/60">
                Share your project details by email or WhatsApp.{' '}
                <Link href="/get-a-quote" className="underline underline-offset-2">Get an instant estimate instead</Link>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2"
                  >
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    autoComplete="name"
                    maxLength={100}
                    pattern=".*\S.*"
                    required
                    placeholder="e.g. Rohini Gupta"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2"
                  >
                    Mobile Number *
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={21}
                    pattern="[+]?(?: *[0-9]){7,15} *"
                    title="Enter your phone number with digits and optional spaces."
                    required
                    placeholder="e.g. 9811002233"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    placeholder="e.g. rohini@gmail.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-city"
                    className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2"
                  >
                    Property Location
                  </label>
                  <select
                    id="contact-city"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                  >
                    <option>Noida / Greater Noida West</option>
                    <option>Delhi</option>
                    <option>Gurugram</option>
                    <option>Ghaziabad</option>
                    <option>Faridabad</option>
                    <option>Other / Remote Consultation</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col lg:flex-1">
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2"
                >
                  How can we help?
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  maxLength={4000}
                  placeholder="Tell us about your space, carpet area, expected possession date, or specific questions..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-4 py-3 glass-input rounded-xl text-sm lg:flex-1"
                ></textarea>
              </div>

              {feedback && <p role={status === 'error' ? 'alert' : 'status'} className={status === 'error' ? 'text-sm text-red-700' : 'text-sm text-emerald-700'}>{feedback}</p>}
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <Button type="submit" variant="dark" size="lg" disabled={status === 'sending'} className="w-full sm:w-auto">
                  <Send className="w-4 h-4 mr-2" /> {status === 'sending' ? 'Sending…' : 'Send message'}
                </Button>
                <button
                  type="button"
                  onClick={openWhatsApp}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-700 px-7 py-3.5 text-sm sm:text-[15px] font-medium text-emerald-700 hover:bg-emerald-50 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" /> Continue on WhatsApp ↗
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
