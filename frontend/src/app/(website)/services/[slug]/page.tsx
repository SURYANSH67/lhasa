import { Delivery } from '@/components/website/ProjectPlanning';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight, Box, Check, Diamond, FileText, HardHat, House, MessagesSquare,
  Palette, Pencil, Ruler, ScrollText, ShieldCheck,
} from 'lucide-react';
import { notFound } from 'next/navigation';
import { servicesData } from '@/lib/servicesData';
import { HomeAccordion } from '@/components/website/HomeAccordion';
import s from './service.module.css';

const details: Record<string, { photo: string; approach: string }> = {
  residential: { photo: '/project-minimal-residence.webp', approach: 'We start with everyday routines, from breakfast together to quiet evenings, and plan each room around them.' },
  commercial: { photo: '/projects/commercial/workplace-entry.webp', approach: 'We follow the routes customers and staff take through your space, then plan the layout around those journeys.' },
  kitchen: { photo: '/project-minimal-kitchen.webp', approach: 'We map how you store, prepare and serve food so the things you use most are always within reach.' },
  bedroom: { photo: '/project-minimal-bedroom.webp', approach: 'We balance soft lighting, quiet finishes and practical storage to give you room to unwind.' },
  'living-room': { photo: '/project-minimal-living.webp', approach: 'We arrange seating around conversation, daylight and the way you move between rooms.' },
  bathroom: { photo: '/service-bath.jpg', approach: 'We plan drainage, lighting and storage together, from the shower slope to the height of your mirror.' },
  hospitality: { photo: '/project-minimal-hospitality.webp', approach: 'We consider both sides of the guest experience, from the entrance guests see to the routes staff use behind the scenes.' },
  office: { photo: '/projects/commercial/signature.webp', approach: 'We study how your team works together and where people need privacy, then plan spaces for both.' },
  vastu: { photo: '/design-tool-vastu-card.webp', approach: 'We review the orientation of your rooms with you and explore practical changes that suit your existing layout.' },
  turnkey: { photo: '/studio-material-library-plum.webp', approach: 'We bring material choices, costs and site work into one plan so you know what happens next.' },
};

const benefits = [
  { Icon: House, title: 'Designed around you', text: 'Your priorities shape the layout.' },
  { Icon: ScrollText, title: 'Planned with precision', text: 'Clear plans and material choices.' },
  { Icon: Diamond, title: 'Delivered with care', text: 'Details reviewed with you.' },
];
const outputs = [Ruler, Box, Palette, FileText, ShieldCheck];
const journey = [MessagesSquare, Ruler, Pencil, HardHat, House];

export function generateStaticParams() {
  return servicesData.map(({ slug }) => ({ slug }));
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const {slug} = await params;
  const service = servicesData.find(item => item.slug === slug);
  if (!service) notFound();
  const { title, heroImage, process } = service;
  const detail = details[slug];
  const booking = slug === 'vastu' ? '/vastu-consultation' : '/consultation';
  const consultation = <Link href={booking}>Book a Consultation</Link>;

  return (
    <main className={s.page}>
      <header className={s.hero}>
        <div className={s.photo}>
          <Image src={heroImage} alt={heroImage.startsWith('/projects/commercial/') ? title + ' – 3D visualisation' : title} fill priority sizes="100vw" className="object-cover" />
          {slug === 'bedroom' && (
            <video autoPlay muted playsInline loop aria-hidden="true" poster="/bedroom-interiors-start.webp"
              className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden">
              <source src="/bedroom-interiors.mp4" type="video/mp4" media="(prefers-reduced-motion: no-preference)" />
            </video>
          )}
        </div>
        <div className="site-width">
          <div className={s.intro}>
            <Link href="/services" className={s.eyebrow}>Our Services</Link>
            {heroImage.startsWith('/projects/commercial/') && <span className="ml-3 text-xs tracking-wide">3D visualisation</span>}
            <h1>{title}</h1>
            <p>{slug === 'residential' ? 'Thoughtfully planned homes, designed around the way you live. From spatial planning to final execution, every detail is considered.' : service.tagline}</p>
            <div className={s.buttons}>
              <Link href="/contact#quote">Discuss Your Project <ArrowRight size={16} /></Link>
              {consultation}
            </div>
          </div>
        </div>
      </header>

      <div className="site-width">
        <section className={s.approach}>
          <h2 className={s.ruled}>The Lhasa Approach</h2>
          <p>{detail?.approach ?? service.description}</p>
          <ul>{benefits.map(({ Icon, title, text }) => (
            <li key={title}>
              <span className={s.icon}><Icon aria-hidden="true" /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </li>
          ))}</ul>
        </section>

        <section className={s.scope}>
          <div className={s.detailPhoto}>
            <Image src={detail?.photo ?? heroImage} alt="" fill sizes="(min-width: 1024px) 32vw, 100vw" className="object-cover" />
          </div>
          <div>
            <h2>A considered approach to every detail</h2>
            <p>{service.overview}</p>
            <ul>{service.inclusions.map(item => (
              <li key={item}><Check className={s.check} size={16} strokeWidth={3} aria-hidden="true" />{item}</li>
            ))}</ul>
          </div>
          <aside>
            <h3>Our Deliverables</h3>
            <ul>{service.deliverables.map((item, i) => {
              const Icon = outputs[i] ?? FileText;
              return <li key={item}><Icon size={23} strokeWidth={1.4} aria-hidden="true" />{item}</li>;
            })}</ul>
          </aside>
        </section>

        <section className={s.journey}>
          <h2 className={s.ruled}>Our Step-by-Step Project Journey</h2>
          <ol>{process.map(({ step, detail }, i) => {
            const Icon = process.length === 3 && i === 2 ? HardHat : journey[i] ?? Check;
            return (
              <li key={step}>
                <span className={s.icon}><b>{String(i + 1).padStart(2, '0')}</b><Icon aria-hidden="true" /></span>
                <h3>{step.replace(/^\d+\s+/, '')}</h3>
                <p>{detail}</p>
              </li>
            );
          })}</ol>
        </section>

        {service.faqs.length > 0 && <section className={s.faq}>
          <div><h2>A few things worth knowing</h2><p>Quick answers about {title.toLowerCase()}.</p></div>
          <HomeAccordion initiallyOpen={false} items={service.faqs} className={s.questions} />
        </section>}

        <Delivery />
        <section className={s.cta}>
          <div>
            <h2>{slug === 'residential' ? 'Ready to shape a home that feels like yours?' : 'Ready to plan your space?'}</h2>
            <p>Tell us about your space and our team will help you plan the next step.</p>
          </div>
          <div className={s.buttons}>
            <Link href="/get-a-quote">Request a Project Estimate <ArrowRight size={16} /></Link>
            {consultation}
          </div>
        </section>
      </div>
    </main>
  );
}

export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const entry=servicesData.find(item=>item.slug===slug);
  if(!entry) notFound();
  return {title:entry.title,description:entry.description,alternates:{canonical:'/services/'+slug}};
}
