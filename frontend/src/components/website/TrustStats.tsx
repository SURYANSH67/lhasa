import { AnimatedStat } from './AnimatedStat';
import { trustStats } from './trustStatsData';
import styles from './TrustStats.module.css';

export function TrustStats() {
  return (
    <section id="studio-stats" aria-label="Lhasa Interiors studio credentials" className={styles.strip}>
      <dl className={`site-width ${styles.grid}`}>
        {trustStats.map(({ value, label }) => (
          <div key={label}>
            <dt>{label === 'Customer Satisfaction' ? 'Client Satisfaction' : label}</dt>
            <dd><AnimatedStat value={value} duration={1200} /></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
