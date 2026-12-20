import Image from 'next/image';
import { HomeAccordion } from './HomeAccordion';
import { homeStyles as styles } from './HomeSections';

const reasons = [
  {
    q: 'Design shaped around daily routines',
    a: 'How you cook, host and unwind guides the floor plan. We can also incorporate Vastu preferences when you choose room layouts.',
  },
  {
    q: 'Clear, room-by-room quotations',
    a: 'See which materials, hardware and finishes are included in each room, along with the cost and payment milestones.',
  },
  {
    q: '146 quality checks',
    a: 'Before handover, the team checks details such as cabinet alignment, moisture protection, hardware and surface finishes.',
  },
  {
    q: 'On-site supervision and online support',
    a: 'Our site teams cover Delhi NCR. If you live further away, we can review plans, materials and design decisions with you online.',
  },
  {
    q: 'One studio responsible from start to finish',
    a: 'Your design team coordinates the people working on lighting, plumbing, cabinetry and finishes, so you have one place to take questions.',
  },
];

export function WhyLhasa() {
  return (
    <section className={styles.section + " bg-[#f7f2ee]"} aria-labelledby="why-lhasa-heading">
      <div className="site-width grid items-start gap-10 lg:grid-cols-[36%_1fr] lg:gap-[6%]">
        <div>
          <p className={styles.kicker}>Why Lhasa</p>
          <h2 className={styles.heading} id="why-lhasa-heading">
            Why choose <em>Lhasa Interiors?</em>
          </h2>
          <p className="my-5 max-w-md text-dark-walnut/75">
            Here’s how we plan your space, explain costs and check the work before you move in.
          </p>
          <div className="relative mt-7 aspect-[16/10] overflow-hidden rounded-[1.35rem] shadow-[0_18px_48px_-34px_rgba(48,20,45,.45)]">
            <Image
              src="/luxury-bathroom-plum.webp"
              fill
              sizes="(min-width:1024px) 36vw, 90vw"
              className="object-cover object-center"
              alt="Bathroom interior with warm lighting and stone finishes"
            />
          </div>
        </div>
        <HomeAccordion items={reasons} numbered />
      </div>
    </section>
  );
}
