import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Box, Compass } from 'lucide-react';
import { designTools } from '@/lib/designTools';
import { homeStyles as styles } from './HomeSections';

const cardArt = {
  '/vastu-consultation': { image: '/design-tool-vastu-card.webp', icon: Compass },
  '/interior-designer': { image: '/design-tool-interior-card.webp', icon: Box },
};

export function ToolsSection() {
  return (
    <section id="design-tools" className={`${styles.section} lhasa-tools`} aria-labelledby="tools-title">
      <div className="site-width">
        <p className={styles.kicker}>Design tools</p>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <h2 id="tools-title" className={styles.heading}>
            Plan your <em>space.</em>
          </h2>
          <Link href="/my-projects" className={styles.link}>
            My Projects <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div id="explore-tools" className="grid auto-rows-fr scroll-mt-24 gap-5 lg:grid-cols-2">
          {designTools.map((tool) => {
            const art = cardArt[tool.href as keyof typeof cardArt];
            const Icon = art.icon;
            return (
              <Link key={tool.href} href={tool.href} className="lhasa-tool-card">
                <div className="lhasa-tool-card__art">
                  <Image src={art.image} alt="" fill sizes="(min-width: 1024px) 18vw, (min-width: 540px) 36vw, 90vw" className="object-cover" />
                </div>
                <div className="lhasa-tool-card__content">
                  <span className="lhasa-tool-card__label">
                    <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                    {tool.href === '/vastu-consultation' ? 'Expert guidance' : 'Interactive tool'}
                  </span>
                  <h3>{tool.name}</h3>
                  <p>{tool.description}</p>
                  <span className="lhasa-tool-card__action">{tool.action} <ArrowRight size={16} aria-hidden="true" /></span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
