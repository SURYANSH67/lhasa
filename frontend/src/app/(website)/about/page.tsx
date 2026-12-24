import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Compass, SwatchBook, HardHat } from 'lucide-react';
import { AnimatedStat } from '@/components/website/AnimatedStat';
import { trustStats } from '@/components/website/trustStatsData';
import s from './about.module.css';

export const metadata = { alternates: { canonical: '/about' }, title: 'About Lhasa Interiors' };

const principles = [
  ['Everyday comfort', 'We start with where you sit, how you cook and what you reach for each morning.', '/project-minimal-kitchen.webp'],
  ['Light and proportion', 'We position furniture around windows and keep a clear path between rooms.', '/luxury-arch-plum.webp'],
  ['Materials that last', 'We weigh texture and colour alongside how a finish wears and what it takes to care for it.', '/luxury-bedroom-plum.webp'],
];

const expertise = [
  { Icon: Compass, title: 'Spatial planning & Vastu', text: 'We map circulation, daylight and storage needs into a floor plan, incorporating Vastu preferences where requested.', href: '/services/vastu' },
  { Icon: SwatchBook, title: 'Materials & custom joinery', text: 'We coordinate surfaces, hardware and lighting with made-to-measure cabinetry, from kitchen islands to fitted wardrobes.', href: '/services/kitchen' },
  { Icon: HardHat, title: 'Site supervision & execution', text: 'We coordinate civil work, wiring, plumbing and installation so each trade has the drawings and space it needs.', href: '/services/turnkey' },
];

const reasons = [
  ['See the design before work starts', 'Review the layout and 3D views with us while there’s still time to move a wall unit or rethink the lighting.'],
  ['Know where your budget goes', 'Room-by-room estimates let you compare finishes and decide where to spend more or simplify.'],
  ['Walk through the finished space', 'Together we check the details you’ll use every day, from the swing of a door to the reach of a light switch.'],
];

export default function AboutPage() {
  return (
    <main className={`about-page ${s.page}`}>
      <section className="about-hero" aria-labelledby="about-title">
        <div className="about-hero__copy site-width">
          <p className="about-hero__kicker">About Lhasa Interiors</p>
          <h1 id="about-title">Good design is felt<br className="hidden sm:block" /> before it is <em>seen.</em></h1>
          <p className="about-hero__description">An interior design studio in Greater Noida West, creating homes and workspaces across Delhi NCR since 2009.</p>
        </div>
      </section>

      <section className={`site-width ${s.split}`}>
        <div className={s.image}><Image src="/project-minimal-residence.webp" loading="eager" fetchPriority="high" alt="Residential interior with warm wood finishes" fill sizes="(min-width: 768px) 45vw, 90vw" /></div>
        <div>
          <p className={s.label}>Our Story</p>
          <h2>Rooted in <em>Greater Noida West.</em></h2>
          <p>Since 2009, Lhasa Interiors has worked with homeowners and businesses to shape the places where they live, work and welcome guests.</p>
          <p>At our Golden I studio, a first conversation can turn into a floor plan, a collection of material samples and a visit to your site. We work across Delhi NCR and offer online design consultations for clients further afield.</p>
          <Link className={s.link} href="/projects">Explore our projects <ArrowUpRight /></Link>
        </div>
      </section>

      <section className={s.tint}>
        <div className={`site-width ${s.block}`}>
          <p className={s.label}>Our Philosophy</p>
          <h2>What guides <em>our decisions.</em></h2>
          <div className={s.columns}>
            {principles.map(([title, text, src]) => (
              <article key={title}>
                <div className={s.image}><Image src={src} alt="" fill sizes="(min-width: 768px) 30vw, 90vw" /></div>
                <h3>{title}</h3><p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`site-width ${s.metrics}`}>
        <h2 className={s.label}>Our Milestones</h2>
        <dl className="about-hero__metrics">
          {trustStats.map(({ value, label, icon: Icon }) => (
            <div key={label}>
              <span className="about-trust__icon"><Icon size={21} strokeWidth={1.7} aria-hidden="true" /></span>
              <div><dt>{label}</dt><dd><AnimatedStat value={value} /></dd></div>
            </div>
          ))}
        </dl>
      </section>

      <section className={`site-width ${s.block}`}>
        <p className={s.label}>Our Expertise</p>
        <h2>From floor plan to <em>finishing touches.</em></h2>
        <div className={`${s.columns} ${s.expertise}`}>
          {expertise.map(({ Icon, title, text, href }) => (
            <article key={title}>
              <Icon size={36} strokeWidth={1.3} aria-hidden="true" />
              <h3><Link href={href}>{title} <ArrowUpRight size={18} className="inline" /></Link></h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={s.tint}>
        <div className={`site-width ${s.split}`}>
          <div>
            <p className={s.label}>Our Team</p>
            <h2>One studio, <em>many hands.</em></h2>
            <p>Our architects, interior designers and site engineers work together from the first sketches through installation.</p>
            <p>For a kitchen, that means the designer choosing the cabinet finish works alongside the team checking appliance clearances, socket positions and the fit of every drawer.</p>
            <Link className={s.link} href="/consultation?type=studio">Meet us at the studio <ArrowUpRight /></Link>
          </div>
          <div className={s.image}><Image src="/studio-material-library-plum.webp" alt="A selection of stone, wood and fabric samples" fill sizes="(min-width: 768px) 45vw, 90vw" /></div>
        </div>
      </section>

      <section className={`site-width ${s.split}`}>
        <div>
          <p className={s.label}>Why Lhasa</p>
          <h2>A clear view of <em>your project.</em></h2>
          <Link className={s.link} href="/#testimonials">Read client reviews <ArrowUpRight /></Link>
        </div>
        <ol className={s.reasons}>
          {reasons.map(([title, text], i) => (
            <li key={title}><span>0{i + 1}</span><div><h3>{title}</h3><p>{text}</p></div></li>
          ))}
        </ol>
      </section>

      <section id="visit-studio" className={s.visit}>
        <Image src="/luxury-forecourt-plum.webp" alt="" fill sizes="100vw" loading="lazy" className="-z-10 object-cover opacity-20" />
        <div className="site-width">
          <p className={s.label}>Visit Our Studio</p>
          <h2>Let’s meet at <em>Golden I.</em></h2>
          <p>Bring your plans and ideas to T3-841, Golden I, Techzone 4, Greater Noida West.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/consultation?type=studio" className="site-action bg-[#421741] text-white hover:bg-[#321632]">Book a Studio Visit <ArrowUpRight size={16} /></Link>
            <Link href="/get-a-quote" className="site-action border border-coffee-brown text-coffee-brown hover:bg-white">Get a Free Quote</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
