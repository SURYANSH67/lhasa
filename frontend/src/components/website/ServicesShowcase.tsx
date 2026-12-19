'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, ArrowRight, Plus, Minus } from 'lucide-react';
import { servicesData, type Service } from '@/lib/servicesData';
import styles from './HomeSections.module.css';

function ServiceDetails({ service }: { service: Service }) {
  return (
    <>
      <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-warm-ivory">
        <Image
          src={service.heroImage}
          alt={service.title}
          fill
          sizes="(min-width:1024px) 48vw, 100vw"
          className="object-cover"
        />
      </div>
      <h3 className="mt-6 hidden text-[clamp(24px,2vw,34px)] leading-tight lg:block">{service.title}</h3>
      <p className="mt-4 max-w-xl text-dark-walnut/75">{service.description}</p>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer py-2 font-medium text-coffee-brown">What’s included</summary>
        <ul className="list-disc space-y-2 pl-5">
          {service.inclusions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </details>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
        <Link
          href={`/services/${service.slug}`}
          className="site-action bg-coffee-brown text-white hover:bg-dark-walnut"
        >
          View Details <ArrowUpRight size={16} />
        </Link>
        <Link href="/get-a-quote" className={styles.link}>
          Get Scope Estimate <ArrowUpRight size={16} />
        </Link>
      </div>
    </>
  );
}

export function ServicesShowcase() {
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState<number | null>(null);
  const service = servicesData[selected];
  return (
    <section id="services" className={styles.section} aria-labelledby="services-heading">
      <div className="site-width grid items-start gap-x-[7%] lg:grid-cols-[40%_1fr]">
        <div>
          <p className={styles.kicker}>Design &amp; execution</p>
          <h2 className={styles.heading} id="services-heading">
            Our <em>services</em>
          </h2>
          <p className="mt-4 max-w-md text-dark-walnut/75">
            Explore what we design and deliver, from a single room to an entire home or workplace.
          </p>
          <div className="mt-7 border-t border-sand-beige">
            {servicesData.map((item, n) => {
              const active = selected === n;
              const open = expanded === n;
              const title = (
                <>
                  <span className="text-xs tabular-nums text-coffee-brown/65">
                    {String(n + 1).padStart(2, '0')}
                  </span>
                  <span className="grow">{item.title}</span>
                </>
              );
              return (
                <div key={item.slug} className="border-b border-sand-beige">
                  <button
                    type="button"
                    aria-pressed={active}
                    aria-controls="service-preview"
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setSelected(n);
                    }}
                    onFocus={() => setSelected(n)}
                    onClick={() => setSelected(n)}
                    className="hidden w-full items-center gap-4 py-4 text-left text-[clamp(16px,1.27vw,21px)] tracking-tight text-dark-walnut/70 transition-colors aria-pressed:font-medium aria-pressed:text-coffee-brown lg:flex"
                  >
                    {title}
                    <ArrowRight aria-hidden size={19} className={active ? 'opacity-100' : 'opacity-0'} />
                  </button>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={'mobile-' + item.slug}
                    onClick={() => setExpanded(open ? null : n)}
                    className="flex w-full items-center gap-3 py-4 text-left font-medium aria-expanded:text-coffee-brown lg:hidden"
                  >
                    {title}
                    {open ? <Minus size={18} /> : <Plus size={18} />}
                  </button>
                  <div className="pb-6 lg:hidden" id={'mobile-' + item.slug} hidden={!open}>
                    {open && <ServiceDetails service={item} />}
                  </div>
                </div>
              );
            })}
          </div>
          <Link href="/services" className={styles.link + ' mt-4'}>
            Compare all services <ArrowUpRight size={16} />
          </Link>
        </div>
        <div id="service-preview" className="hidden lg:block">
          <ServiceDetails key={service.slug} service={service} />
        </div>
      </div>
    </section>
  );
}
