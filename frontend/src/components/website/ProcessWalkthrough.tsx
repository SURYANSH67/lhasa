import s from './ProcessWalkthrough.module.css';

const stages = [
  ['Consultation', 'Tell us about your space, style and budget.'],
  ['Your priorities', 'We map how you use each room.'],
  ['Design', 'Review layouts, colours and 3D views.'],
  ['Quotation', 'See the costs and work schedule.'],
  ['Materials', 'Choose finishes, fabrics and fittings.'],
  ['Execution', 'We coordinate trades and check the work.'],
  ['Handover', 'Walk through the finished space with us.'],
];

export function ProcessWalkthrough() {
  return (
    <section id="process" className={s.section} aria-labelledby="process-heading">
      <div className="site-width">
        <h2 id="process-heading">Our <em>process</em></h2>
        <ol className={s.steps}>
          {stages.map(([title, detail], index) => (
            <li key={title}>
              <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
