'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { servicesData } from '@/lib/servicesData';
import { homeStyles as styles } from './HomeSections';

const order = ['residential', 'bedroom', 'living-room', 'kitchen', 'commercial', 'turnkey'];
const services = order.flatMap((slug) => servicesData.filter((service) => service.slug === slug));

export function ServicesShowcase() {
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const service = services[selected];
  const move = (direction: number) => setSelected((index) => (index + direction + services.length) % services.length);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold: 0.2});
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  const [motionAllowed, setMotionAllowed] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      if (timer) clearInterval(timer);
      const allowed = !motion.matches && !document.hidden;
      setMotionAllowed(allowed);
      if (allowed && visible && !paused && services.length > 1) {
        timer = setInterval(() => setSelected((index) => (index + 1) % services.length), service.slug === 'bedroom' ? 11000 : 3500);
      }
    };
    sync();
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      if (timer) clearInterval(timer);
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [paused, visible, service.slug]);

  return (
    <section id="services" className={styles.section} aria-labelledby="services-heading">
      <div className="site-width">
        <p className={styles.kicker}>Our Services</p>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className={styles.heading} id="services-heading">Spaces designed around <em>the way you live.</em></h2>
          <Link href="/services" className={styles.link}>Compare all services <ArrowUpRight size={16} /></Link>
        </div>
        <p className="mb-5 max-w-2xl text-dark-walnut/75">
          From individual rooms to complete homes and commercial spaces, we create interiors that balance aesthetics, comfort and functionality.
        </p>
        <div
          className="service-carousel"
          role="region"
          aria-roledescription="carousel"
          aria-label="Interior design services"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={event => setPaused(event.currentTarget.contains(document.activeElement))}
          onFocus={() => setPaused(true)}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) setPaused(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              move(event.key === 'ArrowLeft' ? -1 : 1);
            }
          }}
        >
          <div ref={stage} className="service-carousel__stage">
            {services.map((item, index) => {
              const offset = (index - selected + services.length) % services.length;
              const position = offset === 0 ? 'center' : offset === 1 ? 'next' : offset === services.length - 1 ? 'previous' : 'hidden';
              return (
                <div key={item.slug} className="service-carousel__card" data-position={position} aria-hidden={position === 'hidden'}>
                  <Image src={item.heroImage} alt="" fill sizes="(max-width: 640px) 90vw, 65vw" className="service-carousel__image" />
                  {item.slug === 'bedroom' && position === 'center' && visible && motionAllowed && (
                    <video
                      className="service-carousel__image absolute inset-0 h-full w-full"
                      src="/bedroom-interiors.mp4"
                      autoPlay muted playsInline loop aria-hidden="true"
                    />
                  )}
                  <div className="service-carousel__shade" />
                  {position === 'center' ? (
                    <Link href={'/services/' + item.slug} className="service-carousel__target">
                      <span className="service-carousel__title">{item.title}</span>
                      <span className="service-carousel__arrow" aria-hidden="true"><ArrowRight size={23} /></span>
                    </Link>
                  ) : position !== 'hidden' ? (
                    <button type="button" className="service-carousel__target" onClick={() => setSelected(index)} aria-label={'Show ' + item.title}>
                      <span className="service-carousel__title">{item.title}</span>
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className="service-carousel__details">
            <div>
              <h3>{service.title}</h3>
                  {service.heroImage.startsWith('/projects/commercial/') && <small>3D visualisation</small>}
              <p>{service.description}</p>
              <details key={service.slug} className="mt-3 text-sm">
                <summary className="cursor-pointer font-medium text-coffee-brown">What’s included</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {service.inclusions.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </details>
            </div>
            <Link href={'/services/' + service.slug} aria-label={`View Service — ${service.title}`} className="site-action shrink-0 bg-coffee-brown text-white hover:bg-dark-walnut">View Service <ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
