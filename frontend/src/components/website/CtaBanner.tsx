import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { homeStyles as styles } from './HomeSections';

const actions = [
  ['/consultation?type=studio', 'Book a Consultation'],
  ['/consultation?type=site', 'Schedule a Site Visit'],
  ['/get-a-quote', 'Get a Project Estimate'],
];
export function CtaBanner() {
  return (
    <section
      id="consultation-cta"
      aria-labelledby="cta-heading"
      className="relative isolate overflow-hidden bg-[#f7f1ec] text-dark-walnut"
    >
      <div className="absolute inset-0 -z-10">
        <Image src="/luxury-forecourt-plum.webp" fill sizes="100vw" alt="Warm, welcoming interior with plum accents" className="object-cover object-center" />
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-0 bg-[#faf6f2]/80" />
      <div className="site-width relative z-10 flex flex-col justify-center py-14 text-center sm:py-20">
        <h2 id="cta-heading" className={styles.heading + ' mx-auto max-w-[21ch] text-dark-walnut'}>
          Let’s create a space that feels like you.
        </h2>
        <p className="mx-auto my-7 max-w-lg text-dark-walnut/75">
          Have a project in mind? Tell us what you’re looking for. We’ll help you take the first step towards a thoughtfully designed space.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
          {actions.map(([href, label], i) => (
            <Link
              key={href}
              href={href}
              className={
                'site-action ' +
                (i === 0
                  ? 'bg-[#421741] text-white hover:bg-[#321632]'
                  : 'border border-[#421741]/50 text-[#421741] hover:bg-[#421741] hover:text-white')
              }
            >
              {label}
              {i === 0 && <ArrowUpRight size={16} />}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
