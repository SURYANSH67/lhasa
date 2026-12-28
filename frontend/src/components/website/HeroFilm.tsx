'use client';

import Image from 'next/image';
import { useContext, useEffect, useRef, useState } from 'react';
import { IntroVisible } from '../layout/SiteChrome';

// The sofa starts taking shape just before the two-second mark.
const titleCue = 1.75;

export function HeroFilm() {
  const film = useRef<HTMLVideoElement>(null);
  const introVisible = useContext(IntroVisible);
  const [frameReady, setFrameReady] = useState(false);
  const [titleReady, setTitleReady] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (introVisible || finished) return;
    const video = film.current!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function finish() {
      video.pause();
      setFinished(true);
    }
    // The video itself resizes on mobile. Track the whole hero instead.
    const observer = new IntersectionObserver(([entry]) => {
      if (motion.matches || (!entry.isIntersecting && entry.boundingClientRect.top < 0)) {
        finish();
      } else if (entry.isIntersecting) {
        video.play().catch(error => {
          if (error.name !== 'AbortError') finish();
        });
      }
    });
    observer.observe(video.parentElement!);
    motion.addEventListener('change', finish);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', finish);
    };
  }, [introVisible, finished]);

  return (
    <div className="home-hero__media" data-reveal={titleReady || finished}>
      <video
        ref={film}
        className="home-hero__image absolute inset-0 h-full w-full"
        src="/hero-transformation.mp4"
        aria-label="An empty room becomes a furnished living room with a cream sofa and plum cushions"
        muted playsInline preload="auto"
        disablePictureInPicture
        onTimeUpdate={({ currentTarget }) => {
          if (!frameReady && currentTarget.currentTime > 0 && currentTarget.readyState >= 2) {
            setFrameReady(true);
          }
          setTitleReady(currentTarget.currentTime >= titleCue);
        }}
        onEnded={() => setFinished(true)}
        onError={() => setFinished(true)}
      />
      {/* Keep the opening frame painted while the browser starts its video layer. */}
      <Image
        src="/hero-transformation-start.webp"
        alt=""
        width={1280}
        height={720}
        unoptimized
        preload
        data-ready={frameReady || finished}
        className="home-hero__image home-hero__still absolute inset-0 h-full w-full pointer-events-none"
      />
      <Image
        src="/hero-transformation.webp"
        alt=""
        width={1280}
        height={720}
        unoptimized
        loading="eager"
        data-ready={!finished}
        className="home-hero__image home-hero__still absolute inset-0 h-full w-full pointer-events-none"
      />
    </div>
  );
}
