import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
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
          <p className={styles.kicker}>Lhasa Interiors · Est. 2012</p>
          <h2 className={styles.heading} id="about-heading">
            Good design is felt <em>before it is seen.</em>
          </h2>
          <div className="my-7 max-w-lg space-y-4 text-dark-walnut/80">
            <p>
              We start with the way you live and work. Where does the morning light fall? Who gathers around
              the table? Your answers shape the layout, materials and lighting.
            </p>
            <p>
              Our Greater Noida West studio designs homes and workspaces across Delhi NCR. For projects
              further afield, we offer virtual consultations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            <Link href="/about" className="site-action bg-coffee-brown text-white hover:bg-dark-walnut">
              Meet Our Studio <ArrowUpRight size={16} />
            </Link>
            <Link href="/consultation?type=studio" className={styles.link}>
              Book a Studio Visit <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
