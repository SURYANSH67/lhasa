'use client';

import Image from 'next/image';
import React from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, X } from 'lucide-react';
import styles from './Testimonial.module.css';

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
  const [place, setPlace] = React.useState<PlaceReviews>();
  const [index, select] = React.useState(0);
  React.useEffect(() => {
    const controller = new AbortController();
    fetch('/api/google-reviews', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : undefined))
      .then((data) => {
        if (data?.reviews?.length) {
          setPlace(data);

        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  const [columns, setColumns] = React.useState(1);
  const [detail, setDetail] = React.useState<PlaceReviews['reviews'][number]>();
  const dialog = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    function resize() {
      setColumns(window.innerWidth >= 1200 ? 3 : window.innerWidth >= 700 ? 2 : 1);
    }
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const reviews = place?.reviews ?? [];
  const pages = Math.max(1, reviews.length - columns + 1);
  const start = Math.min(index, pages - 1);
  const visible = reviews.slice(start, start + columns);
  const maps = place?.googleMapsUri || mapsReviews;

  return (
    <section id="testimonials" aria-labelledby="testimonial-heading" className={styles.voices}>
      <div className="site-width !w-full !max-w-none">
        <div className={styles.layout}>
          <div className={styles.intro}>
            <Image className={styles.logo} src="/lhasa-interiors-logo.png" width={112} height={112} alt="Lhasa Interiors" />
            <div>
              <p className={styles.label}>Client voices</p>
              <h2 id="testimonial-heading">What Our <span>Clients Say</span></h2>
            </div>
            <a href={maps} target="_blank" rel="noopener noreferrer" className={styles.rating}>
              {place && <div className={styles.score}>
                <strong>{place.rating}<span className="sr-only"> out of 5</span></strong>
                <div><span className={styles.stars} aria-hidden>{'★'.repeat(Math.round(place.rating))}</span>Average rating</div>
              </div>}
              <span className={styles.source}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.09-1.92 3.27-4.75 3.27-8.1Z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
                <path fill="#FBBC05" d="M5.84 14.1a6.64 6.64 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88Z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.82 6.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38Z" />
              </svg>
              {place ? place.userRatingCount.toLocaleString('en-IN') + ' Google reviews' : 'Read reviews on Google Maps'}
              <ArrowUpRight size={16} aria-hidden />
              </span>
            </a>
          </div>
          <div className={styles.gallery}>
            <div className={styles.cards} aria-live="polite">
              {visible.map(review => {
                const author = review.authorAttribution;
                return (
                  <article className={styles.card} key={review.name}>
                    <div className={styles.author}>
                      <span className={styles.avatar} aria-hidden>
                        {author.displayName.split(' ').slice(0, 2).map(word => word[0]).join('')}
                        {author.photoUri && <img src={author.photoUri} alt="" referrerPolicy="no-referrer"
                          onError={event => { event.currentTarget.hidden = true; }} className="absolute inset-0 size-full object-cover" />}
                      </span>
                      <div>
                        <a href={author.uri || maps} target="_blank" rel="noopener noreferrer">{author.displayName}</a>
                        <p>Google review</p>
                      </div>
                    </div>
                    <span className={styles.stars} role="img" aria-label={review.rating + ' out of 5 stars'}>{'★'.repeat(review.rating)}</span>
                    <blockquote>{review.text?.text || 'Shared a rating on Google.'}</blockquote>
                    <button className={styles.link} aria-haspopup="dialog" aria-label={'Read full review by ' + author.displayName} onClick={() => {
                      setDetail(review);
                      dialog.current?.showModal();
                    }}>Read full review <ArrowUpRight size={16} aria-hidden /></button>
                  </article>
                );
              })}
              {!visible.length && <article className={styles.card}>
                <p className="font-semibold">{testimonial.author}</p>
                <p className="mb-5 text-sm">{testimonial.context}</p>
                <p>“{testimonial.quote}”</p>
              </article>}
            </div>
            {pages > 1 && <div className={styles.controls}>
                <button className={styles.arrow} aria-label="Previous reviews" onClick={() => select((start + pages - 1) % pages)}><ChevronLeft /></button>
              <div className="flex flex-wrap">
                {Array.from({ length: pages }, (_, n) => (
                  <button key={n} aria-label={'Show reviews starting at ' + (n + 1)} aria-current={n === start ? 'true' : undefined}
                    className={styles.dot} onClick={() => select(n)} />
                ))}
              </div>
                <button className={styles.arrow} aria-label="Next reviews" onClick={() => select((start + 1) % pages)}><ChevronRight /></button>
            </div>}
          </div>
        </div>
      </div>
      <dialog ref={dialog} aria-labelledby="review-title" className={styles.detail} data-lenis-prevent="">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 id="review-title" className="text-xl">{detail?.authorAttribution.displayName}</h3>
          <button aria-label="Close review" className="p-2" onClick={() => dialog.current?.close()}><X /></button>
        </div>
        <p className="whitespace-pre-line">{detail?.text?.text || 'Shared a rating on Google.'}</p>
        <a className={styles.link} href={detail?.googleMapsUri || maps} target="_blank" rel="noopener noreferrer">View on Google Maps <ArrowUpRight size={16} aria-hidden /></a>
      </dialog>
    </section>
  );
}
