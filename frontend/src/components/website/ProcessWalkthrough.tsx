import { homeStyles as styles } from './HomeSections';

const stages = [
  ['Discovery & consultation', 'Tell us about your space, budget and timing.'],
  ['Your requirements', 'We map out how you use each room and what needs to change.'],
  ['Concept & design', 'Compare layouts, colours and 3D views.'],
  ['Planning & quotation', 'Review the room-by-room costs and work schedule.'],
  ['Material selection', 'Choose finishes, fittings and fabrics from samples.'],
  ['Execution & supervision', 'Our team coordinates trades and checks work on site.'],
  ['Final handover', 'Walk through each room with us and review the finishing details.'],
];

export function ProcessWalkthrough() {
  return (
    <section id="process" className={`${styles.section} bg-lhasa-sand/50`} aria-labelledby="process-heading">
      <div className="site-width">
        <p className={styles.kicker}>Our process</p>
        <h2 id="process-heading" className={styles.heading}>
          From first conversation <em>to handover.</em>
        </h2>
        <ol className="mt-10 xl:mt-16 xl:grid xl:grid-cols-7">
          {stages.map(([title, detail], i) => (
            <li
              key={title}
              className="relative grid grid-cols-[3.6rem_1fr] gap-4 pb-7 last:pb-0 xl:block xl:pb-0"
            >
              <span aria-hidden className="text-3xl font-medium tracking-tight text-coffee-brown xl:text-4xl">
                0{i + 1}
              </span>
              <div
                aria-hidden
                className="absolute bottom-0 left-4 top-10 w-px bg-natural-wood/60 max-xl:bottom-1 xl:relative xl:inset-auto xl:my-6 xl:h-px xl:w-full"
              >
                <span className="absolute -left-[3px] size-[7px] rounded-full bg-coffee-brown xl:-top-[3px] xl:left-0" />
              </div>
              <div className="xl:pr-5">
                <h3 className="text-lg font-medium leading-snug xl:min-h-[2.75em] xl:text-base">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-dark-walnut/75 xl:mt-3">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
