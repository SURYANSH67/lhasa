'use client';

import { PaymentPlanner } from '@/components/website/ProjectPlanning';
import React, { useState, useEffect } from 'react';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Upload,
  FileText,
  Printer,
  MessageSquare,
  AlertCircle,
  X,
  ShieldCheck,
} from 'lucide-react';
import {
  calculateQuotation,
  defaultPricingConfig,
  getActivePricingConfig,
  PricingConfiguration,
  QuoteInputs,
  QuoteResult,
} from '@/lib/pricingEngine';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

const ROOM_OPTIONS = [
  'Full Home',
  'Living & Dining',
  'Kitchen',
  'Master Bedroom',
  'Guest / Kids Bedrooms',
  'Bathrooms',
];

const SERVICE_OPTIONS = [
  {
    name: 'Residential Interior Design',
    desc: 'Complete spatial planning, 3D design & turnkey execution',
  },
  {
    name: 'Modular Kitchen Design',
    desc: 'IS:710 BWP carcass, quartz counters & German hardware',
  },
  {
    name: 'Bedroom Interiors',
    desc: 'Acoustic headboards, sliding/hinged wardrobes & storage',
  },
  {
    name: 'Living Room Design',
    desc: 'Feature panelling, cove lighting, foyer & dining zones',
  },
  {
    name: 'Bathroom Design',
    desc: 'Waterproofing, floating vanities, stone cladding & lighting',
  },
  {
    name: 'Commercial Interior Design',
    desc: 'Retail showrooms, clinics & bespoke commercial interiors',
  },
  {
    name: 'Office Interiors',
    desc: 'Executive suites, workstations & acoustic glass partitions',
  },
  {
    name: 'Hospitality Interiors',
    desc: 'Boutique cafes, lounges & warm ambiance detailing',
  },
  {
    name: 'Vastu-Based Interior Design',
    desc: 'Directional zoning, Pooja mandir & practical balancing',
  },
];

export function QuoteWizard() {
  const [step, setStep] = useState(1);
  const [pricingConfig, setPricingConfig] = useState<PricingConfiguration>(defaultPricingConfig);

  const [inputs, setInputs] = useState<QuoteInputs>({
    fullName: '',
    phone: '',
    email: '',
    city: 'Noida',
    pincode: '201301',
    propertyType: 'flat',
    bhk: '3BHK',
    areaSqft: 1450,
    propertyStatus: 'ready_to_move',
    projectType: 'new',
    selectedRooms: ['Full Home', 'Living & Dining', 'Kitchen', 'Master Bedroom'],
    selectedServices: ['Residential Interior Design', 'Modular Kitchen Design'],
    finishTier: 'premium',
    materialNotes: 'Warm walnut veneer and linen finishes',
    stylePreference: 'Nature-Inspired Warm Walnut',
    budgetRange: '₹15L - ₹25L',
    timeline: 'Within 1–2 Months',
    floorPlanName: '',
    hasFloorPlan: false,
  });

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quoteResult, setQuoteResult] = useState<QuoteResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setPricingConfig(getActivePricingConfig());
    const query = new URLSearchParams(window.location.search);
    const source = query.get('studio');
    if (source !== 'design') return;
    const style = (query.get('style') || '').replace(/[^a-zA-Z0-9 ,()/&-]/g, '').slice(0, 120);
    const amount = Number(query.get('estimate'));
    const count = Number(query.get('items'));
    const notes = Number.isSafeInteger(amount) && amount > 0 && Number.isSafeInteger(count) && count > 0
        ? `Designer · ${count} items · preliminary allowance ₹${amount.toLocaleString('en-IN')} (separate from full estimate)`
        : 'Interior Designer';
    setInputs(prev => ({ ...prev, stylePreference: style || 'To be decided', materialNotes: notes }));
  }, []);

  // Exact 7-stage quotation flow per specification
  const steps = [
    { num: 1, title: 'Customer & OTP' },
    { num: 2, title: 'Property & Location' },
    { num: 3, title: 'Area & Rooms' },
    { num: 4, title: 'Services & Plan' },
    { num: 5, title: 'Materials & Finish' },
    { num: 6, title: 'Budget & Timeline' },
    { num: 7, title: 'Review & Submit' },
  ];

  const handleRoomToggle = (room: string) => {
    if (room === 'Full Home') {
      if (inputs.selectedRooms.includes('Full Home')) {
        setInputs({ ...inputs, selectedRooms: [] });
      } else {
        setInputs({ ...inputs, selectedRooms: [...ROOM_OPTIONS] });
      }
      return;
    }
    const next = new Set(inputs.selectedRooms);
    if (next.has(room)) {
      next.delete(room);
      next.delete('Full Home');
    } else {
      next.add(room);
    }
    setInputs({ ...inputs, selectedRooms: Array.from(next) });
  };

  const handleServiceToggle = (service: string) => {
    const next = new Set(inputs.selectedServices);
    if (next.has(service)) next.delete(service);
    else next.add(service);
    setInputs({ ...inputs, selectedServices: Array.from(next) });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        setErrorMsg('Floor plan file must be 10 MB or smaller.');
        return;
      }
      setErrorMsg('');
      setInputs({
        ...inputs,
        floorPlanName: file.name,
        hasFloorPlan: true,
      });
    }
  };

  const sendOtp = () => {
    const digits = inputs.phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setErrorMsg('Enter a valid 10-digit mobile number before requesting OTP.');
      return;
    }
    setErrorMsg('');
    setOtpSent(true);
    setOtpCode('7429');
  };

  const verifyOtp = () => {
    if (otpCode.trim() === '7429') {
      setOtpVerified(true);
      setErrorMsg('');
    } else {
      setErrorMsg('Verification code mismatch. Enter demo verification code 7429.');
    }
  };

  const handleNextStep = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!inputs.fullName.trim() || inputs.phone.replace(/\D/g, '').length < 10) {
        setErrorMsg('Please enter your full name and 10-digit mobile number.');
        return;
      }
      if (!otpVerified) {
        setErrorMsg('Please complete OTP verification (use Send OTP and Verify with 7429).');
        return;
      }
    }
    if (step === 3 && (!inputs.areaSqft || inputs.areaSqft < 250)) {
      setErrorMsg('Please enter an approximate area of at least 250 sq.ft.');
      return;
    }
    if (step === 4 && inputs.selectedServices.length === 0) {
      setErrorMsg('Please select at least one interior service.');
      return;
    }
    setStep((prev) => Math.min(7, prev + 1));
  };

  const handleCalculateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');

    setTimeout(() => {
      const latestConfig = getActivePricingConfig();
      setPricingConfig(latestConfig);
      const result = calculateQuotation(inputs, latestConfig);
      setQuoteResult(result);
      setIsSubmitting(false);

      try {
        const existing = JSON.parse(localStorage.getItem('lhasa_leads') || '[]');
        const now = new Date();
        const plus24h = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
        const plus48h = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();

        const newLead = {
          id: result.quoteId,
          name: inputs.fullName,
          phone: inputs.phone,
          whatsappConsent,
          emailConsent: Boolean(inputs.email && emailConsent),
          phoneVerified: otpVerified,
          verifiedAt: otpVerified ? now.toISOString() : undefined,
          email: inputs.email || 'care@lhasainteriors.com',
          city: inputs.city,
          pincode: inputs.pincode,
          budget: inputs.budgetRange,
          timeline: inputs.timeline,
          property: `${inputs.bhk} ${inputs.propertyType} (${inputs.areaSqft} sq.ft)`,
          propertyType: inputs.propertyType,
          bhk: inputs.bhk,
          areaSqft: inputs.areaSqft,
          possessionStatus: inputs.propertyStatus.replace(/_/g, ' '),
          projectType: inputs.projectType,
          rooms: inputs.selectedRooms.join(', '),
          services: inputs.selectedServices.join(', '),
          status: 'Quote Generated',
          assigned: 'Lhasa Design Desk',
          leadSource: 'Website Quote Wizard',
          created: now.toISOString(),
          followUp24hDue: plus24h,
          followUp48hDue: plus48h,
          followUp24hDone: false,
          followUp48hDone: false,
          quoteAmount: result.grandTotal,
          quoteVersion: result.version,
          quotationVersions: [{ version: result.version, amount: result.grandTotal, status: result.approvalStatus, createdAt: now.toISOString() }],
          approvalStatus: result.approvalStatus,
          quoteBreakdown: result,
          floorPlan: inputs.floorPlanName || 'Site measurement visit requested',
          finishTier: inputs.finishTier,
          notes: `Style: ${inputs.stylePreference}. Material preference: ${inputs.materialNotes}`,
          history: [
            {
              time: now.toLocaleString('en-IN'),
              action: 'Lead created through website quote wizard',
            },
            ...(otpVerified ? [{ time: now.toLocaleString('en-IN'), action: 'Customer phone verified by OTP' }] : []),
            { time: now.toLocaleString('en-IN'), action: inputs.floorPlanName ? `Floor plan uploaded: ${inputs.floorPlanName}` : 'No floor plan uploaded; site measurement can be arranged' },
            { time: now.toLocaleString('en-IN'), action: `Quote generated ${result.version} (${result.approvalStatus})` },
            { time: now.toLocaleString('en-IN'), action: `Follow-up scheduled for ${plus24h}` },
            { time: now.toLocaleString('en-IN'), action: `Second follow-up scheduled for ${plus48h}` },
          ],
        };
        localStorage.setItem('lhasa_leads', JSON.stringify([newLead, ...existing]));
        const queueNotification = (channel: 'whatsapp' | 'email', recipient: string, consent: boolean) => {
          if (!consent || !recipient) return;
          void fetch('/api/automation/queue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ channel, eventType: 'estimate_notification', recipient, consent: true, leadId: result.quoteId, idempotencyKey: `${result.quoteId}:estimate:${channel}`, templateKey: 'estimate_notification', variables: { customer: inputs.fullName, quoteReference: result.quoteId } }) }).catch(() => undefined);
        };
        queueNotification('whatsapp', inputs.phone, whatsappConsent);
        queueNotification('email', inputs.email, emailConsent);
      } catch (err) {
        console.error('Local storage write skipped:', err);
      }
    }, 350);
  };

  return (
    <div className="w-full mx-auto">
      {quoteResult ? (
        <div className="bg-white border border-sand-beige rounded-2xl p-6 sm:p-12 shadow-[0_16px_42px_-20px_rgba(56,37,27,0.18)]">
          {/* Branded Quotation Document Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-8 border-b border-sand-beige">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warm-ivory border border-natural-wood/50 text-coffee-brown text-[11px] font-medium uppercase tracking-[0.16em] mb-3">
                <ShieldCheck className="w-3.5 h-3.5" /> {quoteResult.approvalStatus} · {quoteResult.version}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-dark-walnut">
                Lhasa Interiors Indicative Quotation
              </h2>
              <p className="text-xs sm:text-sm text-dark-walnut/70 mt-1">
                Quote Reference: <strong className="font-mono text-coffee-brown">{quoteResult.quoteId}</strong> · Issued {quoteResult.date} · Valid {quoteResult.validDays} days
              </p>
            </div>

            <div className="text-left sm:text-right text-xs text-dark-walnut/75">
              <strong className="block font-serif text-base text-dark-walnut">Lhasa Interiors</strong>
              <span>Golden I, T3-841, Greater Noida West</span>
              <span className="block">+91-8448333561 · care@lhasainteriors.com</span>
            </div>
          </div>

          {/* Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-soft-cream border border-sand-beige rounded-xl my-6 text-xs">
            <div>
              <span className="block text-dark-walnut/55 uppercase tracking-wider text-[10px]">Client</span>
              <strong className="text-dark-walnut">{inputs.fullName}</strong>
              <span className="block text-dark-walnut/65">{inputs.phone}</span>
            </div>
            <div>
              <span className="block text-dark-walnut/55 uppercase tracking-wider text-[10px]">Property</span>
              <strong className="text-dark-walnut">{inputs.bhk} · {inputs.areaSqft} sq.ft</strong>
              <span className="block text-dark-walnut/65 capitalize">{inputs.propertyType.replace('_', ' ')}</span>
            </div>
            <div>
              <span className="block text-dark-walnut/55 uppercase tracking-wider text-[10px]">Location &amp; Timeline</span>
              <strong className="text-dark-walnut">{inputs.city} ({inputs.pincode})</strong>
              <span className="block text-dark-walnut/65">{inputs.timeline}</span>
            </div>
            <div>
              <span className="block text-dark-walnut/55 uppercase tracking-wider text-[10px]">Finish &amp; Floor Plan</span>
              <strong className="text-dark-walnut capitalize">{inputs.finishTier}</strong>
              <span className="block text-dark-walnut/65 truncate">{inputs.floorPlanName || 'Site audit scheduled'}</span>
            </div>
          </div>

          {/* Itemized Breakdown Table */}
          <div className="mb-8 overflow-x-auto">
            <h3 className="font-serif text-xl text-dark-walnut mb-3">
              Room-Wise Indicative Breakdown
            </h3>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-sand-beige bg-warm-ivory/60 text-dark-walnut uppercase tracking-wider">
                  <th className="py-3 px-3">Space / Scope</th>
                  <th className="py-3 px-3 text-right">Est. Area</th>
                  <th className="py-3 px-3 text-right">Rate / sq.ft</th>
                  <th className="py-3 px-3 text-right">Materials</th>
                  <th className="py-3 px-3 text-right">Execution</th>
                  <th className="py-3 px-3 text-right">Estimate (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-beige/60">
                {quoteResult.rooms.map((room, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-3 font-medium text-dark-walnut">{room.name}</td>
                    <td className="py-3 px-3 text-right font-mono text-dark-walnut/75">{room.sqft} sq.ft</td>
                    <td className="py-3 px-3 text-right font-mono text-dark-walnut/75">{formatCurrency(room.ratePerSqft)}</td>
                    <td className="py-3 px-3 text-right font-mono text-dark-walnut/75">{formatCurrency(room.materials)}</td>
                    <td className="py-3 px-3 text-right font-mono text-dark-walnut/75">{formatCurrency(room.labour)}</td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-dark-walnut">{formatCurrency(room.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Box */}
          <div className="p-6 bg-warm-ivory/50 border border-sand-beige rounded-xl space-y-2.5 text-xs mb-6">
            <div className="flex justify-between text-dark-walnut/80">
              <span>Indicative Subtotal (Materials + Turnkey Execution):</span>
              <span className="font-mono font-medium">{formatCurrency(quoteResult.subtotal)}</span>
            </div>
            <div className="flex justify-between text-dark-walnut/80">
              <span>Estimated GST ({pricingConfig.gstPercent}%):</span>
              <span className="font-mono font-medium">{formatCurrency(quoteResult.gstTax)}</span>
            </div>
            <div className="border-t border-sand-beige pt-3 flex justify-between items-baseline text-sm sm:text-base font-medium text-dark-walnut">
              <span>Total Indicative Turnkey Estimate:</span>
              <span className="font-mono text-coffee-brown text-xl sm:text-2xl font-bold">
                {formatCurrency(quoteResult.grandTotal)}
              </span>
            </div>
          </div>

          <p className="text-[11.5px] text-dark-walnut/70 leading-relaxed mb-8">
            <strong>Notice:</strong> This document is an automated <em>Indicative Estimate ({quoteResult.version})</em> based on standard Lhasa Interiors studio rates configured at base ₹{pricingConfig.baseRatePerSqft}/sq.ft. An <em>Approved Final Quotation</em> with binding itemized BOQ is issued after physical laser site measurement and final laminate/veneer/stone selection.
          </p>

          {/* Actions */}
          <div className="no-print flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-sand-beige">
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 border border-sand-beige bg-soft-cream hover:border-coffee-brown text-dark-walnut rounded-full text-xs font-medium transition-colors"
            >
              <Printer className="w-4 h-4 text-coffee-brown" /> Print / Save Quotation PDF
            </button>

            <a
              href={`https://wa.me/918448333561?text=${encodeURIComponent(
                `Hello Lhasa Interiors, my Quote Reference is ${quoteResult.quoteId} (${quoteResult.version}). Indicative Estimate: ${formatCurrency(quoteResult.grandTotal)} for ${inputs.bhk} (${inputs.areaSqft} sq.ft) in ${inputs.city}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-muted-olive text-soft-cream rounded-full text-xs font-medium hover:bg-dark-walnut transition-colors"
            >
              <MessageSquare className="w-4 h-4" /> Share on Studio WhatsApp ↗
            </a>

            <Button href="/consultation" variant="bronze" size="md" className="w-full sm:w-auto">
              Book Site Measurement Visit ↗
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-white bg-[#fffdfb] px-4 pb-6 shadow-[0_24px_70px_-38px_rgba(62,39,24,.42)] sm:rounded-[2rem] sm:px-8">
          <nav aria-label="Estimate progress" className="-mx-4 mb-6 flex items-center justify-center gap-2 border-b border-[#dac9dc] px-3 py-5 sm:-mx-8 sm:gap-6">
            {['Contact details', 'Project details', 'Review'].map((label, index) => {
              const start = [1, 2, 7][index];
              const active = step >= start && step < [2, 7, 8][index];
              return (
                <div key={label} className="flex items-center gap-2 sm:gap-6">
                  {index > 0 && <span className="w-4 border-t border-[#c6ac99] sm:w-12" />}
                  <button
                    type="button"
                    disabled={step <= start}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => setStep(start)}
                    className={`flex flex-col items-center gap-2 text-xs sm:flex-row sm:text-sm enabled:hover:underline ${active ? 'font-semibold text-[#491644]' : 'text-[#705e52]'}`}
                  >
                    <span className={`grid h-8 w-8 place-items-center rounded-full border ${active ? 'border-[#a98552] bg-[#491644] text-white shadow-md' : 'border-[#e6dbcf] bg-[#f5eef7]'}`}>
                      {index + 1}
                    </span>
                    {label}
                  </button>
                </div>
              );
            })}
          </nav>
          {step > 1 && step < 7 && (
            <p className="mb-3 text-sm text-coffee-brown">{steps[step - 1].title} · {step - 1} of 5</p>
          )}

          {errorMsg && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Stage 1: Customer Details & OTP Verification */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#4c3453] mb-1">
                  Customer details &amp; verification
                </h2>
                <p className="text-xs sm:text-sm text-dark-walnut/70">
                  Verify your mobile number to save your estimate.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={inputs.fullName}
                    onChange={(e) => setInputs({ ...inputs, fullName: e.target.value })}
                    placeholder="e.g. Anurag Verma"
                    className="w-full px-4 py-3 editorial-input rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={inputs.email}
                    onChange={(e) => setInputs({ ...inputs, email: e.target.value })}
                    placeholder="e.g. name@example.com"
                    className="w-full px-4 py-3 editorial-input rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                  Mobile Number (WhatsApp enabled) *
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="tel"
                    required
                    value={inputs.phone}
                    onChange={(e) => {
                      setInputs({ ...inputs, phone: e.target.value });
                      setOtpVerified(false);
                    }}
                    placeholder="e.g. 9811002233"
                    className="w-full px-4 py-3 editorial-input rounded-xl text-sm"
                  />
                  {!otpVerified && (
                    <button
                      type="button"
                      onClick={sendOtp}
                      className="px-5 py-3 bg-coffee-brown text-soft-cream rounded-xl text-xs font-medium shrink-0 hover:bg-dark-walnut transition-colors"
                    >
                      {otpSent ? 'Resend OTP' : 'Send OTP'}
                    </button>
                  )}
                </div>
              </div>

              {otpSent && !otpVerified && (
                <div className="p-4 bg-soft-cream border border-sand-beige rounded-xl space-y-3">
                  <p className="text-xs text-dark-walnut/80 m-0">
                    Demo SMS verification notice: live carrier gateway is offline in preview mode. Enter test code{' '}
                    <strong className="font-mono text-coffee-brown">7429</strong> to verify.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="4-digit code"
                      className="w-36 px-3 py-2 editorial-input rounded-lg text-sm font-mono tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={verifyOtp}
                      className="px-4 py-2 bg-dark-walnut text-soft-cream rounded-lg text-xs font-medium hover:bg-coffee-brown transition-colors"
                    >
                      Verify OTP
                    </button>
                  </div>
                </div>
              )}

              {otpVerified && (
                <div className="p-3.5 bg-warm-ivory border border-muted-olive/40 rounded-xl flex items-center gap-2 text-xs text-muted-olive font-medium">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Phone number verified. Proceed to property and location details.</span>
                </div>
              )}
              <div className="space-y-2 rounded-xl border border-sand-beige bg-white p-3 text-xs text-dark-walnut/70">
                <label className="flex items-start gap-2"><input type="checkbox" checked={whatsappConsent} onChange={(event) => setWhatsappConsent(event.target.checked)} className="mt-0.5 accent-[#603B27]"/><span>I agree to receive quote and project updates from Lhasa Interiors on WhatsApp. I can opt out at any time.</span></label>
                {inputs.email && <label className="flex items-start gap-2"><input type="checkbox" checked={emailConsent} onChange={(event) => setEmailConsent(event.target.checked)} className="mt-0.5 accent-[#603B27]"/><span>I agree to receive quote and project updates by email. I can opt out at any time.</span></label>}
              </div>
            </div>
          )}

          {/* Stage 2: Property Type & Location */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#4c3453] mb-1">
                  Property type &amp; location
                </h2>
                <p className="text-xs sm:text-sm text-dark-walnut/70">
                  Location calibrates on-site logistics across Delhi NCR or remote consultation schedules.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                    City / Region
                  </label>
                  <select
                    value={inputs.city}
                    onChange={(e) => setInputs({ ...inputs, city: e.target.value })}
                    className="w-full px-4 py-3 editorial-input rounded-xl text-sm"
                  >
                    <option>Noida</option>
                    <option>Greater Noida</option>
                    <option>Delhi</option>
                    <option>Gurugram</option>
                    <option>Ghaziabad</option>
                    <option>Faridabad</option>
                    <option>Online / Other City</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                    PIN / ZIP Code
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={inputs.pincode}
                    onChange={(e) => setInputs({ ...inputs, pincode: e.target.value })}
                    placeholder="e.g. 201301"
                    className="w-full px-4 py-3 editorial-input rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                  Property Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'flat', label: 'Apartment / Flat' },
                    { id: 'villa', label: 'Independent Villa' },
                    { id: 'penthouse', label: 'Penthouse / Duplex' },
                    { id: 'independent_house', label: 'Builder Floor' },
                    { id: 'office', label: 'Office Workspace' },
                    { id: 'commercial', label: 'Commercial / Hospitality' },
                  ].map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setInputs({ ...inputs, propertyType: pt.id as QuoteInputs['propertyType'] })}
                      className={`p-3.5 text-xs text-left rounded-xl border transition-colors ${
                        inputs.propertyType === pt.id
                          ? 'bg-warm-ivory border-coffee-brown text-dark-walnut font-semibold'
                          : 'bg-soft-cream border-sand-beige text-dark-walnut/80 hover:border-natural-wood'
                      }`}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                  Current Property Condition
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'new', label: 'New Bare-Shell / Handover' },
                    { id: 'renovation', label: 'Occupied Home Renovation' },
                    { id: 'resale', label: 'Resale Property Refresh' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setInputs({ ...inputs, projectType: mode.id as QuoteInputs['projectType'] })}
                      className={`p-3 text-xs text-center rounded-xl border transition-colors ${
                        inputs.projectType === mode.id
                          ? 'bg-warm-ivory border-coffee-brown font-semibold text-dark-walnut'
                          : 'bg-soft-cream border-sand-beige text-dark-walnut/80 hover:border-natural-wood'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Stage 3: Area & Room Selection */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#4c3453] mb-1">
                  Area &amp; room selection
                </h2>
                <p className="text-xs sm:text-sm text-dark-walnut/70">
                  Choose configuration, carpet area, and which rooms should be scoped in your estimate.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                    Configuration
                  </label>
                  <select
                    value={inputs.bhk}
                    onChange={(e) => setInputs({ ...inputs, bhk: e.target.value as QuoteInputs['bhk'] })}
                    className="w-full px-4 py-3 editorial-input rounded-xl text-sm"
                  >
                    <option value="1BHK">1 BHK</option>
                    <option value="2BHK">2 BHK</option>
                    <option value="3BHK">3 BHK</option>
                    <option value="4BHK">4 BHK</option>
                    <option value="5BHK+">5 BHK+</option>
                    <option value="Villa / Commercial">Villa / Commercial Unit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                    Approx. Carpet Area (sq. ft.)
                  </label>
                  <input
                    type="number"
                    min={250}
                    max={25000}
                    step={50}
                    value={inputs.areaSqft}
                    onChange={(e) => setInputs({ ...inputs, areaSqft: Number(e.target.value) })}
                    className="w-full px-4 py-3 editorial-input rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-dark-walnut/80">
                    Rooms Included in Estimate
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRoomToggle('Full Home')}
                    className="text-xs font-medium text-coffee-brown underline"
                  >
                    {inputs.selectedRooms.includes('Full Home') ? 'Clear Rooms' : 'Select Full Home'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {ROOM_OPTIONS.map((room) => {
                    const checked = inputs.selectedRooms.includes(room);
                    return (
                      <button
                        key={room}
                        type="button"
                        onClick={() => handleRoomToggle(room)}
                        className={`p-3.5 rounded-xl border text-left flex items-center justify-between text-xs transition-colors ${
                          checked
                            ? 'bg-warm-ivory border-coffee-brown font-medium text-dark-walnut'
                            : 'bg-soft-cream border-sand-beige text-dark-walnut/75 hover:border-natural-wood'
                        }`}
                      >
                        <span>{room}</span>
                        <span
                          className={`w-4 h-4 rounded-xs border flex items-center justify-center ${
                            checked ? 'bg-coffee-brown border-coffee-brown text-soft-cream' : 'border-sand-beige bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Stage 4: Services Required & Floor Plan */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#4c3453] mb-1">
                  Services required &amp; floor plan
                </h2>
                <p className="text-xs sm:text-sm text-dark-walnut/70">
                  Select architectural scopes and optionally attach a floor plan layout (JPG, PNG, or PDF up to 10MB).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SERVICE_OPTIONS.map((svc) => {
                  const checked = inputs.selectedServices.includes(svc.name);
                  return (
                    <button
                      key={svc.name}
                      type="button"
                      onClick={() => handleServiceToggle(svc.name)}
                      className={`p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                        checked
                          ? 'bg-warm-ivory border-coffee-brown text-dark-walnut'
                          : 'bg-soft-cream border-sand-beige text-dark-walnut/80 hover:border-natural-wood'
                      }`}
                    >
                      <div>
                        <span className="block text-xs sm:text-[13px] font-medium text-dark-walnut">
                          {svc.name}
                        </span>
                        <span className="block text-[11px] text-dark-walnut/65 mt-0.5">
                          {svc.desc}
                        </span>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 ${
                          checked ? 'bg-coffee-brown border-coffee-brown text-soft-cream' : 'border-sand-beige bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-sand-beige">
                <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                  Floor Plan Attachment (Optional)
                </label>

                {inputs.floorPlanName ? (
                  <div className="p-4 bg-soft-cream border border-coffee-brown/50 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="w-6 h-6 text-coffee-brown" />
                      <div>
                        <p className="text-xs sm:text-sm font-medium text-dark-walnut m-0">
                          {inputs.floorPlanName}
                        </p>
                        <span className="text-[11px] text-muted-olive">Attached to quote reference</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInputs({ ...inputs, floorPlanName: '', hasFloorPlan: false })}
                      className="p-1 text-dark-walnut/60 hover:text-red-700"
                      aria-label="Remove uploaded file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="border border-dashed border-natural-wood bg-soft-cream rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 text-xs text-dark-walnut/75">
                      <Upload className="w-5 h-5 text-coffee-brown shrink-0" />
                      <span>Upload JPG, PNG, or PDF floor plan (max 10 MB) or request site measurement.</span>
                    </div>
                    <label className="px-4 py-2 rounded-full border border-coffee-brown text-xs font-medium text-coffee-brown hover:bg-warm-ivory cursor-pointer shrink-0 transition-colors">
                      Browse File
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Stage 5: Materials & Finish Preferences */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#4c3453] mb-1">
                  Materials &amp; finish preferences
                </h2>
                <p className="text-xs sm:text-sm text-dark-walnut/70">
                  Select finish specifications and core material aesthetic. Multipliers reflect active studio pricing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    id: 'classic',
                    title: 'Classic Essential',
                    factor: `${pricingConfig.tierMultipliers.classic}x Rate`,
                    desc: 'Matte laminates, IS:710 plywood, soft-close channels, branded emulsion paint.',
                  },
                  {
                    id: 'premium',
                    title: 'Premium Warmth',
                    factor: `${pricingConfig.tierMultipliers.premium}x Rate`,
                    desc: 'Walnut laminates & acrylics, Blum/Hettich hardware, quartz stone & limewash.',
                  },
                  {
                    id: 'luxury',
                    title: 'Luxury Architectural',
                    factor: `${pricingConfig.tierMultipliers.luxury}x Rate`,
                    desc: 'Fluted natural oak/walnut veneer, Italian PU paint, honed marble & cove lights.',
                  },
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setInputs({ ...inputs, finishTier: tier.id as QuoteInputs['finishTier'] })}
                    className={`p-5 rounded-xl border text-left transition-colors ${
                      inputs.finishTier === tier.id
                        ? 'bg-warm-ivory border-coffee-brown'
                        : 'bg-soft-cream border-sand-beige hover:border-natural-wood'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-serif text-lg text-dark-walnut font-medium">{tier.title}</h3>
                      <span className="font-mono text-xs text-coffee-brown font-semibold">{tier.factor}</span>
                    </div>
                    <p className="text-xs text-dark-walnut/75 leading-relaxed m-0">{tier.desc}</p>
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                  Design Style Palette
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    'Nature-Inspired Warm Walnut',
                    'Quiet Neutrals & Linen',
                    'Modern Indian Timber',
                    'Travertine & Muted Brass',
                  ].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setInputs({ ...inputs, stylePreference: st })}
                      className={`p-3 text-xs text-center rounded-xl border transition-colors ${
                        inputs.stylePreference === st
                          ? 'bg-coffee-brown text-soft-cream border-coffee-brown font-medium'
                          : 'bg-soft-cream text-dark-walnut/80 border-sand-beige hover:border-natural-wood'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                  Material / Finishes Notes (Optional)
                </label>
                <input
                  type="text"
                  value={inputs.materialNotes}
                  onChange={(e) => setInputs({ ...inputs, materialNotes: e.target.value })}
                  placeholder="e.g. Fluted walnut wall panels, quartz kitchen counter, sheer linen curtains"
                  className="w-full px-4 py-3 editorial-input rounded-xl text-sm"
                />
              </div>
            </div>
          )}

          {/* Stage 6: Budget & Project Timeline */}
          {step === 6 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#4c3453] mb-1">
                  Budget &amp; project timeline
                </h2>
                <p className="text-xs sm:text-sm text-dark-walnut/70">
                  Share your planned budget bracket and target project schedule.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                  Target Investment Range
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {['₹8L - ₹15L', '₹15L - ₹25L', '₹25L - ₹45L', '₹45L+ Bespoke'].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setInputs({ ...inputs, budgetRange: b })}
                      className={`p-3.5 text-xs text-center rounded-xl border transition-colors ${
                        inputs.budgetRange === b
                          ? 'bg-warm-ivory border-coffee-brown font-semibold text-dark-walnut'
                          : 'bg-soft-cream border-sand-beige text-dark-walnut/80 hover:border-natural-wood'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-dark-walnut/80 mb-2">
                  Preferred Start / Possession Timeline
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    'Immediate (Within 30 Days)',
                    'Within 1–2 Months',
                    '3–6 Months / Exploring',
                  ].map((tl) => (
                    <button
                      key={tl}
                      type="button"
                      onClick={() => setInputs({ ...inputs, timeline: tl })}
                      className={`p-3.5 text-xs text-center rounded-xl border transition-colors ${
                        inputs.timeline === tl
                          ? 'bg-warm-ivory border-coffee-brown font-semibold text-dark-walnut'
                          : 'bg-soft-cream border-sand-beige text-dark-walnut/80 hover:border-natural-wood'
                      }`}
                    >
                      {tl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Stage 7: Final Review & Submission */}
          {step === 7 && (
            <form onSubmit={handleCalculateAndSubmit} className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#4c3453] mb-1">
                  Final review &amp; quotation generation
                </h2>
                <p className="text-xs sm:text-sm text-dark-walnut/70">
                  Confirm all project requirements before generating your itemized Lhasa Interiors indicative quotation.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 bg-soft-cream border border-sand-beige rounded-xl text-xs">
                <div>
                  <span className="text-dark-walnut/55 uppercase block">Customer</span>
                  <strong className="text-dark-walnut">{inputs.fullName}</strong> · {inputs.phone}
                </div>
                <div>
                  <span className="text-dark-walnut/55 uppercase block">Location &amp; Property</span>
                  <strong className="text-dark-walnut">{inputs.city} ({inputs.pincode})</strong> · {inputs.bhk} · {inputs.areaSqft} sq.ft
                </div>
                <div>
                  <span className="text-dark-walnut/55 uppercase block">Selected Rooms</span>
                  <strong className="text-dark-walnut">{inputs.selectedRooms.join(', ') || 'Full Home'}</strong>
                </div>
                <div>
                  <span className="text-dark-walnut/55 uppercase block">Services</span>
                  <strong className="text-dark-walnut">{inputs.selectedServices.join(', ')}</strong>
                </div>
                <div>
                  <span className="text-dark-walnut/55 uppercase block">Finish &amp; Style</span>
                  <strong className="text-dark-walnut capitalize">{inputs.finishTier}</strong> · {inputs.stylePreference}
                </div>
                <div>
                  <span className="text-dark-walnut/55 uppercase block">Budget &amp; Timeline</span>
                  <strong className="text-dark-walnut">{inputs.budgetRange}</strong> · {inputs.timeline}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <p className="text-xs text-dark-walnut/70 m-0">
                  Base Rate Active: ₹{pricingConfig.baseRatePerSqft}/sq.ft · {pricingConfig.gstPercent}% GST applied on output.
                </p>

                <Button
                  type="submit"
                  variant="bronze"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  {isSubmitting ? 'Calculating Quotation...' : 'Generate Indicative Quote ↗'}
                </Button>
              </div>
            </form>
          )}

          {/* Footer Stepper Controls */}
          <div className="mt-10 pt-6 border-t border-sand-beige flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((prev) => Math.max(1, prev - 1))}
              disabled={step === 1}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-dark-walnut/75 hover:text-coffee-brown disabled:opacity-35"
            >
              <ChevronLeft className="w-4 h-4" /> Previous Stage
            </button>

            {step < 7 && (
              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex items-center gap-2 bg-coffee-brown text-soft-cream px-6 py-2.5 rounded-full text-xs font-medium hover:bg-dark-walnut transition-colors"
              >
                <span>Next<span className="hidden sm:inline">: {steps[step].title}</span></span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
      <div className="no-print"><PaymentPlanner key={quoteResult?.quoteId || "preview"} total={quoteResult?.grandTotal} /></div>
    </div>
  );
}
