import { AnimatedStat } from './AnimatedStat';
import { trustStats } from './trustStatsData';

export function TrustStats() {
  return (
    <section aria-label="Lhasa Interiors studio credentials" className="border-y border-sand-beige bg-warm-ivory">
      <dl className="site-width grid grid-cols-2 gap-x-3 gap-y-7 py-8 text-center sm:gap-x-6 sm:py-10 md:grid-cols-4 lg:py-[calc(var(--section-space)*0.38)]">
        {trustStats.map(({ value, label }) => (
          <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-1.5">
            <dt className="text-balance text-xs leading-snug text-dark-walnut/75 sm:text-sm">
              {label === 'Years of Experience' ? 'Years of Experience · Est. 2009' : label}
            </dt>
            <dd className="text-[clamp(1.125rem,2.1vw,2.125rem)] font-medium leading-tight tracking-[-0.04em] text-coffee-brown">
              <AnimatedStat value={value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
