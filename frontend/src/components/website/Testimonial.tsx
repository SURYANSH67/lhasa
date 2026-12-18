'use client';

import React from 'react';
import { Quote } from 'lucide-react';

interface VerifiedHighlight {
  quote: string;
  author: string;
  context: string;
  sourceLabel: string;
  initials: string;
}

const testimonial: VerifiedHighlight = {
  quote:
    'Lhasa Interiors delivered outstanding results for my Noida home renovation. Their design team is incredibly talented. If you need expert interior design in Gurgaon, Noida, or anywhere in Delhi NCR, look no further than Lhasa Interiors!',
  author: 'Vishal Singh',
  context: 'Home Renovation · Noida, Delhi NCR',
  sourceLabel: 'Client review published by Lhasa Interiors',
  initials: 'VS',
};

export function Testimonial() {
  return (
    <section
      className="bg-warm-ivory/65 py-20 lg:py-28 border-b border-sand-beige"
      aria-labelledby="testimonial-heading"
    >
      <div className="max-w-5xl mx-auto px-6 lg:px-12">
        <div className="text-center mb-12">
          <p className="text-[11px] font-sans uppercase tracking-[0.22em] text-coffee-brown font-medium mb-2.5">
            Client Voices &amp; Reputation
          </p>
          <h2
            id="testimonial-heading"
            className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] text-dark-walnut font-normal leading-[1.15]"
          >
            Trusted across <em className="italic font-normal text-coffee-brown">Delhi NCR.</em>
          </h2>
        </div>

        <div className="bg-soft-cream border border-sand-beige rounded-2xl p-8 sm:p-12 lg:p-14 shadow-[0_18px_45px_-28px_rgba(56,37,27,0.22)]">
          <div className="flex items-center justify-between gap-4 mb-6">
            <Quote className="w-7 h-7 text-natural-wood/70" />
            <span className="text-xs text-dark-walnut/60">A note from a client</span>
          </div>

          <blockquote className="font-serif text-xl sm:text-2xl lg:text-[1.7rem] text-dark-walnut leading-[1.55] font-normal mb-10">
            &ldquo;{testimonial.quote}&rdquo;
          </blockquote>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 border-t border-sand-beige">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-warm-ivory border border-sand-beige text-coffee-brown flex items-center justify-center font-serif text-sm font-medium shrink-0">
                  {testimonial.initials}
              </div>
              <div>
                <strong className="block text-sm sm:text-base font-medium text-dark-walnut">
                  {testimonial.author}
                </strong>
                <span className="block text-xs text-dark-walnut/70">{testimonial.context}</span>
                <span className="mt-1 block text-[11px] text-dark-walnut/60">{testimonial.sourceLabel}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
