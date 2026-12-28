import { HeroFilm } from './HeroFilm';
import { CallbackDialog } from './CallbackDialog';
import { Play } from 'lucide-react';

export function EditorialHero() {
  return (
    <section className="home-hero" aria-labelledby="hero-headline">
      <HeroFilm />
      <div className="site-width home-hero__content">
        <div className="home-hero__copy">
          <p className="mb-5 flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[.21em]">
            Design · Plan · Transform <span className="h-px w-16 bg-natural-wood" />
          </p>
          <h1
            id="hero-headline"
            className="home-hero__title font-medium"
          >
            <span>Transform Your</span>{' '}
            <span>Space with</span>{' '}
            <em>Lhasa Interiors</em>
          </h1>
          <p className="home-hero__description mt-5">
            Thoughtfully designed homes and workspaces, crafted around your lifestyle. From the first
            concept to the final detail, we bring your vision to life.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <CallbackDialog />
            <a href="#work-tour" className="site-action border border-coffee-brown bg-warm-ivory/90 text-coffee-brown hover:bg-white">
              <Play size={15} className="fill-current" aria-hidden="true" />
              Explore Work Tour
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
