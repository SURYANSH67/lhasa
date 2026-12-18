'use client';

import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ScrollRevealMotion, TextRevealMotion, TiltMotion } from '@/components/ui/AdvancedScrollAnimations';

export function DesignToolsTabs() {
  const [activeTab, setActiveTab] = useState<'brief' | 'quote' | 'styles'>('brief');

  return (
    <section className="py-20 lg:py-24 bg-transparent border-b border-white/50 relative overflow-hidden">
      <div
        className="absolute top-12 right-12 w-[420px] h-[420px] rounded-full bg-[#D9BDAA]/25 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Floating decorative elements */}
      <div className="absolute top-20 left-10 w-24 h-24 rounded-full bg-[#D9BDAA]/30 blur-2xl pointer-events-none animate-float-gentle" aria-hidden="true" />
      <div className="absolute bottom-20 right-10 w-16 h-16 rounded-full bg-[#925232]/10 blur-2xl pointer-events-none animate-float-gentle" style={{ animationDelay: '1.5s' }} aria-hidden="true" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 relative z-10">
        <ScrollRevealMotion direction="up" distance={40} delay={0} duration={0.8}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Interactive Tab List */}
            <div className="lg:col-span-6 space-y-6">
              <TextRevealMotion splitBy="char" stagger={0.02} delay={0.1} className="text-[11px] font-sans uppercase tracking-[0.14em] text-[#925232] font-medium mb-2">
                A smarter start
              </TextRevealMotion>

              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-normal text-[#231C18] leading-[1.2]">
                <TextRevealMotion splitBy="word" stagger={0.08} delay={0.15} as="span" className="block">
                  Good ideas begin
                </TextRevealMotion>
                <br />
                <TextRevealMotion splitBy="word" stagger={0.08} delay={0.3} as="span" className="block">
                  with a <em className="italic font-normal text-[#925232]">plan.</em>
                </TextRevealMotion>
              </h2>

              <ScrollRevealMotion direction="right" distance={30} delay={0.3} duration={0.7}>
                <p className="text-[15px] sm:text-[16px] text-[#554942] leading-[1.7] font-normal max-w-xl">
                  Bring your carpet area measurements, a few saved inspiration images, and your lifestyle priorities.
                  Our interactive tools help you clarify your requirements before work begins.
                </p>
              </ScrollRevealMotion>

              <ScrollRevealMotion direction="up" distance={30} delay={0.4} duration={0.7} staggerChildren={0.08}>
                <div className="space-y-3 pt-2">
                  <button
                    onClick={() => setActiveTab('brief')}
                    className={`w-full p-4 rounded-2xl text-left flex items-center justify-between transition-all duration-300 ${
                      activeTab === 'brief'
                        ? 'glass-panel border-[#925232]/50 bg-white/75'
                        : 'glass-panel opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-sans text-[#925232] font-normal">01</span>
                      <div>
                        <h4 className="font-serif text-base text-[#231C18] font-normal">
                          Project brief creator
                        </h4>
                        <p className="text-xs text-[#6B5E55] font-normal">
                          Build a shareable specification note for WhatsApp
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#925232]" />
                  </button>

                  <button
                    onClick={() => setActiveTab('quote')}
                    className={`w-full p-4 rounded-2xl text-left flex items-center justify-between transition-all duration-300 ${
                      activeTab === 'quote'
                        ? 'glass-panel border-[#925232]/50 bg-white/75'
                        : 'glass-panel opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-sans text-[#925232] font-normal">02</span>
                      <div>
                        <h4 className="font-serif text-base text-[#231C18] font-normal">
                          Smart quotation suite
                        </h4>
                        <p className="text-xs text-[#6B5E55] font-normal">
                          Upload your floor plan & calculate transparent room pricing
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#925232]" />
                  </button>

                  <button
                    onClick={() => setActiveTab('styles')}
                    className={`w-full p-4 rounded-2xl text-left flex items-center justify-between transition-all duration-300 ${
                      activeTab === 'styles'
                        ? 'glass-panel border-[#925232]/50 bg-white/75'
                        : 'glass-panel opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-sans text-[#925232] font-normal">03</span>
                      <div>
                        <h4 className="font-serif text-base text-[#231C18] font-normal">
                          Style & material palettes
                        </h4>
                        <p className="text-xs text-[#6B5E55] font-normal">
                          Explore textures, woods, limewash, and brass accents
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#925232]" />
                  </button>
                </div>
              </ScrollRevealMotion>

              <ScrollRevealMotion direction="up" distance={30} delay={0.6} duration={0.7}>
                <div className="pt-2">
                  {activeTab === 'brief' && (
                    <Button href="#project-brief" variant="dark" size="md" className="rounded-full text-xs font-medium hover-lift">
                      Jump to project brief ↗
                    </Button>
                  )}
                  {activeTab === 'quote' && (
                    <Button href="/get-a-quote" variant="bronze" size="md" className="rounded-full text-xs font-medium hover-lift">
                      Launch quote wizard ↗
                    </Button>
                  )}
                  {activeTab === 'styles' && (
                    <Button href="#inspiration" variant="outline" size="md" className="rounded-full text-xs font-medium hover-lift">
                      Browse design ideas ↗
                    </Button>
                  )}
                </div>
              </ScrollRevealMotion>
            </div>

            {/* Right Column: Architectural Spatial Layout Graphic */}
            <ScrollRevealMotion direction="left" distance={40} delay={0.2} duration={0.8} className="lg:col-span-6 w-full">
              <TiltMotion maxTilt={3} scale={1.005} className="w-full glass-panel rounded-2xl p-7">
                <div className="border border-dashed border-[#231C18]/20 rounded-xl p-6 bg-white/30 backdrop-blur-sm relative hover-lift transition-all duration-500">
                  <span className="text-[11px] font-sans text-[#6B5E55] block mb-4 font-normal">
                    Spatial layout and circulation study
                  </span>

                  <div className="grid grid-cols-2 gap-4 h-60">
                    <div className="glass-panel p-3.5 rounded-xl flex flex-col justify-between hover-lift transition-all duration-300 group">
                      <span className="text-[13px] font-serif text-[#231C18]">Living zone</span>
                      <div className="h-1.5 w-14 bg-[#925232]/40 rounded-full group-hover:w-full transition-all duration-500" />
                      <span className="text-[11px] font-sans text-[#6B5E55]">240 sq. ft.</span>
                    </div>

                    <div className="glass-panel p-3.5 rounded-xl flex flex-col justify-between hover-lift transition-all duration-300 group">
                      <span className="text-[13px] font-serif text-[#231C18]">Dining &amp; pantry</span>
                      <div className="h-4 w-8 border border-[#E5DDD4] bg-[#E5DDD4]/40 rounded-sm group-hover:bg-[#925232]/20 transition-all duration-500" />
                      <span className="text-[11px] font-sans text-[#6B5E55]">160 sq. ft.</span>
                    </div>

                    <div className="glass-panel p-3.5 rounded-xl flex flex-col justify-between hover-lift transition-all duration-300 group">
                      <span className="text-[13px] font-serif text-[#231C18]">Master bedroom</span>
                      <div className="h-6 w-10 border border-[#925232]/30 bg-[#E5DDD4]/20 rounded-sm group-hover:border-[#925232] transition-all duration-500" />
                      <span className="text-[11px] font-sans text-[#6B5E55]">210 sq. ft.</span>
                    </div>

                    <div className="glass-panel p-3.5 rounded-xl flex flex-col justify-between hover-lift transition-all duration-300 group">
                      <span className="text-[13px] font-serif text-[#231C18]">Kitchen (Vastu SE)</span>
                      <div className="h-1.5 w-10 bg-[#6E7766]/50 rounded-full group-hover:w-16 transition-all duration-500" />
                      <span className="text-[11px] font-sans text-[#6B5E55]">110 sq. ft.</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#231C18]/10 flex items-center justify-between text-xs text-[#554942]">
                    <span>Material mood: Warm oak · Limestone · Muted brass</span>
                    <span className="text-[#925232] font-medium">146 quality checks passed</span>
                  </div>
                </div>
              </TiltMotion>
            </ScrollRevealMotion>
          </div>
        </ScrollRevealMotion>
      </div>
    </section>
  );
}
