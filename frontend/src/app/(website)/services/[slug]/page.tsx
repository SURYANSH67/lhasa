import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Check, HelpCircle } from 'lucide-react';
import { servicesData } from '@/lib/servicesData';
import { Button } from '@/components/ui/Button';

export function generateStaticParams() {
  return servicesData.map((service) => ({
    slug: service.slug,
  }));
}

export default function ServiceDetailPage({ params }: { params: { slug: string } }) {
  const service = servicesData.find((s) => s.slug === params.slug);

  if (!service) {
    notFound();
  }

  return (
    <main className="py-12 sm:py-20 bg-transparent min-h-screen">
      <div className="max-w-6xl mx-auto px-6">
        {/* Breadcrumb / Back link */}
        <Link
          href="/services"
          className="inline-flex items-center gap-2 text-xs font-medium text-deep-espresso/70 hover:text-muted-bronze transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to all services
        </Link>

        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-16">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.2em] text-muted-bronze font-medium block">
              Architectural Service
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-deep-espresso font-normal leading-[1.18] tracking-tight">
              {service.title}
            </h1>
            <p className="text-base sm:text-lg text-deep-espresso/80 leading-relaxed font-normal">
              {service.tagline}
            </p>
            <div className="pt-4 flex flex-wrap gap-4">
              <Button href="/get-a-quote" variant="bronze" size="md">
                Get an estimate for this service ↗
              </Button>
              <Button href="/consultation" variant="outline" size="md">
                Book consultation
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 relative h-72 sm:h-96 w-full rounded-sm overflow-hidden border border-sand shadow-sm bg-sand/30">
            <Image
              src={service.heroImage}
              alt={service.title}
              fill
              className="object-cover"
              priority
            />
          </div>
        </div>

        {/* Detailed Overview */}
        <div className="glass-panel rounded-2xl p-8 sm:p-12 mb-16">
          <h2 className="font-serif text-2xl sm:text-3xl text-deep-espresso font-normal mb-4">
            Overview & design approach
          </h2>
          <p className="text-base text-deep-espresso/80 leading-relaxed whitespace-pre-line font-normal mb-8">
            {service.overview}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-sand">
            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-bronze mb-4">
                What is included
              </h3>
              <ul className="space-y-3">
                {service.inclusions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-deep-espresso/85 font-normal">
                    <Check className="w-4 h-4 text-muted-bronze shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-bronze mb-4">
                Client deliverables
              </h3>
              <ul className="space-y-3">
                {service.deliverables.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-deep-espresso/85 font-normal">
                    <Check className="w-4 h-4 text-muted-olive shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Execution Process Steps */}
        <div className="mb-16">
          <h2 className="font-serif text-2xl sm:text-3xl text-deep-espresso font-normal mb-8">
            Our step-by-step delivery
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {service.process.map((step, idx) => (
              <div
                key={idx}
                className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col justify-between"
              >
                <span className="font-mono text-xs font-semibold text-muted-bronze mb-3 block">
                  Stage {idx + 1}
                </span>
                <div>
                  <h4 className="font-serif text-base text-deep-espresso font-normal mb-1">
                    {step.step}
                  </h4>
                  <p className="text-xs text-deep-espresso/70 leading-relaxed font-normal">
                    {step.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQs for Service */}
        {service.faqs.length > 0 && (
          <div className="glass-panel rounded-2xl p-8 sm:p-10 mb-16">
            <h2 className="font-serif text-xl sm:text-2xl text-deep-espresso font-normal mb-6 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-muted-bronze" />
              Frequently asked questions
            </h2>
            <div className="space-y-4">
              {service.faqs.map((faq, i) => (
                <div key={i} className="glass-panel rounded-xl p-5">
                  <h4 className="font-serif text-base text-deep-espresso font-medium mb-2">
                    {faq.q}
                  </h4>
                  <p className="text-xs sm:text-sm text-deep-espresso/75 leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Banner */}
        <div className="p-4 sm:p-6 bg-deep-espresso text-warm-ivory rounded-3xl text-center">
          <div className="glass-dark rounded-2xl p-6 sm:p-10">
          <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-white font-normal mb-3">
            Ready to initiate your {service.title}?
          </h3>
          <p className="text-sm sm:text-base text-warm-ivory/80 max-w-xl mx-auto mb-8 font-normal leading-relaxed">
            Use our smart room calculator to estimate your investment or connect with a senior designer.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button href="/get-a-quote" variant="bronze" size="md">
              Calculate instant estimate ↗
            </Button>
            <Button
              href="/consultation"
              variant="outline"
              size="md"
              className="!bg-white/10 !border-white/25 !text-warm-ivory hover:!bg-white/20 rounded-full"
            >
              Book free consultation
            </Button>
          </div>
          </div>
        </div>
      </div>
    </main>
  );
}
