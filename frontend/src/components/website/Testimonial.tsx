'use client';

import React from 'react';
import styles from './HomeSections.module.css';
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

function ReviewText({ text, pause }: { text: string; pause: () => void }) {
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
        className={`whitespace-pre-line break-words text-base leading-[1.7] text-[#453447] sm:text-[clamp(17px,1.25vw,20px)] ${expanded ? '' : 'line-clamp-4'}`}
      >
        {text}
      </blockquote>
      {long && (
        <button
          type="button"
          className="mt-2 text-sm underline underline-offset-4"
          aria-expanded={expanded}
          onClick={() => {
            pause();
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
  const section = React.useRef<HTMLElement>(null);
  const [place, setPlace] = React.useState<PlaceReviews>();
  const [index, select] = React.useState(0);
  React.useEffect(() => {
    const controller = new AbortController();
    fetch('/api/google-reviews', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : undefined))
      .then((data) => {
        if (data?.reviews?.length) {
          setPlace(data);
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  const [paused, setPaused] = React.useState(false);
  const [hovering, setHovering] = React.useState(false);
  const count = place?.reviews.length ?? 0;
  React.useEffect(() => {
    if (paused || hovering || count < 2) return;
    const timer = window.setTimeout(() => select((index + 1) % count), 4000);
    return () => window.clearTimeout(timer);
  }, [count, index, paused, hovering]);

  const reviews = place?.reviews ?? [];
  const visibleReviews = reviews.length
    ? [0, 1, 2].map((offset) => reviews[(index + offset) % reviews.length])
    : [];
  const arrow =
    'grid size-11 place-items-center rounded-full border border-coffee-brown/30 text-coffee-brown hover:bg-white/80';
  return (
    <section
      ref={section}
      className="scroll-mt-20 bg-[radial-gradient(ellipse_28%_40%_at_0%_0%,rgba(116,69,106,.13),transparent_72%),radial-gradient(ellipse_30%_35%_at_100%_100%,rgba(116,69,106,.11),transparent_72%),#faf6f2] text-dark-walnut"
      aria-labelledby="testimonial-heading"
    >
      <div className="site-width py-14 sm:py-20">
        <div className="mx-auto max-w-[820px] text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[.22em] text-coffee-brown before:mr-5 before:inline-block before:h-px before:w-12 before:align-middle before:bg-coffee-brown/40 after:ml-5 after:inline-block after:h-px after:w-12 after:align-middle after:bg-coffee-brown/40">
            ✦ &nbsp; Client voices
          </p>
          <h2
            id="testimonial-heading"
            className="text-[clamp(2rem,3.45vw,4rem)] font-medium leading-[1.12] tracking-[-.055em]"
          >
            Trusted across <em className="text-coffee-brown">Delhi NCR.</em>
          </h2>
          <p className="mt-3 text-base text-dark-walnut/65 sm:text-lg">
            Real stories from our Google reviews.
          </p>
          {place && (
            <a
              href={mapsReviews}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex gap-2 text-sm font-medium text-coffee-brown hover:underline"
            >
              Google · {place.rating} ★ · {place.userRatingCount.toLocaleString('en-IN')} reviews ↗
            </a>
          )}
        </div>
        <div
          className="mt-10 grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3"
          onPointerEnter={(e) => setHovering(e.pointerType === 'mouse')}
          onPointerLeave={() => setHovering(false)}
        >
          {visibleReviews.length ? (
            visibleReviews.map((review, n) => {
              const author = review.authorAttribution;
              return (
                <article
                  key={review.name + n}
                  className="relative flex min-h-[290px] flex-col rounded-2xl border border-[#eaded8] bg-white/65 p-6 text-left shadow-[0_16px_45px_-38px_rgba(60,25,55,.32)] sm:p-7"
                >
                  <div
                    aria-hidden="true"
                    className="absolute right-5 top-3 text-5xl leading-none text-[#ead9de]"
                  >
                    “
                  </div>
                  <div className="mb-5 flex items-center gap-4">
                    <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[#eee2eb] text-lg font-semibold text-[#53164f]">
                      {author.displayName
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')}
                      {author.photoUri && (
                        <img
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
                      <p className="mt-1 text-xs text-dark-walnut/55">Google Review</p>
                    </div>
                  </div>
                  <span aria-hidden="true" className="mb-4 text-lg tracking-[.12em] text-[#53164f]">
                    {'★'.repeat(review.rating)}
                  </span>
                  <blockquote className="line-clamp-5 text-sm leading-relaxed text-dark-walnut/85">
                    {review.text?.text || 'Shared a review of Lhasa Interiors.'}
                  </blockquote>
                </article>
              );
            })
          ) : (
            <article className="mx-auto flex min-h-64 max-w-xl flex-col items-center justify-center rounded-2xl border border-[#e8ddd7] bg-white/80 p-8 text-center shadow-sm">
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
        {reviews.length > 1 && (
          <div className="mt-8 flex justify-center gap-3">
            <button
              type="button"
              className={arrow}
              aria-label="Previous review"
              onClick={() => select((index + reviews.length - 1) % reviews.length)}
            >
              <ChevronLeft />
            </button>
            <span className="self-center text-sm text-dark-walnut/60">
              {index + 1}–{Math.min(index + 3, reviews.length)} of {reviews.length}
            </span>
            <button
              type="button"
              className={arrow}
              aria-label="Next review"
              onClick={() => select((index + 1) % reviews.length)}
            >
              <ChevronRight />
            </button>
            <button
              type="button"
              className={arrow}
              aria-label={paused ? 'Resume reviews' : 'Pause reviews'}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
