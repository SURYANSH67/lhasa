'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { ScrollRevealMotion, TextRevealMotion, TiltMotion, ClipReveal } from '@/components/ui/AdvancedScrollAnimations';

const palettes = [
  {
    num: '01 / Palette',
    title: 'Modern Indian',
    subtitle: 'Warm timber · stone · collected artifacts',
    bg: 'from-[#D4C3B3] to-[#BFA997]',
    accent: '#8C6D58',
    dark: false,
    image: '/hero-plum-luxury-4k.webp',
  },
  {
    num: '02 / Palette',
    title: 'Quiet neutrals',
    subtitle: 'Linen · limewash plaster · soft ambient light',
    bg: 'from-[#EAE5DE] to-[#D6CEBF]',
    accent: '#6E7766',
    dark: false,
    image: '/luxury-bedroom-plum.webp',
  },
  {
    num: '03 / Palette',
    title: 'Walnut & muted brass',
    subtitle: 'Deep architectural grain · warm metal · tactile contrast',
    bg: 'from-[#3B302A] to-[#251E1A]',
    accent: '#B08B70',
    dark: true,
    image: '/luxury-kitchen-plum.webp',
  },
];

export function InspirationPalettes() {
  return (
    <section className="py-20 lg:py-24 bg-transparent border-b border-white/50 relative overflow-hidden" id="inspiration">
      <div className="absolute top-16 left-1/4 w-[400px] h-[340px] rounded-full bg-[#D9BDAA]/25 blur-3xl pointer-events-none" aria-hidden="true" />

      {/* Floating decorative elements */}
      <div className="absolute top-20 right-20 w-32 h-32 rounded-full bg-[#D9BDAA]/30 blur-2xl pointer-events-none animate-float-gentle" aria-hidden="true" />
      <div className="absolute bottom-20 left-20 w-24 h-24 rounded-full bg-[#925232]/10 blur-2xl pointer-events-none animate-float-gentle" style={{ animationDelay: '2s' }} aria-hidden="true" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 relative z-10">
        <ScrollRevealMotion direction="up" distance={40} delay={0} duration={0.8}>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14">
            <div>
              <TextRevealMotion splitBy="char" stagger={0.02} delay={0.1} className="text-[11px] font-sans uppercase tracking-[0.14em] text-[#925232] font-medium mb-2">
                Design palettes
              </TextRevealMotion>

              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-normal text-[#231C18] leading-[1.2]">
                <TextRevealMotion splitBy="word" stagger={0.08} delay={0.15} as="span" className="block">
                  Find a feeling
                </TextRevealMotion>
                <br />
                <TextRevealMotion splitBy="word" stagger={0.08} delay={0.3} as="span" className="block">
                  <em className="italic font-normal text-[#925232]">to begin with.</em>
                </TextRevealMotion>
              </h2>
            </div>
            <ScrollRevealMotion direction="right" distance={30} delay={0.3} duration={0.7}>
              <p className="text-[14px] sm:text-[15px] text-[#554942] max-w-sm mt-4 md:mt-0 leading-relaxed font-normal">
                Browse our core material moods. Save the aesthetic that feels like home and bring it to your design consultation.
              </p>
            </ScrollRevealMotion>
          </div>
        </ScrollRevealMotion>

        <ScrollRevealMotion
          direction="up"
          distance={40}
          delay={0.2}
          duration={0.8}
          staggerChildren={0.1}
          staggerDirection={1}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {palettes.map((item, idx) => (
              <TiltMotion key={idx} maxTilt={5} scale={1.01} className="group">
                <Link
                  href="/get-a-quote"
                  className={`relative overflow-hidden p-8 rounded-2xl border border-white/60 shadow-[0_14px_34px_-10px_rgba(35,28,24,0.12),inset_0_1px_0_rgba(255,255,255,0.55)] backdrop-blur-md transition-all duration-500 hover:shadow-2xl hover:-translate-y-1 flex flex-col justify-between min-h-[260px] bg-gradient-to-br ${
                    item.bg
                  } ${item.dark ? 'text-white border-white/25' : 'text-[#231C18]'} hover-lift`}
                >
                  {/* Background image with clip reveal */}
                  <ClipReveal direction="bottom" delay={idx * 0.08} duration={0.9} className="absolute inset-0 z-0 opacity-35">
                    <div className="relative w-full h-full">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                      />
                    </div>
                  </ClipReveal>

                  <div
                    className={`absolute inset-0 backdrop-blur-[2px] pointer-events-none ${
                      item.dark ? 'bg-[#1F1A17]/40' : 'bg-[#F5EFEB]/55'
                    }`}
                  />
                  <div className="flex items-center justify-between relative z-10">
                    <span className="text-[11px] font-sans opacity-85 font-normal px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm border border-white/25 animate-slide-up-fade" style={{ animationDelay: `${0.3 + idx * 0.1}s` }}>
                      {item.num}
                    </span>
                    <ArrowUpRight className="w-4 h-4 opacity-75 group-hover:scale-110 transition-transform duration-300" />
                  </div>

                  <div className="mt-8 relative z-10">
                    <h3 className="font-serif text-2xl font-normal mb-1">{item.title}</h3>
                    <p
                      className={`text-xs font-normal leading-normal ${
                        item.dark ? 'text-white/85' : 'text-[#231C18]/85'
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                </Link>
              </TiltMotion>
            ))}
          </div>
        </ScrollRevealMotion>
      </div>
    </section>
  );
}
