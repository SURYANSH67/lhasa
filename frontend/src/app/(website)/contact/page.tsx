'use client';

import React, { useState } from 'react';
import { Phone, Mail, MessageCircle, MapPin, Clock, Check, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: 'Noida',
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone) return;
    setSubmitted(true);
  };

  return (
    <main className="py-16 sm:py-24 bg-transparent min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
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
            Visit our experience center in Greater Noida West, connect via WhatsApp for quick answers,
            or submit an enquiry for your upcoming home or commercial space.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Direct Contact & Location Info */}
          <div className="lg:col-span-5 space-y-8">
            <div className="glass-panel rounded-2xl p-8 space-y-6">
              <h2 className="font-serif text-2xl text-deep-espresso">Studio Details</h2>

              <div className="space-y-4 text-sm text-deep-espresso/80">
                <a
                  href="tel:+918448333561"
                  className="flex items-center gap-3 hover:text-muted-bronze transition-colors"
                >
                  <Phone className="w-5 h-5 text-muted-bronze shrink-0" />
                  <span>+91-8448333561</span>
                </a>

                <a
                  href="mailto:care@lhasainteriors.com"
                  className="flex items-center gap-3 hover:text-muted-bronze transition-colors"
                >
                  <Mail className="w-5 h-5 text-muted-bronze shrink-0" />
                  <span>care@lhasainteriors.com</span>
                </a>

                <a
                  href="https://wa.me/918448333561"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-emerald-700 hover:text-emerald-800 transition-colors font-medium"
                >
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

              <div className="pt-4 border-t border-sand">
                <Button href="/consultation" variant="bronze" size="sm" className="w-full">
                  Book In-Person Studio Slot ↗
                </Button>
              </div>
            </div>

            {/* Google Maps Embed */}
            <div className="rounded-2xl overflow-hidden border border-white/60 h-64 relative shadow-md">
              <iframe
                title="Lhasa Interiors Studio Location Map"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
                src="https://maps.google.com/maps?q=Lhasa%20Interiors%20Golden%20I%20T3-841%20Greater%20Noida%20West&z=13&output=embed"
              ></iframe>
            </div>
          </div>

          {/* Right Column: Direct Message Form */}
          <div className="lg:col-span-7 glass-panel rounded-2xl p-8 sm:p-10">
            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-7 h-7" />
                </div>
                <h3 className="font-serif text-3xl text-deep-espresso">Thank you, {form.name}</h3>
                <p className="text-sm text-deep-espresso/70 max-w-md mx-auto">
                  Your message has been received by our client coordination team. A senior interior designer will get in touch with you shortly.
                </p>
                <div className="pt-6">
                  <Button
                    onClick={() => {
                      setSubmitted(false);
                      setForm({ name: '', phone: '', email: '', city: 'Noida', message: '' });
                    }}
                    variant="outline"
                    size="sm"
                  >
                    Send Another Message
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <h2 className="font-serif text-2xl text-deep-espresso mb-2">Send us a message</h2>
                <p className="text-xs text-deep-espresso/60 mb-6">
                  Fill in your details below and we will contact you within 24 business hours.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rohini Gupta"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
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
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. rohini@gmail.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2">
                      Property Location
                    </label>
                    <select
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

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-deep-espresso/80 mb-2">
                    How can we help?
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Tell us about your space, carpet area, expected possession date, or specific questions..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                  ></textarea>
                </div>

                <Button type="submit" variant="dark" size="lg" className="w-full sm:w-auto">
                  <Send className="w-4 h-4 mr-2" /> Send Message ↗
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
