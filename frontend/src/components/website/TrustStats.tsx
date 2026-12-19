const metrics = [
  ['12+', 'Years of Experience'],
  ['2,000+', 'Happy Homes'],
  ['146', 'Quality Checks'],
  ['End-to-End', 'Design & Execution'],
];

export function TrustStats() {
  return (
    <section
      aria-label="Lhasa Interiors studio credentials"
      className="border-y border-sand-beige bg-warm-ivory"
    >
      <dl className="site-width grid w-full grid-cols-2 items-center gap-x-3 gap-y-7 px-4 py-8 text-center sm:gap-x-6 sm:py-10 md:grid-cols-4 lg:py-[calc(var(--section-space)*0.38)]">
        {metrics.map(([value, label]) => (
          <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-1.5">
            <dt className="mx-auto max-w-[13ch] text-balance text-[11px] leading-snug text-dark-walnut/75 sm:max-w-none sm:text-sm">{label}</dt>
            <dd className="text-[clamp(1.2rem,2.5vw,2.5rem)] font-medium leading-tight tracking-[-0.04em] text-coffee-brown">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
