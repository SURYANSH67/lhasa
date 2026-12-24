import { Delivery } from '@/components/website/ProjectPlanning';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { servicesData } from '@/lib/servicesData';
import s from './directory.module.css';

export const metadata = { alternates: { canonical: '/services' }, title: 'Interior Design Services' };

const photos: Record<string, string> = {
  office: '/projects/commercial/executive.webp',
  commercial: '/projects/commercial/reception-seating.webp',
  vastu: '/design-tool-vastu-card.webp',
};

export default function ServicesPage() {
  return (
    <main className={s.page}>
      <div className="site-width">
        <header className={s.header}>
          <div>
            <h1>Our <em>Services</em></h1>
            <p>Explore interior design for individual rooms, complete homes and commercial spaces.</p>
          </div>
          <Link href="/get-a-quote" className="site-action bg-coffee-brown text-white hover:bg-dark-walnut">
            Get a Project Estimate <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </header>

        <ul className={s.grid}>
          {servicesData.map(({ slug, title, heroImage, description }, index) => (
            <li key={slug} id={slug} className={slug === 'turnkey' ? s.feature : undefined}>
              <Link href={`/services/${slug}`} className={s.card} aria-labelledby={`title-${slug}`}>
                <div className={s.photo}>
                  <Image src={photos[slug] ?? heroImage} alt="" fill priority={index === 0}
                    sizes="(min-width: 1100px) 30vw, (min-width: 640px) 45vw, 92vw" />
                </div>
                <div className={s.caption}>
                  <h2 id={`title-${slug}`}>{title}</h2>
                  <p>{description}</p>
                  {heroImage.startsWith('/projects/commercial/') && <small>3D visualisation</small>}
                  <span className={s.arrow} aria-hidden="true"><ArrowUpRight size={19} /></span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <Delivery />
        <section className={s.cta}>
          <h2>Where would you like to start?</h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link className="site-action bg-coffee-brown text-white hover:bg-dark-walnut" href="/consultation">Book a Consultation</Link>
            <Link className="site-action border border-coffee-brown text-coffee-brown hover:bg-white" href="/consultation?type=site">Schedule a Site Visit</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
