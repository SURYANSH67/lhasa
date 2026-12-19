import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { TrustStats } from './TrustStats';

export function EditorialHero() {
  return (
    <>
      <section
        className="isolate flex flex-col-reverse bg-warm-ivory pt-[77px] text-dark-walnut lg:grid"
        aria-labelledby="hero-headline"
      >
        <Image
          src="/hero-plum-armchair.webp"
          alt="Sunlit living room with a plum armchair, cream sofa and marble coffee table"
          width={1672}
          height={941}
          priority
          sizes="100vw"
          className="block h-auto w-full lg:col-start-1 lg:row-start-1 lg:self-end"
        />
        <div
          aria-hidden="true"
          className="relative hidden bg-[linear-gradient(90deg,#f8f4f2e6,#f8f4f2a6_27%,transparent_48%)] lg:col-start-1 lg:row-start-1 lg:block"
        />
        <div className="site-width home-intro relative self-center py-10 sm:py-14 lg:col-start-1 lg:row-start-1 lg:py-8">
          <p className="mb-5 flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[.21em] text-coffee-brown">
            Design · Plan · Transform <span className="h-px w-16 bg-natural-wood" />
          </p>
          <h1
            id="hero-headline"
            className="text-[clamp(2rem,10vw,4rem)] font-medium leading-[1.04] tracking-[-.055em] lg:text-[clamp(3rem,4.6vw,5rem)]"
          >
            Transform Your
            <br />
            Space with
            <br />
            <em className="text-coffee-brown">Lhasa Interiors</em>
          </h1>
          <p className="mt-5 max-w-[25em] text-base leading-relaxed lg:max-w-[34vw] lg:text-[clamp(16px,1.18vw,20px)] xl:max-w-[24em]">
            Interior design for homes and workspaces across Delhi NCR, from the first plan to the final
            finish.
          </p>
          <div className="mt-7 flex flex-col gap-3 min-[380px]:flex-row">
            <Link href="/projects" className="site-action bg-coffee-brown text-white hover:bg-dark-walnut">
              Explore Projects <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href="/consultation"
              className="site-action border border-coffee-brown bg-warm-ivory/90 text-coffee-brown hover:bg-white"
            >
              Book Consultation
            </Link>
          </div>
        </div>
      </section>
      <TrustStats />
    </>
  );
}
