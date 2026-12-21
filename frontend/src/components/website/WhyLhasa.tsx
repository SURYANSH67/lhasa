import Image from 'next/image';
import { HomeAccordion } from './HomeAccordion';
import { homeStyles as styles } from './HomeSections';

const reasons = [
  {
    q: 'A Clear Handover Schedule',
    a: 'We agree on the scope, materials and site requirements with you before setting a handover date. You can see which approvals and payments keep the work on schedule.',
    link: { href: '/terms#delivery', label: 'View delivery conditions' },
  },
  {
    q: 'Flexible Payment Planning',
    a: 'Compare monthly instalments for different budgets and ask our studio about financing options for your project.',
    link: { href: '/get-a-quote#emi', label: 'Calculate monthly instalments' },
  },
  {
    q: 'Designs Built Around Your Lifestyle',
    a: 'We ask how you use each room, from preparing breakfast to hosting friends. Those conversations guide where we place storage, lighting and furniture so everyday tasks feel easier and guests have room to gather.',
  },
  {
    q: 'Transparent Project Estimates',
    a: 'Your estimate breaks down costs by room and lists the materials, hardware and finishes included. You can see how a different countertop or cabinet finish affects your budget before you approve the work.',
  },
  {
    q: 'Quality Checks at Every Stage',
    a: 'During installation, our team checks details such as moisture protection, cabinet alignment and how smoothly doors and drawers open. We review the finishes with you before handover so you can flag anything that needs attention.',
  },
  {
    q: 'Dedicated Project Supervision',
    a: 'Our site team checks work in Delhi NCR against the agreed plans and coordinates the next steps with installers. If you’re away, you can review materials and design decisions with us online without travelling to the site for every choice.',
  },
  {
    q: 'Complete Project Management',
    a: 'For turnkey projects, our studio coordinates the work from the first layout to the final walkthrough. We plan the order of plumbing, electrical work and cabinetry so you have one team to contact instead of managing several contractors yourself.',
  },
];

export function WhyLhasa() {
  return (
    <section id="why-lhasa" className={styles.section + " bg-[#f7f2ee]"} aria-labelledby="why-lhasa-heading">
      <div className="site-width grid gap-10 lg:grid-cols-[36%_1fr] lg:gap-[6%]">
        <div className="lg:flex lg:flex-col">
          <p className={styles.kicker}>Why Lhasa</p>
          <h2 className={styles.heading} id="why-lhasa-heading">
            Why choose <em>Lhasa Interiors?</em>
          </h2>
          <p className="my-5 max-w-md text-dark-walnut/75">
            We believe a well-designed space should look beautiful, work effortlessly and feel right for the people who use it. Here’s what makes our approach different.
          </p>
          <div className="relative mt-7 aspect-[16/10] lg:mt-2 lg:w-full lg:grow overflow-hidden rounded-[1.35rem] shadow-[0_18px_48px_-34px_rgba(48,20,45,.45)]">
            <Image
              src="/luxury-bathroom-plum.webp"
              fill
              sizes="(min-width:1024px) 36vw, 90vw"
              className="object-cover object-center"
              alt="Bathroom interior with warm lighting and stone finishes"
            />
          </div>
        </div>
        <HomeAccordion items={reasons} numbered className="lg:flex lg:flex-col lg:[&>div]:flex lg:[&>div]:grow lg:[&>div]:flex-col lg:[&>div]:justify-center" />
      </div>
    </section>
  );
}
