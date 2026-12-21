import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Check } from 'lucide-react';
import { homeStyles as styles } from './HomeSections';

export function StudioStory() {
  return (
    <section id="about" className={`${styles.section} bg-warm-ivory`} aria-labelledby="about-heading">
      <div className="site-width grid items-center gap-9 md:grid-cols-2 md:gap-[7%]">
        <div className="relative aspect-[5/4] overflow-hidden rounded-2xl md:aspect-[4/5] lg:aspect-square">
          <Image
            src="/studio-material-library-plum.webp"
            alt="Stone, fabric and walnut samples in the studio material library"
            fill
            sizes="(min-width:768px) 44vw, 100vw"
            className="object-cover"
          />
        </div>
        <div>
          <p className={styles.kicker}>Lhasa Interiors · Established 2009</p>
          <h2 className={styles.heading} id="about-heading">
            Good design is felt <em>before it is seen.</em>
          </h2>
          <div className="mt-5 max-w-xl space-y-4 leading-relaxed text-dark-walnut/80">
            <p className="text-lg font-semibold leading-snug text-coffee-brown">
              Good design begins with understanding how you live.
            </p>
            <p>
              Every space has its own story. We begin by understanding your lifestyle, preferences and
              practical needs before developing a design that brings everything together.
            </p>
            <p>
              Based in Greater Noida West, Lhasa Interiors creates residential and commercial spaces
              across Delhi NCR, combining thoughtful planning, carefully selected materials and detailed execution.
            </p>
          </div>
          <ul className="my-6 grid gap-2 text-[15px] text-dark-walnut">
            {['Personalised Design Approach', 'Material & Finish Selection', 'End-to-End Project Execution'].map(point => (
              <li key={point} className="flex items-center gap-3">
                <Check size={16} className="shrink-0 text-coffee-brown" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/about" className="site-action bg-coffee-brown text-white hover:bg-dark-walnut">
              Discover Our Studio <ArrowUpRight size={16} />
            </Link>
            <Link href="/consultation?type=studio" className="site-action border border-coffee-brown text-coffee-brown hover:bg-white">
              Book a Studio Visit <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
