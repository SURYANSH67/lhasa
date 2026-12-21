'use client';

import React from 'react';

interface VerifiedHighlight {
  quote: string;
  author: string;
  context: string;
  sourceLabel: string;
  initials: string;
}

const testimonial: VerifiedHighlight = {
  quote:
    'Lhasa Interiors delivered outstanding results for my Noida home renovation. Their design team is incredibly talented. If you need expert interior design in Gurgaon, Noida, or anywhere in Delhi NCR, look no further than Lhasa Interiors!',
  author: 'Vishal Singh',
  context: 'Home Renovation · Noida, Delhi NCR',
  sourceLabel: 'Client review published by Lhasa Interiors',
  initials: 'VS',
};

interface PlaceReviews {
  rating: number;
  userRatingCount: number;
  googleMapsUri: string;
  attributions?: { provider: string; providerUri?: string }[];
  reviews: {
    name: string;
    rating: number;
    text?: { text: string };
    relativePublishTimeDescription: string;
    googleMapsUri?: string;
    authorAttribution: { displayName: string; uri?: string; photoUri?: string };
  }[];
}

const mapsReviews =
  'https://www.google.com/maps/place/Lhasa+Interiors/@28.5906892,77.432546,17z/data=!4m8!3m7!1s0x390cef356222e805:0x25ba124354059f55!8m2!3d28.5906845!4d77.4351263!9m1!1b1!16s%2Fg%2F11vzsg59_r';

function ReviewText({ text, pause }: { text: string; pause: (expanded: boolean) => void }) {
  const ref = React.useRef<HTMLQuoteElement>(null);
  const [expanded, setExpanded] = React.useState(false);
  const [long, setLong] = React.useState(false);
  React.useEffect(() => {
    const element = ref.current;
    if (!element || expanded) return;
    const observer = new ResizeObserver(() => setLong(element.scrollHeight > element.clientHeight + 1));
    observer.observe(element);
    return () => observer.disconnect();
  }, [expanded, text]);
  return (
    <div className="w-full">
      <blockquote
        ref={ref}
        className={`whitespace-pre-line break-words text-base leading-[1.7] text-[#453447] sm:text-[17px] ${expanded ? '' : 'line-clamp-5'}`}
      >
        {text}
      </blockquote>
      {long && (
        <button
          type="button"
          className="mt-2 text-sm underline underline-offset-4"
          aria-expanded={expanded}
          onClick={() => {
            pause(!expanded);
            setExpanded(!expanded);
          }}
        >
          {expanded ? 'Show less' : 'Read full review'}
        </button>
      )}
    </div>
  );
}

export function Testimonial() {
  const [place, setPlace] = React.useState<PlaceReviews>();
  const [index, select] = React.useState(0);
  React.useEffect(() => {
    const controller = new AbortController();
    fetch('/api/google-reviews', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : undefined))
      .then((data) => {
        if (data?.reviews?.length) {
          setPlace(data);
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setReduced(true);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  const [reduced, setReduced] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const [hovering, setHovering] = React.useState(false);
  const count = place?.reviews.length ?? 0;
  React.useEffect(() => {
    if (reduced || focused || paused || hovering || count < 2) return;
    const timer = window.setTimeout(() => select((index + 1) % count), 3500);
    return () => window.clearTimeout(timer);
  }, [count, index, reduced, focused, paused, hovering]);

  const reviews = place?.reviews ?? [];
  const visibleReviews = reduced ? reviews : reviews.slice(0, 3).map((_, offset) => reviews[(index + offset) % count]);
  return (
    <section id="testimonials" aria-labelledby="testimonial-heading"
      className="scroll-mt-20 bg-cover bg-center text-[#fff4e8]"
      style={{ backgroundImage: 'linear-gradient(rgba(25,19,18,.68),rgba(28,19,17,.54)),url(/client-voices.webp)' }}>
      <div className="grid lg:grid-cols-[24%_1fr]">
        <div className="flex flex-col justify-center bg-[#201b19]/75 px-[3vw] py-9 text-center lg:min-h-[clamp(600px,53vw,800px)] lg:pb-36 lg:pt-12 lg:text-left">
          <img loading="lazy" decoding="async" src="/lhasa-interiors-logo-light.png" alt="Lhasa Interiors" className="mx-auto mb-7 hidden size-24 object-contain lg:block"/>
          <p className="text-xs uppercase tracking-[.26em] text-[#eed2af] lg:border-t lg:border-white/25 lg:pt-8">Client voices</p>
          <h2 id="testimonial-heading" className="mt-4 text-[clamp(2.1rem,3.7vw,4.75rem)] font-normal leading-[1.08] tracking-tight text-[#fff4e8]">What Our Clients Say</h2>
          <a href={place?.googleMapsUri || mapsReviews} target="_blank" rel="noopener noreferrer"
            className="mt-5 block text-[#efd4b4] hover:underline lg:mt-8">
            {place ? <>
              <span className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                <span className="text-5xl">{place.rating}</span>
                <span className="text-sm"><span aria-hidden="true" className="block tracking-widest">{'★'.repeat(Math.round(place.rating))}</span>Average rating</span>
              </span>
              <span className="mt-3 block border-t border-white/25 pt-3 text-sm">Based on {place.userRatingCount.toLocaleString('en-IN')} Google reviews ↗</span>
            </> : 'Read reviews on Google Maps ↗'}
          </a>
        </div>
        <div className="mx-auto w-full min-w-0 max-w-7xl self-center px-[3vw] py-12">
        <div
          className={`grid grid-cols-1 gap-4 text-left text-[#291e20] ${count > 1 ? 'sm:grid-cols-2' : ''} ${count > 2 ? 'xl:grid-cols-3' : ''}`}
          onFocus={() => setFocused(true)}
          onBlur={event => setFocused(event.currentTarget.contains(event.relatedTarget))}
          onPointerEnter={(e) => setHovering(e.pointerType === 'mouse')}
          onPointerLeave={() => setHovering(false)}
        >
          {visibleReviews.length ? (
            visibleReviews.map((review, n) => {
              const author = review.authorAttribution;
              return (
                <article
                  key={review.name + n}
                  className={`relative min-w-0 rounded-[20px] bg-[#fff8f1]/95 px-5 py-7 shadow-xl xl:px-[1.7vw] ${reduced ? '' : n === 2 ? 'hidden xl:block' : n === 1 ? 'hidden sm:block' : ''} ${count === 1 ? 'col-span-full mx-auto max-w-xl' : ''}`}
                >
                  <div
                    aria-hidden="true"
                    className="absolute right-5 top-3 text-5xl leading-none text-[#762531]"
                  >
                    ”
                  </div>
                  <div className="mb-5 flex items-center gap-3 pr-6 [overflow-wrap:anywhere]">
                    <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[#eee2eb] text-lg font-semibold text-[#53164f]">
                      {author.displayName
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')}
                      {author.photoUri && (
                        <img
                          decoding="async"
                          src={author.photoUri}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={(event) => {
                            event.currentTarget.hidden = true;
                          }}
                          className="absolute inset-0 size-full rounded-full object-cover"
                        />
                      )}
                    </span>
                    <div>
                      <a
                        href={author.uri || place?.googleMapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold"
                      >
                        {author.displayName}
                      </a>
                      <p className="mt-1 text-xs text-dark-walnut/80">Google Review</p>
                    </div>
                  </div>
                  <span aria-hidden="true" className="mb-4 text-lg tracking-[.12em] text-[#762531] block">
                    {'★'.repeat(review.rating)}
                  </span>
                  <ReviewText text={review.text?.text || 'Shared a review of Lhasa Interiors.'} pause={setPaused}/>
                </article>
              );
            })
          ) : (
            <article className="col-span-full mx-auto flex min-h-64 max-w-xl flex-col items-center justify-center rounded-2xl border border-[#e8ddd7] bg-[#fff8f1]/95 p-8 text-center shadow-sm">
              <span className="text-2xl text-[#53164f]">★★★★★</span>
              <blockquote className="mt-4 text-base leading-relaxed">{testimonial.quote}</blockquote>
              <p className="mt-4 font-semibold">{testimonial.author}</p>
              <p className="text-sm text-dark-walnut/60">{testimonial.context}</p>
              <a className="mt-4 underline" href={mapsReviews} target="_blank" rel="noopener noreferrer">
                Read client reviews on Google Maps ↗
              </a>
            </article>
          )}
        </div>
        </div>
      </div>
    </section>
  );
}
