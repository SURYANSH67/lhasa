'use client';

import { Maximize2, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function HeroFilm() {
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = film.current!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (motion.matches) video.pause();
      else video.play().catch(() => setPlaying(false));
    };
    const controls = () => { video.controls = document.fullscreenElement === video; };
    document.addEventListener('fullscreenchange', controls);
    sync();
    motion.addEventListener('change', sync);
    return () => {
      document.removeEventListener('fullscreenchange', controls);
      motion.removeEventListener('change', sync);
    };
  }, []);

  return (
    <div className="home-hero__media">
      <video
        ref={film}
        className="home-hero__image absolute inset-0 h-full w-full"
        poster="/living-walkthrough.webp"
        src="/living-walkthrough.mp4"
        aria-label="Walkthrough of an open-plan living room with garden windows and a cream sectional"
        muted loop playsInline preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      {!failed && (
        <div className="absolute right-4 top-4 z-10 flex rounded-full bg-black/55 text-white backdrop-blur-sm sm:right-6 sm:top-6">
        <button
          type="button"
          aria-label={playing ? 'Pause interior video' : 'Play interior video'}
          className="grid size-11 place-items-center rounded-full transition-colors hover:bg-coffee-brown focus-visible:outline-white"
          onClick={() => {
            const video = film.current!;
            if (video.paused) video.play().catch(() => setPlaying(false));
            else video.pause();
          }}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <button
          type="button"
          aria-label="View living room full screen"
          className="grid size-11 place-items-center rounded-full hover:bg-coffee-brown focus-visible:outline-white"
          onClick={() => {
            const video = film.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
            if (video.requestFullscreen && document.fullscreenEnabled) {
              video.requestFullscreen().catch(() => video.webkitEnterFullscreen?.());
            } else video.webkitEnterFullscreen?.();
          }}
        >
          <Maximize2 size={16} />
        </button>
        </div>
      )}
    </div>
  );
}
