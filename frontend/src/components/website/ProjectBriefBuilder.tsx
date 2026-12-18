'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Copy, Check, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ScrollRevealMotion, TextRevealMotion, TiltMotion, ClipReveal } from '@/components/ui/AdvancedScrollAnimations';

export function ProjectBriefBuilder() {
  const [formData, setFormData] = useState({
    projectType: 'Full home interiors',
    location: 'Noida / Greater Noida',
    area: '1450',
    priority: 'Complete design and execution',
    notes: '',
  });

  const [generatedBrief, setGeneratedBrief] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const brief = `*LHASA INTERIORS PROJECT BRIEF*\n` +
      `--------------------------------\n` +
      `• Project Type: ${formData.projectType}\n` +
      `• Location: ${formData.location}\n` +
      `• Approx Area: ${formData.area ? `${formData.area} sq.ft.` : 'Not specified'}\n` +
      `• Key Priority: ${formData.priority}\n` +
      (formData.notes ? `• Special Notes: ${formData.notes}\n` : '') +
      `--------------------------------\n` +
      `I would like to discuss my project with a Lhasa Interiors designer.`;

    setGeneratedBrief(brief);
  };

  const handleCopy = () => {
    if (!generatedBrief) return;
    navigator.clipboard.writeText(generatedBrief);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const whatsappUrl = generatedBrief
    ? `https://wa.me/918448333561?text=${encodeURIComponent(generatedBrief)}`
    : `https://wa.me/918448333561`;

  return (
    <section className="py-20 lg:py-24 bg-transparent border-b border-white/50 relative overflow-hidden" id="project-brief">
      <div
        className="absolute top-16 left-0 w-[440px] h-[440px] rounded-full bg-[#D9BDAA]/28 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Floating decorative elements */}
      <div className="absolute top-20 right-10 w-24 h-24 rounded-full bg-[#D9BDAA]/30 blur-2xl pointer-events-none animate-float-gentle" aria-hidden="true" />
      <div className="absolute bottom-20 left-10 w-16 h-16 rounded-full bg-[#925232]/10 blur-2xl pointer-events-none animate-float-gentle" style={{ animationDelay: '1.5s' }} aria-hidden="true" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 relative z-10">
        <ScrollRevealMotion direction="up" distance={40} delay={0} duration={0.8}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Column: Heading & Context */}
            <div className="lg:col-span-5">
              <TextRevealMotion splitBy="char" stagger={0.02} delay={0.1} className="text-[11px] font-sans uppercase tracking-[0.14em] text-[#925232] font-medium mb-2">
                A useful first step
              </TextRevealMotion>

              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-normal text-[#231C18] leading-[1.2] mb-5">
                <TextRevealMotion splitBy="word" stagger={0.08} delay={0.15} as="span" className="block">
                  Build your
                </TextRevealMotion>
                <br />
                <TextRevealMotion splitBy="word" stagger={0.08} delay={0.3} as="span" className="block">
                  <em className="italic font-normal text-[#925232]">project brief.</em>
                </TextRevealMotion>
              </h2>

              <ScrollRevealMotion direction="right" distance={30} delay={0.3} duration={0.7}>
                <p className="text-[15px] text-[#554942] leading-[1.7] mb-6 font-normal max-w-md">
                  Share a few basics about your property, square footage, and priorities. We'll compile
                  a structured brief note you can immediately send to our studio team on WhatsApp or review.
                </p>
              </ScrollRevealMotion>

              <ScrollRevealMotion direction="up" distance={30} delay={0.4} duration={0.7}>
                <TiltMotion maxTilt={3} scale={1.005} className="p-5 glass-panel rounded-2xl text-xs text-[#554942] space-y-2 hover-lift">
                  <p className="font-medium text-[#231C18]">Prefer an instant detailed cost estimate?</p>
                  <p className="leading-relaxed">
                    Use our smart quote wizard with floor plan upload and transparent room breakdown.
                  </p>
                  <Button href="/get-a-quote" variant="outline" size="sm" className="mt-2 text-xs rounded-full hover-lift">
                    Launch quote wizard &rarr;
                  </Button>
                </TiltMotion>
              </ScrollRevealMotion>
            </div>

            {/* Right Column: Brief Generator Form */}
            <ScrollRevealMotion direction="left" distance={40} delay={0.2} duration={0.8} className="lg:col-span-7 w-full">
              <TiltMotion maxTilt={3} scale={1.005} className="w-full glass-panel rounded-2xl p-7 sm:p-10">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <ScrollRevealMotion staggerChildren={0.08} staggerDirection={1}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-medium text-[#231C18] mb-2">
                          What are you planning?
                        </label>
                        <select
                          value={formData.projectType}
                          onChange={(e) => setFormData({ ...formData, projectType: e.target.value })}
                          className="w-full px-4 py-3 glass-input rounded-xl text-sm text-[#231C18] focus:outline-none transition-all duration-300"
                        >
                          <option>Full home interiors</option>
                          <option>Modular kitchen design</option>
                          <option>Bedroom & wardrobe design</option>
                          <option>Complete home renovation</option>
                          <option>Commercial office interiors</option>
                          <option>Retail boutique / hospitality</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#231C18] mb-2">
                          Where is the project?
                        </label>
                        <select
                          value={formData.location}
                          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                          className="w-full px-4 py-3 glass-input rounded-xl text-sm text-[#231C18] focus:outline-none transition-all duration-300"
                        >
                          <option>Noida / Greater Noida West</option>
                          <option>Delhi (South, Central, East, West)</option>
                          <option>Gurugram / Golf Course Rd / Sohna</option>
                          <option>Ghaziabad / Indirapuram</option>
                          <option>Faridabad</option>
                          <option>Other / Pan-India online consultation</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-medium text-[#231C18] mb-2">
                          Approx. carpet area (sq. ft.)
                        </label>
                        <input
                          type="number"
                          min="100"
                          max="50000"
                          step="50"
                          placeholder="e.g. 1,450"
                          value={formData.area}
                          onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                          className="w-full px-4 py-3 glass-input rounded-xl text-sm text-[#231C18] focus:outline-none transition-all duration-300"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#231C18] mb-2">
                          What matters most?
                        </label>
                        <select
                          value={formData.priority}
                          onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                          className="w-full px-4 py-3 glass-input rounded-xl text-sm text-[#231C18] focus:outline-none transition-all duration-300"
                        >
                          <option>Complete design and turnkey execution</option>
                          <option>Optimized spatial layout & ergonomics</option>
                          <option>Maximum intelligent storage solutions</option>
                          <option>Luxury materials & bespoke finishes</option>
                          <option>Vastu compliance & energy flow</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#231C18] mb-2">
                        A note about your space (Optional)
                      </label>
                      <textarea
                        rows={3}
                        maxLength={500}
                        placeholder="Tell us a little about your timeline, floor plan status, or special vision..."
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className="w-full px-4 py-3 glass-input rounded-xl text-sm text-[#231C18] focus:outline-none transition-all duration-300"
                      ></textarea>
                    </div>

                    <Button type="submit" variant="dark" size="md" className="rounded-full text-xs font-medium hover-lift">
                      Generate my brief <ArrowUpRight className="w-3.5 h-3.5 ml-1.5" />
                    </Button>
                  </ScrollRevealMotion>
                </form>

                {/* Generated Brief Result */}
                {generatedBrief && (
                  <ScrollRevealMotion direction="up" distance={30} delay={0.5} duration={0.7} className="mt-8">
                    <div className="p-6 glass-panel rounded-xl animate-in fade-in duration-300 hover-lift transition-all duration-500">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium text-[#925232]">
                          Structured brief ready
                        </span>
                        <button
                          onClick={handleCopy}
                          className="glass-pill inline-flex items-center gap-1.5 text-xs text-[#231C18] hover:text-[#925232] px-3 py-1 rounded-full font-normal hover-lift transition-all duration-300"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Copy brief
                            </>
                          )}
                        </button>
                      </div>

                      <pre className="text-xs font-sans whitespace-pre-wrap text-[#231C18]/90 leading-relaxed bg-white/60 backdrop-blur-sm p-4 rounded-lg border border-white/60 mb-4 animate-slide-up-fade">
                        {generatedBrief}
                      </pre>

                      <div className="flex flex-col sm:flex-row items-center gap-3">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#25D366] text-white rounded-full text-xs font-medium hover:bg-[#20b859] transition-colors shadow-sm hover-lift"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Continue in WhatsApp &rarr;
                        </a>
                        <Button href="/consultation" variant="outline" size="sm" className="rounded-full text-xs font-medium hover-lift">
                          Book studio appointment &rarr;
                        </Button>
                      </div>
                    </div>
                  </ScrollRevealMotion>
                )}
              </TiltMotion>
            </ScrollRevealMotion>
          </div>
        </ScrollRevealMotion>
      </div>
    </section>
  );
}