import { HomeAccordion } from './HomeAccordion';
import { homeStyles as styles } from './HomeSections';

const faqs = [
  {
    q: 'Where do you take interior design projects?',
    a: 'We work on site in Noida, Greater Noida, Delhi, Gurugram, Ghaziabad and Faridabad. Our Greater Noida West studio also offers online space planning and 3D visualisation worldwide.',
  },
  {
    q: 'How is a project estimate prepared?',
    a: 'The online estimator uses your location, floor area, room types and finish choices to estimate costs for each room. We review your requirements and site measurements before preparing a final proposal.',
  },
  {
    q: 'What is your typical project timeline?',
    a: 'Modular kitchens and wardrobes typically take 3 to 4 weeks. A full home interior typically takes 6 to 10 weeks, depending on structural changes and custom work.',
  },
  {
    q: 'Do you incorporate Vastu Shastra principles?',
    a: 'Yes. If you’d like Vastu guidance, we can review room orientation, kitchen placement and the main entrance with you while planning the layout.',
  },
  {
    q: 'What is the 146-point quality assurance check?',
    a: 'Before handover, our team inspects details including cabinetry, hinges, stone edges, moisture barriers, electrical work and surface finishes.',
  },
  {
    q: 'Where can I review payment milestones and warranty terms?',
    a: 'Look for payment milestones, exclusions and applicable warranties in your project proposal. Ask the studio to confirm coverage for the products and materials you select before approving the quote.',
  },
];
export function FaqSection() {
  return (
    <section className={styles.section} aria-labelledby="faq-heading">
      <div className="site-width max-w-[880px]">
        <h2 id="faq-heading" className={styles.heading + ' mb-10 text-center'}>
          Everything You Need <em>to Know.</em>
        </h2>
        <HomeAccordion items={faqs} />
      </div>
    </section>
  );
}
