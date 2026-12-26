import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { WhyLhasa } from './WhyLhasa';
import { homeStyles as styles } from './HomeSections';

export function StudioStory() {
  return (
    <section id="about" className={`${styles.section} bg-warm-ivory`} aria-labelledby="about-heading">
      <div className="site-width grid items-center gap-7 md:grid-cols-[44%_1fr] md:gap-[6%]">
        <div className="relative w-full aspect-[16/9] overflow-hidden rounded-2xl md:aspect-square md:min-h-[32rem] md:self-start">
          <Image
            src="/studio-material-library-plum.webp"
            alt="Stone, fabric and walnut samples in the studio material library"
            fill
            sizes="(min-width:768px) 44vw, 100vw"
            className="object-cover"
          />
        </div>
        <div>
          <p className={styles.kicker}>Our studio · Established 2009</p>
          <h2 className={styles.heading} id="about-heading">
            Why choose <em>Lhasa Interiors?</em>
          </h2>
          <p className="mt-4 max-w-xl leading-relaxed text-dark-walnut/80">
            From our studio in Greater Noida West, we design homes and workplaces across Delhi NCR.
            We start with how you use each room and work with you from the first layout to the final installation.
          </p>
          <WhyLhasa />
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
