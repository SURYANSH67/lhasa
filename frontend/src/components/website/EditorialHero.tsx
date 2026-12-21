import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { TrustStats } from './TrustStats';

export function EditorialHero() {
  return (
    <>
      <section className="home-hero" aria-labelledby="hero-headline">
        <div className="home-hero__media">
          <Image
            src="/hero-sunlit-living-4k.webp"
            alt="Sunlit living room with a cream sofa, plum cushions and a marble coffee table"
            fill
            priority
            sizes="100vw"
            className="home-hero__image"
          />
        </div>
        <div className="site-width home-hero__content home-intro">
          <div className="home-hero__copy">
            <p className="mb-5 flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[.21em] text-coffee-brown">
              Design · Plan · Transform <span className="h-px w-16 bg-natural-wood" />
            </p>
            <h1
              id="hero-headline"
              className="home-hero__title font-medium"
            >
              Transform Your
              <br />
              Space with
              <br />
              <em className="text-coffee-brown">Lhasa Interiors</em>
            </h1>
            <p className="home-hero__description mt-5">
              Thoughtfully designed homes and workspaces, crafted around your lifestyle. From the first
              concept to the final detail, we bring your vision to life.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/projects" className="site-action bg-coffee-brown text-white hover:bg-dark-walnut">
                Explore Our Projects <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/consultation"
                className="site-action border border-coffee-brown bg-warm-ivory/90 text-coffee-brown hover:bg-white"
              >
                Book a Consultation
              </Link>
            </div>
          </div>
        </div>
      </section>
      <TrustStats />
    </>
  );
}
