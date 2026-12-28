'use client';

import { useEffect, useRef } from 'react';
import styles from './LuxuryIntro.module.css';

export function LuxuryIntro({ onFinish }: { onFinish: () => void }) {
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // CSS can finish before hydration, in which case animationend was already sent.
    const exit = overlay.current?.getAnimations?.()[0];
    if (!exit) {
      onFinish();
      return;
    }
    let mounted = true;
    const finish = () => { if (mounted) onFinish(); };
    exit.finished.then(finish, finish);
    return () => { mounted = false; };
  }, [onFinish]);

  return (
    <div
      ref={overlay}
      id="lhasa-luxury-intro"
      className={styles.overlay}
      aria-hidden="true"
    >
      <svg className={styles.logo} viewBox="0 0 850 914">
        <defs>
          {/* Trace the original artwork in its native pixel coordinates. */}
          <mask id="intro-ink" maskUnits="userSpaceOnUse" x="0" y="0" width="850" height="914">
            <g fill="none" stroke="white" strokeLinejoin="round" strokeWidth="26">
              <path pathLength="1" d="M52 385V242L426 25L785 242V390" />
              <path pathLength="1" d="M790 640L785 674L426 889L62 674V640" />
              <path pathLength="1" style={{ animationDelay: '180ms' }} d="M810 389L635 80L190 89L45 385" />
              <path pathLength="1" style={{ animationDelay: '180ms' }} d="M114 640L220 822L635 818L730 640" />
              <path pathLength="1" strokeWidth="94" style={{ animationDelay: '600ms', animationDuration: '550ms' }}
                d="M426 199a44 44 0 1 1 0 88a44 44 0 1 1 0 -88" />
              <path pathLength="1" className={styles.signature} strokeWidth="37"
                d="M208 399C138 414 92 519 216 514C332 507 402 374 330 401
                   C260 428 213 614 62 613C-4 611 25 550 124 586
                   C228 625 293 601 349 506C387 433 320 443 304 605
                   Q348 545 355 580C368 622 413 588 444 556
                   Q462 538 480 540C435 532 403 646 462 583
                   L478 541C470 635 539 606 611 528
                   C567 552 644 565 607 597Q574 611 573 571" />
              <path pathLength="1" strokeWidth="37" style={{ animationDelay: '2310ms', animationDuration: '290ms' }}
                d="M586 601Q641 605 686 557Q700 540 722 540
                   C677 532 642 646 704 582L719 541Q720 655 838 552" />
              <path pathLength="1" strokeWidth="58" style={{ animationDelay: '2520ms', animationDuration: '540ms' }}
                d="M215 673H652" />
              <path pathLength="1" strokeWidth="128" style={{ animationDelay: '2700ms', animationDuration: '400ms' }}
                d="M762 530V403" />
            </g>
            <rect width="850" height="914" fill="white" className={styles.finish} />
          </mask>
        </defs>
        <image href="/lhasa-interiors-logo-gold.png" width="850" height="914" mask="url(#intro-ink)" />
      </svg>
      <p className={styles.tagline}>
        Design <span>•</span> Plan <span>•</span> Transform
      </p>
    </div>
  );
}
