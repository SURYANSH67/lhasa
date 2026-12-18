'use client';

import React from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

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

export function Testimonial() {
  const section = React.useRef<HTMLElement>(null);
  const [place, setPlace] = React.useState<PlaceReviews>();
  const [index, select] = React.useState(0);
  React.useEffect(() => {
    if (!section.current || !window.IntersectionObserver) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        fetch('/api/google-reviews', { signal: controller.signal })
          .then((response) => (response.ok ? response.json() : undefined))
          .then((data) => {
            if (data?.reviews?.length) setPlace(data);
          })
          .catch(() => undefined);
      },
      { rootMargin: '240px' },
    );
    observer.observe(section.current);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, []);
  const [paused, setPaused] = React.useState(false);
  const [hovering, setHovering] = React.useState(false);
  const count = place?.reviews.length ?? 0;
  React.useEffect(() => {
    if (paused || hovering || count < 2) return;
    const timer = window.setTimeout(() => select((index + 1) % count), 4000);
    return () => window.clearTimeout(timer);
  }, [count, index, paused, hovering]);

  const slides = place?.reviews ?? [undefined];
  const arrow =
    'grid h-11 w-11 place-items-center rounded-full border border-[#601660]/40 bg-white/60 transition-colors hover:bg-white/80';
  return (
    <section
      ref={section}
      className="relative isolate overflow-hidden bg-[#ead8ca] px-4 pt-12 pb-20 text-[#301937] sm:py-16 lg:py-[clamp(4rem,6.25vw,8rem)]"
      aria-labelledby="testimonial-heading"
    >
      <img
        src="/client-voices.png"
        loading="lazy"
        alt=""
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[72%_center] sm:object-[60%_center] lg:object-[center_65%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_18%,rgba(255,245,236,.82),rgba(255,240,228,.36)_42%,transparent_76%)]"
      />
      <div className="mx-auto max-w-[960px] sm:w-[90%] lg:w-[72vw] xl:w-[68vw]">
        <div className="mb-8 text-center lg:mb-11">
          <p className="flex items-center justify-center gap-5 text-xs font-semibold uppercase tracking-[.24em] text-[#601660] before:h-px before:w-[16%] before:bg-current before:opacity-30 after:h-px after:w-[16%] after:bg-current after:opacity-30 sm:text-sm">
            Client Voices
          </p>
          <h2
            id="testimonial-heading"
            className="mt-3 text-balance font-normal leading-tight tracking-tight text-[clamp(1.75rem,7.6vw,2.5rem)] lg:text-[clamp(2.5rem,3.5vw,3.4rem)]"
            style={{ fontFamily: 'Georgia, serif' }}
          >
            Trusted across <em className="whitespace-nowrap text-[#601660]">Delhi NCR.</em>
          </h2>
        </div>
        <div
          className="grid rounded-[20px] border border-white/55 bg-[#fff8f7]/85 sm:bg-[#fff8f7]/75 px-5 py-6 shadow-[0_16px_42px_-20px_rgba(58,28,37,.4)] backdrop-blur-xl sm:px-10 sm:py-8"
          onPointerEnter={(e) => setHovering(e.pointerType === 'mouse')}
          onPointerLeave={() => setHovering(false)}
          onFocusCapture={(e) => {
            if (e.target.matches(':focus-visible')) setPaused(true);
          }}
        >
          {slides.map((review, n) => {
            const author = review?.authorAttribution;
            return (
              <article
                key={review?.name ?? 'client'}
                aria-hidden={index !== n}
                className={`col-start-1 row-start-1 flex min-w-0 flex-col ${index === n ? 'opacity-100' : 'invisible opacity-0'}`}
              >
                <div className="flex items-center gap-3 border-b border-[#52234c]/15 pb-4 sm:gap-5">
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-[#e8d7dd] font-medium sm:h-14 sm:w-14">
                    {author?.displayName
                      ?.split(' ')
                      .slice(0, 2)
                      .map((word) => word[0])
                      .join('') || testimonial.initials}
                    {author?.photoUri && (
                      <img
                        src={author.photoUri}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                  </span>
                  <div className="min-w-0">
                    <a
                      href={author?.uri || place?.googleMapsUri}
                      className="break-words font-semibold sm:text-lg"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {author?.displayName || testimonial.author}
                    </a>
                    <p className="mt-1 text-xs text-[#49374e] sm:text-sm">
                      {review
                        ? `${review.rating} ★  ·  ${review.relativePublishTimeDescription}`
                        : testimonial.context}
                    </p>
                  </div>
                  {review && (
                    <span className="ml-auto hidden shrink-0 self-start rounded-full bg-[#610d69]/10 px-3 py-1 text-xs font-medium sm:block">
                      Most relevant
                    </span>
                  )}
                </div>
                <blockquote className="my-5 line-clamp-6 sm:line-clamp-4 whitespace-normal break-words text-[15px] leading-relaxed sm:text-[17px]">
                  {review ? review.text?.text : testimonial.quote}
                </blockquote>
                <a
                  className="mt-auto inline-flex items-center gap-1 self-start text-sm underline underline-offset-2"
                  href={review?.googleMapsUri || mapsReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {review ? 'View on Google Maps' : 'Read our reviews on Google Maps'}{' '}
                  <ArrowUpRight size={15} />
                </a>
              </article>
            );
          })}
          {place?.attributions?.map((a) => (
            <a key={a.provider} className="mt-2 text-xs" href={a.providerUri}>
              {a.provider}
            </a>
          ))}
        </div>
        {count > 1 && (
          <div className="relative mt-5 flex items-center justify-center gap-1 sm:gap-3 text-[#521557]">
            <button
              type="button"
              className={arrow}
              aria-label="Previous review"
              onClick={() => select((index + count - 1) % count)}
            >
              <ChevronLeft size={21} />
            </button>
            <div className="flex rounded-full bg-white/55 px-1 backdrop-blur-md">
              {slides.map((r, n) => (
                <button
                  key={r?.name}
                  type="button"
                  aria-label={`Show review ${n + 1} of ${count}`}
                  aria-current={index === n || undefined}
                  className="grid h-10 w-6 place-items-center"
                  onClick={() => select(n)}
                >
                  <span className={`h-2 w-2 rounded-full bg-current ${n === index ? '' : 'opacity-30'}`} />
                </button>
              ))}
            </div>
            <button
              type="button"
              className={arrow}
              aria-label="Next review"
              onClick={() => select((index + 1) % count)}
            >
              <ChevronRight size={21} />
            </button>
            <button
              type="button"
              aria-label={paused ? 'Resume reviews' : 'Pause reviews'}
              className="absolute right-0 grid h-9 w-9 place-items-center rounded-full bg-white/60 opacity-0 focus-visible:opacity-100 hover:opacity-100"
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
