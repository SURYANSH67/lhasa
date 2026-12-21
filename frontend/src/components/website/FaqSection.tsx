import { HomeAccordion } from './HomeAccordion';
import { homeStyles as styles } from './HomeSections';

const faqs = [
  {
    q: 'Which areas do you serve?',
    a: 'We work on site in Noida, Greater Noida, Delhi, Gurugram, Ghaziabad and Faridabad. We also offer online space planning and 3D visualisation worldwide.',
  },
  {
    q: 'Can you handle my project from design to installation?',
    a: 'Yes. We plan the layout, help you choose materials and coordinate contractors and installation through to the final walkthrough.',
    link: { href: '/services', label: 'Explore our services' },
  },
  {
    q: 'How can I estimate the cost of my interiors?',
    a: 'Choose your rooms and finishes in our calculator for an initial estimate. We prepare a detailed room-by-room quote after reviewing your requirements and site measurements.',
    link: { href: '/get-a-quote', label: 'Estimate your project cost' },
  },
  {
    q: 'How long will my project take?',
    a: 'Timing depends on the work involved, your chosen finishes and when the site is ready. Ask the studio for a written handover date once you agree on the scope.',
    link: { href: '/terms#delivery', label: 'View delivery conditions' },
  },
  {
    q: 'How do I book a consultation or site visit?',
    a: 'Choose a studio visit, video call or on-site visit, then select a date and time and share your project details.',
    link: { href: '/consultation', label: 'Book a consultation' },
  },
];

export function FaqSection() {
  return (
    <section id="faq" className={styles.section} aria-labelledby="faq-heading">
      <div className="site-width max-w-[880px]">
        <header className="mb-8 text-center sm:mb-10">
          <h2 id="faq-heading" className={styles.heading + ' font-semibold text-dark-walnut'}>
            Frequently Asked Questions
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-dark-walnut/85 sm:text-lg">
            Everything you need to know before starting your interior design journey with us.
          </p>
        </header>
        <HomeAccordion items={faqs} />
      </div>
    </section>
  );
}
