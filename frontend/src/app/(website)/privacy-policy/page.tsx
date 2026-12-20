import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <main className="pt-4 pb-16 sm:pt-8 sm:pb-24 bg-warm-ivory min-h-screen">
      <div className="max-w-4xl mx-auto px-6">
        <h1 className="font-serif text-2xl sm:text-3xl text-deep-espresso mb-4">Privacy Policy</h1>
        <p className="text-xs font-mono text-muted-bronze mb-8">Effective Date: November 2026 · Lhasa Interiors</p>

        <div className="bg-white border border-sand rounded-sm p-8 sm:p-12 space-y-6 text-sm text-deep-espresso/80 leading-relaxed [&_p]:text-justify">
          <section className="space-y-2">
            <h2 className="font-serif text-xl text-deep-espresso">1. Information We Collect</h2>
            <p>
              When you use the Lhasa Interiors website, our 7-step smart quote wizard, or consultation booking portal,
              we collect personal details including your name, contact phone number, email address, property city, PIN code,
              carpet area measurements, and uploaded architectural floor plans.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl text-deep-espresso">2. How We Use Your Information</h2>
            <p>
              Your data is utilized strictly to formulate accurate architectural interior quotations, schedule designer consultations,
              dispatch quotation summaries via WhatsApp or email, and coordinate site visits. We do not sell, rent, or trade your personal data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl text-deep-espresso">3. Floor Plan Security</h2>
            <p>
              Vastu reports and uploaded plans are stored in the Lhasa Interiors MySQL database for studio review. AI visual interpretation is
              optional. If you opt in, the selected floor plan is also sent to OpenAI&apos;s API to produce a separate draft interpretation; it is
              not sent for AI analysis unless you select that option. Do not upload a plan unless you are comfortable with this handling.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl text-deep-espresso">4. Communication Preferences</h2>
            <p>
              You may opt out of automated WhatsApp or email updates at any time by replying &quot;STOP&quot; or emailing care@lhasainteriors.com.
            </p>
          </section>
        </div>
        <div className="mt-6 flex justify-end">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-deep-espresso/70 hover:text-muted-bronze transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
