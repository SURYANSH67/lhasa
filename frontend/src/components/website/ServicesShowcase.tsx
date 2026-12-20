'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { servicesData } from '@/lib/servicesData';
import { homeStyles as styles } from './HomeSections';

const order = ['residential', 'bedroom', 'kitchen', 'living-room', 'bathroom', 'hospitality', 'office', 'vastu', 'commercial'];
const services = order.flatMap((slug) => servicesData.filter((service) => service.slug === slug));

export function ServicesShowcase() {
  const [selected, setSelected] = useState(0);
  const service = services[selected];
  const move = (direction: number) => setSelected((index) => (index + direction + services.length) % services.length);
  useEffect(() => {
    if (services.length < 2) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      if (timer) clearInterval(timer);
      if (!motion.matches && !document.hidden) {
        timer = setInterval(() => setSelected((index) => (index + 1) % services.length), 2000);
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
  }, []);

  return (
    <section id="services" className={styles.section} aria-labelledby="services-heading">
      <div className="site-width">
        <p className={styles.kicker}>Design &amp; execution</p>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className={styles.heading} id="services-heading">Our <em>services</em></h2>
          <Link href="/services" className={styles.link}>Compare all services <ArrowUpRight size={16} /></Link>
        </div>
        <p className="mb-7 max-w-xl text-dark-walnut/75">
          Explore what we design and deliver, from a single room to an entire home or workplace.
        </p>
        <div
          className="service-carousel"
          role="region"
          aria-roledescription="carousel"
          aria-label="Interior design services"
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              move(event.key === 'ArrowLeft' ? -1 : 1);
            }
          }}
        >
          <div className="service-carousel__stage">
            {services.map((item, index) => {
              const offset = (index - selected + services.length) % services.length;
              const position = offset === 0 ? 'center' : offset === 1 ? 'next' : offset === services.length - 1 ? 'previous' : 'hidden';
              return (
                <div key={item.slug} className="service-carousel__card" data-position={position} aria-hidden={position === 'hidden'}>
                  <Image src={item.heroImage} alt="" fill sizes="(max-width: 640px) 90vw, 65vw" className="service-carousel__image" priority={index === 0} />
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
          <div className="service-carousel__controls">
            <button type="button" onClick={() => move(-1)} aria-label="Previous service"><ArrowLeft size={18} /></button>
            <div className="service-carousel__dots">
              {services.map((item, index) => (
                <button key={item.slug} type="button" aria-label={'Show ' + item.title} aria-current={selected === index ? 'true' : undefined} onClick={() => setSelected(index)} />
              ))}
            </div>
            <button type="button" onClick={() => move(1)} aria-label="Next service"><ArrowRight size={18} /></button>
          </div>
          <div className="service-carousel__details">
            <div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-medium text-coffee-brown">What’s included</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {service.inclusions.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </details>
            </div>
            <Link href={'/services/' + service.slug} className={styles.link}>View service <ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
