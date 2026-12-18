'use client';

import React from 'react';
import { MessageCircle } from 'lucide-react';

export function WhatsAppFloat() {
  return (
    <a
      href="https://wa.me/918448333561"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Lhasa Interiors on WhatsApp"
      className="group fixed bottom-5 right-5 z-50 flex h-12 w-12 items-center justify-center gap-2 overflow-hidden rounded-full border border-white/40 bg-[#25D366] px-0 text-white shadow-[0_6px_18px_-8px_rgba(18,92,43,.55)] transition-[width,padding,background-color] duration-200 hover:w-[142px] hover:px-4 focus-visible:w-[142px] focus-visible:px-4 sm:h-14 sm:w-14"
    >
      <span className="relative flex h-5 w-5 items-center justify-center">
        <MessageCircle className="relative w-5 h-5 fill-current" />
      </span>
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium tracking-normal opacity-0 transition-all duration-300 group-hover:max-w-20 group-hover:opacity-100 group-focus-visible:max-w-20 group-focus-visible:opacity-100">
        WhatsApp
      </span>
    </a>
  );
}
