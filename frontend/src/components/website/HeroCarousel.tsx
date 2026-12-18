'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { ArrowUpRight, ArrowDown, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface Slide {
  type: 'video' | 'image';
  src: string;
  poster?: string;
  title: string;
  description: string;
}

const slides: Slide[] = [
  {
    type: 'video',
    src: '/hero-video.mp4',
    poster: '/hero-plum-luxury-4k.webp',
    title: 'A home that moves with you',
    description: 'Moving view through a warm contemporary living room · Lhasa Interiors',
  },
  {
    type: 'image',
    src: '/hero-plum-luxury-4k.webp',
    title: 'Warm Contemporary Living',
    description: 'Sunlit living room with natural stone, crafted wood and curated lighting',
  },
  {
    type: 'image',
    src: '/luxury-kitchen-plum.webp',
    title: 'Walnut & Marble Kitchen',
    description: 'Warm walnut kitchen and dining sanctuary crafted for entertaining in Delhi',
  },
  {
    type: 'image',
    src: '/luxury-bedroom-plum.webp',
    title: 'Serene Sanctuary Bedroom',
    description: 'Serene contemporary bedroom with soft linen and morning natural light',
  },
];

export function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const handleNext = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const handlePrev = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  return (
    <section className="relative w-full min-h-[85vh] lg:min-h-[92vh] flex items-center justify-center overflow-hidden bg-deep-espresso text-warm-ivory">
      {/* Background Slides */}
      <div className="absolute inset-0 z-0">
        {slides.map((slide, idx) => (
          <div
            key={idx}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              idx === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {slide.type === 'video' ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster={slide.poster}
                className="w-full h-full object-cover"
              >
                <source src={slide.src} type="video/mp4" />
              </video>
            ) : (
              <div className="relative w-full h-full">
                <Image
                  src={slide.src}
                  alt={slide.title}
                  fill
                  className="object-cover"
                  priority={idx === 1}
                />
              </div>
            )}
            {/* Atmospheric gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-deep-espresso via-deep-espresso/50 to-deep-espresso/30" />
            <div className="absolute inset-0 bg-black/25" />
          </div>
        ))}
      </div>

      {/* Hero Content */}
      <div className="relative z-20 max-w-5xl mx-auto px-6 py-24 text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full border border-warm-ivory/20 bg-deep-espresso/40 backdrop-blur-sm text-xs uppercase tracking-widest text-warm-ivory/90">
          <span>Interior design studio</span>
          <span className="text-muted-bronze">·</span>
          <span>Est. 2012</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-6xl md:text-7xl font-normal tracking-tight text-white max-w-4xl leading-[1.1] mb-6">
          A home that feels <br />
          like <em className="italic font-normal text-muted-bronze">you.</em>
        </h1>

        <p className="text-base sm:text-xl text-warm-ivory/85 font-light max-w-2xl leading-relaxed mb-10">
          Considered interiors, made for real life. <br className="hidden sm:inline" />
          From the first sketch to the final detail across Delhi NCR.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <Button href="/get-a-quote" variant="bronze" size="lg" className="w-full sm:w-auto px-8">
            Get an instant quote <ArrowUpRight className="w-4 h-4 ml-2" />
          </Button>

          <Button href="/projects" variant="outline" size="lg" className="w-full sm:w-auto border-warm-ivory/40 text-warm-ivory hover:bg-white/10 hover:border-white">
            See our portfolio <ArrowDown className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

      {/* Bottom Controls and Slide Label */}
      <div className="absolute bottom-6 inset-x-0 z-20 max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-warm-ivory/75">
        <div className="hidden md:flex items-center gap-3">
          <span className="font-mono text-muted-bronze font-semibold">
            0{currentSlide + 1} / 0{slides.length}
          </span>
          <span className="text-warm-ivory/40">|</span>
          <span className="tracking-wide">{slides[currentSlide].title}</span>
        </div>

        <div className="flex items-center gap-3 ml-auto md:ml-0">
          <button
            onClick={handlePrev}
            aria-label="Previous slide"
            className="p-2 rounded-full border border-warm-ivory/30 hover:border-white hover:bg-white/10 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentSlide(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 transition-all duration-300 rounded-full ${
                  i === currentSlide ? 'w-6 bg-muted-bronze' : 'w-2 bg-warm-ivory/40'
                }`}
              />
            ))}
          </div>

          <button
            onClick={handleNext}
            aria-label="Next slide"
            className="p-2 rounded-full border border-warm-ivory/30 hover:border-white hover:bg-white/10 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? 'Pause carousel' : 'Play carousel'}
            className="p-2 ml-1 rounded-full border border-warm-ivory/30 hover:border-white hover:bg-white/10 transition-colors"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </section>
  );
}
