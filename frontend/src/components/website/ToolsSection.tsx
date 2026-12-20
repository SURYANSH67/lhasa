import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Box, Compass } from 'lucide-react';
import { designTools } from '@/lib/designTools';
import { homeStyles as styles } from './HomeSections';

const cardArt = {
  '/vastu-planner': { image: '/design-tool-vastu-card.webp', icon: Compass },
  '/interior-designer': { image: '/design-tool-interior-card.webp', icon: Box },
};

export function ToolsSection() {
  return (
    <section id="design-tools" className={`${styles.section} bg-lhasa-sand/50`} aria-labelledby="tools-title">
      <div className="site-width">
        <p className={styles.kicker}>Design tools</p>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6">
          <h2 id="tools-title" className={styles.heading + ' !text-[clamp(1.75rem,3vw,2.75rem)]'}>
            <em className="font-semibold">Imagine It. Plan It. Design It.</em>
          </h2>
          <div className="flex flex-wrap gap-x-6">
            <a href="#explore-tools" className={styles.link}>
              Explore your design tools ↓
            </a>
            <Link href="/my-projects" className={styles.link}>
              My Projects <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
        <div id="explore-tools" className="grid scroll-mt-24 gap-5 lg:grid-cols-2">
          {designTools.map((tool, index) => {
            const art = cardArt[tool.href as keyof typeof cardArt];
            const Icon = art.icon;
            return (
            <Link
              key={tool.href}
              href={tool.href}
              className={`lhasa-tool-card ${index === 0 ? '' : 'lhasa-tool-card--primary'}`}
            >
              <div className="lhasa-tool-card__art" aria-hidden="true">
                <Image src={art.image} alt="" fill sizes="(min-width: 1024px) 22vw, 45vw" className="object-cover" />
              </div>
              <div className="lhasa-tool-card__content">
                <span className="lhasa-tool-card__icon"><Icon size={26} strokeWidth={1.7} aria-hidden="true" /></span>
                <h3>{tool.name}</h3>
                <p>{tool.href === '/vastu-planner'
                  ? 'Upload your floor plan to check room placements and explore Vastu guidance.'
                  : 'Arrange furniture, customize finishes and walk through your space in 2D & 3D.'}</p>
                <span className="lhasa-tool-card__rule" aria-hidden="true" />
                <span className="lhasa-tool-card__action">{tool.action} <ArrowRight size={17} aria-hidden="true" /></span>
              </div>
            </Link>
          );})}
        </div>
      </div>
    </section>
  );
}
