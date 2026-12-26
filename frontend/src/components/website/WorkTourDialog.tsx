'use client';

import { useRef, useState } from 'react';
import { ArrowUp, Pause, Play } from 'lucide-react';
import { useLenis } from 'lenis/react';
import styles from './WorkTourDialog.module.css';

export function WorkTourDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const wheel = useRef({ distance: 0, time: 0 });
  const [leaving, setLeaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const lenis = useLenis();

  function openTour() {
    wheel.current = { distance: 0, time: 0 };
    swipe.current = null;
    setPlaying(false);
    setOpen(true);
    dialogRef.current?.showModal();
  }

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => setPlaying(false));
    } else {
      video.pause();
    }
  }

  function closeTour() {
    videoRef.current?.pause();
    dialogRef.current?.close();
  }

  function goHome() {
    if (leaving) return;
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) closeTour();
    else setLeaving(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={openTour}
        aria-haspopup="dialog"
        className="site-action border border-coffee-brown bg-warm-ivory/90 text-coffee-brown hover:bg-white"
      >
        <Play size={15} className="fill-current" aria-hidden="true" />
        Explore Work Tour
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Lhasa Interiors work tour"
        className={styles.tour}
        data-lenis-prevent=""
        data-leaving={leaving}
        onAnimationEnd={event => {
          if (leaving && event.target === event.currentTarget) closeTour();
        }}
        onClose={() => {
          setOpen(false);
          setLeaving(false);
        }}
        onWheel={event => {
          if (event.ctrlKey || leaving || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
          const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
          const previous = event.timeStamp - wheel.current.time < 220 ? wheel.current.distance : 0;
          wheel.current = { distance: previous + delta, time: event.timeStamp };
          if (Math.abs(wheel.current.distance) >= 36) goHome();
        }}
        onTouchStart={event => {
          const point = event.touches[0];
          swipe.current = event.touches.length === 1
            ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchEnd={event => {
          const start = swipe.current;
          swipe.current = null;
          const point = event.changedTouches[0];
          if (start && Math.abs(start.y - point.clientY) > Math.max(48, Math.abs(point.clientX - start.x) * 1.5)) goHome();
        }}
      >
        {open && (
          <video
            ref={videoRef}
            src="/lhasa-work-tour.mp4"
            aria-label="Tour of Lhasa Interiors projects"
            autoPlay
            muted
            playsInline
            loop
            disablePictureInPicture
            disableRemotePlayback
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
        )}
        <div className={styles.actions}>
          <button
            type="button"
            aria-label={playing ? 'Pause tour' : 'Play tour'}
            onClick={togglePlayback}
            className={styles.playback}
          >
            {playing ? <Pause size={18} fill="currentColor" aria-hidden /> : <Play size={18} fill="currentColor" aria-hidden />}
          </button>
          <button type="button" className={styles.home} onClick={goHome}>
            <ArrowUp size={17} aria-hidden />
            <span className={styles.scroll}>Scroll to homepage</span>
            <span className={styles.swipe}>Swipe up to homepage</span>
          </button>
        </div>
      </dialog>
    </>
  );
}
