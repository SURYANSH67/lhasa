'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Pause, Play } from 'lucide-react';
import { IntroVisible } from '../layout/SiteChrome';
import styles from './WorkTour.module.css';

export function WorkTour() {
  const film = useRef<HTMLVideoElement>(null);
  const pausedByVisitor = useRef(false);
  const [showCaption, setShowCaption] = useState(false);
  const [frameReady, setFrameReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const introVisible = useContext(IntroVisible);

  useEffect(() => {
    if (introVisible) return;
    const video = film.current!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    function sync() {
      setShowCaption(inView && !document.hidden);
      if (!inView || document.hidden || motion.matches || pausedByVisitor.current) {
        video.pause();
      } else {
        video.play().catch(() => setPlaying(false));
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.5;
      sync();
    }, { threshold: 0.5 });
    observer.observe(video);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      video.pause();
    };
  }, [introVisible]);

  return (
    <section id="work-tour" className={styles.tour} aria-label="Lhasa Interiors work tour">
      <div className={`site-width ${styles.frame}`}>
        <video
          ref={film}
          src="/lhasa-work-tour.mp4"
          aria-label="Tour of Lhasa Interiors projects"
          preload="none"
          muted playsInline loop disablePictureInPicture disableRemotePlayback
          onTimeUpdate={({ currentTarget: video }) => {
            // Cover the loop boundary with the opening frame, too.
            const ready = video.readyState >= 2 && video.currentTime > 0 && video.duration - video.currentTime > .55;
            if (ready !== frameReady) setFrameReady(ready);
          }}
          onError={() => setFrameReady(false)}
          onPlaying={({ currentTarget: video }) => {
            setPlaying(true);
            if (!frameReady) {
              video.requestVideoFrameCallback?.((_, frame) => {
                if (frame.mediaTime < video.duration - .55) setFrameReady(true);
              });
            }
          }}
          onPause={() => setPlaying(false)}
        />
        <Image
          src="/lhasa-work-tour-start.webp"
          alt=""
          width={1280}
          height={720}
          loading="eager"
          unoptimized
          className={styles.opening}
          data-ready={frameReady}
        />
        <div className={styles.actions} data-visible={showCaption}>
          <div className={styles.caption}>
            <p>Inside Lhasa Interiors</p>
            <h2>A Walk Through Our Work.</h2>
          </div>
          <button
            type="button"
            aria-label={playing ? 'Pause tour' : 'Play tour'}
            onClick={() => {
              const video = film.current!;
              pausedByVisitor.current = !video.paused;
              if (video.paused) video.play().catch(() => setPlaying(false));
              else video.pause();
            }}
          >
            {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          </button>
        </div>
      </div>
    </section>
  );
}
