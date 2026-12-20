import Link from 'next/link';
import { BadgeCheck, Handshake, House, UsersRound, ArrowUpRight } from 'lucide-react';
import '@fontsource-variable/cormorant-garamond/wght.css';
import '@fontsource-variable/cormorant-garamond/wght-italic.css';

export const metadata = { title: 'About Lhasa Interiors' };

const metrics = [
  { value: '12+', label: 'Years Experience', icon: House },
  { value: '2,000+', label: 'Happy Customers', icon: UsersRound },
  { value: '146+', label: 'Quality Checks', icon: BadgeCheck },
  { value: 'End-to-End', label: 'Turnkey Delivery', icon: Handshake },
];

const pillars = [
  {
    code: '01',
    title: 'Spatial Architecture & Vastu',
    role: 'Planning & Zoning Desk',
    summary: 'Calibrated floor layouts balancing daylight, functional storage circulation, and Vastu Shastra orientation.',
  },
  {
    code: '02',
    title: 'Materiality & Custom Millwork',
    role: 'Design & Finishes Studio',
    summary: 'Warm walnut veneers, IS:710 Boiling Water Proof carcasses, quartz stone, linen textiles, and calibrated lighting.',
  },
  {
    code: '03',
    title: '146-Point Execution Craft',
    role: 'Site Engineering & Supervision',
    summary: 'Disciplined civil coordination, electrical & MEP checks, factory modular installation, and thorough final handover.',
  },
];

export default function AboutPage() {
  return (
    <main className="about-page">
      <section className="about-hero" aria-labelledby="about-title">
        <div className="about-hero__copy site-width">
          <p className="about-hero__kicker">About Lhasa Interiors</p>
          <h1 id="about-title">Good design is felt<br className="hidden sm:block" /> before it is <em>seen.</em></h1>
          <p className="about-hero__description">
            We craft interiors grounded in warm walnut timber, natural stone, breathable limewash,
            soft ambient light, and disciplined storage engineering. Every layout starts with attentive
            listening, aligning aesthetic warmth with functional practicality.
          </p>
          <p className="about-hero__description about-hero__description--studio">
            From our Greater Noida West studio, we provide on-site consultations across Noida,
            Greater Noida, New Delhi, Gurugram, Ghaziabad, and Faridabad, alongside structured
            online design services globally.
          </p>
        </div>
        <div className="about-trust site-width">
          <dl className="about-hero__metrics">
            {metrics.map(({ value, label, icon: Icon }) => (
              <div key={label}>
                <span className="about-trust__icon"><Icon size={21} strokeWidth={1.7} aria-hidden="true" /></span>
                <div><dt>{label}</dt><dd>{value}</dd></div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="about-practice-section" aria-labelledby="practice-title">
       <div className="about-practice site-width">
        <p className="about-practice__kicker">Studio Practice</p>
        <h2 id="practice-title">Multidisciplinary architects, designers &amp; site engineers</h2>
        <div className="about-practice__grid">
          {pillars.map((pillar) => (
            <article key={pillar.code} className="about-practice__card">
              <span className="about-practice__number">{pillar.code}</span>
              <h3>{pillar.title}</h3>
              <p className="about-practice__role">{pillar.role}</p>
              <p className="about-practice__summary">{pillar.summary}</p>
            </article>
          ))}
        </div>
        <div className="about-visit">
          <h2>Visit Lhasa Interiors at Golden I, Greater Noida West</h2>
          <p>Explore material swatches and discuss your residential or commercial space with our design team.</p>
          <div>
            <Link href="/consultation" className="site-action bg-soft-cream text-dark-walnut hover:bg-white">
              Book a Consultation <ArrowUpRight size={16} />
            </Link>
            <Link href="/get-a-quote" className="site-action bg-coffee-brown text-white hover:bg-[#62265c]">
              Get a Free Quote
            </Link>
          </div>
        </div>
       </div>
      </section>
    </main>
  );
}
