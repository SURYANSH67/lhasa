'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { servicesData } from '@/lib/servicesData';
import { homeStyles as styles } from './HomeSections';

const order = ['residential', 'bedroom', 'living-room', 'kitchen', 'commercial', 'turnkey'];
const services = order.flatMap((slug) => servicesData.filter((service) => service.slug === slug));

const serviceVideos: Record<string, string> = {
  residential: '/residential-interiors.mp4',
  bedroom: '/bedroom-interiors.mp4',
  'living-room': '/living-walkthrough.mp4',
  kitchen: '/service-kitchen.mp4',
  commercial: '/service-commercial.mp4',
  turnkey: '/service-turnkey.mp4',
};

export function ServicesShowcase() {
  const [selected, setSelected] = useState(0);
  const [visibleVideo, setVisibleVideo] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const service = services[selected];
  const videoSrc = serviceVideos[service.slug];
  const showVideo = motionAllowed && !!videoSrc;
  // Keep the last decoded frame mounted until the next clip has a frame of its own.
  const layers = visibleVideo && visibleVideo !== service.slug
    ? [visibleVideo, service.slug]
    : [service.slug];

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.2 },
    );
    if (stageRef.current) observer.observe(stageRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setMotionAllowed(!motion.matches);
      if (motion.matches) setVisibleVideo(null);
    };
    sync();
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (inView && isPlaying && motionAllowed) {
      video.play().catch(() => undefined);
    }
    return () => video.pause();
  }, [inView, isPlaying, motionAllowed, service.slug]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !showVideo || visibleVideo === service.slug) return;
    let fade: Animation | undefined;
    const reveal = () => {
      if (video !== videoRef.current) return;
      if (!video.animate) {
        setVisibleVideo(service.slug);
        return;
      }
      fade = video.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 300, easing: 'ease-in-out', fill: 'forwards',
      });
      fade.onfinish = () => {
        if (video === videoRef.current) setVisibleVideo(service.slug);
      };
    };
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) reveal();
    else video.addEventListener('loadeddata', reveal, { once: true });
    return () => {
      video.removeEventListener('loadeddata', reveal);
      fade?.cancel();
    };
  }, [service.slug, showVideo, visibleVideo]);

  return (
    <section id="services" className={styles.section} aria-labelledby="services-heading">
      <div className="site-width">
        <p className={styles.kicker}>Our Services</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className={styles.heading} id="services-heading">
            Spaces designed around <em>the way you live.</em>
          </h2>
          <Link href="/services" className={styles.link}>
            Compare all services <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div
          ref={stageRef}
          className="services-showcase mt-8 grid items-center gap-8 lg:mt-10 lg:grid-cols-12 lg:gap-12"
        >
          {/* Minimalist Service Selector List */}
          <div
            role="tablist"
            aria-label="Interior design services"
            className="divide-y divide-sand-beige border-y border-sand-beige lg:col-span-5"
          >
            {services.map((item, index) => {
              const active = index === selected;
              return (
                <div
                  key={item.slug}
                  className={`px-2 py-4 transition-colors sm:px-3 ${active ? 'bg-warm-ivory/60' : 'hover:bg-warm-ivory/35'}`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="service-video-panel"
                    onClick={() => setSelected(index)}
                    className="flex w-full items-center gap-4 text-left"
                  >
                    <span
                      className={`text-xs font-medium tabular-nums tracking-widest transition-colors ${
                        active ? 'text-coffee-brown' : 'text-dark-walnut/40'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`flex-1 font-serif text-2xl leading-tight tracking-tight transition-colors sm:text-[1.7rem] ${
                        active ? 'text-coffee-brown' : 'text-dark-walnut/75'
                      }`}
                    >
                      {item.title}
                    </span>
                    <ArrowRight
                      size={16}
                      aria-hidden="true"
                      className={`shrink-0 transition-transform ${
                        active ? 'translate-x-0 text-coffee-brown' : '-translate-x-1 text-dark-walnut/30'
                      }`}
                    />
                  </button>

                  {active && (
                    <div className="mt-2 space-y-2.5 pl-8 pr-4">
                      <p className="text-sm leading-relaxed text-dark-walnut/75">
                        {item.description}
                      </p>
                      <Link
                        href={`/services/${item.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-coffee-brown underline decoration-natural-wood/70 underline-offset-4 hover:decoration-coffee-brown"
                      >
                        Explore service <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Clean Minimalist Video Stage */}
          <div
            id="service-video-panel"
            role="tabpanel"
            aria-label={service.title}
            className="lg:col-span-7"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-sand-beige bg-dark-walnut shadow-sm">
              {(!showVideo || !visibleVideo) && (
                <Image
                  src={showVideo && service.slug === 'residential' ? '/residential-interiors-start.webp' : service.heroImage}
                  alt={service.title}
                  fill
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className="object-cover"
                />
              )}
              {showVideo && layers.map(slug => (
                <video
                  key={slug}
                  ref={slug === service.slug ? videoRef : null}
                  src={serviceVideos[slug]}
                  onError={event => {
                    if (event.currentTarget === videoRef.current) setVisibleVideo(null);
                  }}
                  muted
                  loop
                  playsInline
                  preload={inView ? 'auto' : 'metadata'}
                  style={{ opacity: visibleVideo === slug ? 1 : 0 }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ))}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-dark-walnut/65 via-transparent to-transparent"
              />

              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-6 sm:bottom-5">
                <Link
                  href={`/services/${service.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-soft-cream/95 px-4 py-2 text-xs font-semibold tracking-wide text-dark-walnut shadow-sm transition hover:bg-white"
                >
                  View {service.title} <ArrowUpRight size={14} aria-hidden="true" />
                </Link>

                {videoSrc && motionAllowed && (
                  <button
                    type="button"
                    onClick={() => setIsPlaying((prev) => !prev)}
                    aria-label={isPlaying ? `Pause ${service.title} video` : `Play ${service.title} video`}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-walnut/60 text-white backdrop-blur-sm transition hover:bg-dark-walnut/85"
                  >
                    {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
