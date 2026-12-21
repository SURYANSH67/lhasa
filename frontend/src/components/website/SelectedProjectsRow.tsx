'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { projectsData } from '@/lib/projectsData';
import { homeStyles as styles } from './HomeSections';

export function SelectedProjectsRow() {
  const [start, setStart] = useState(0);
  const [rotation, setRotation] = useState(0);
  const projects = projectsData.slice(0, 6);
  const count = projects.length;

  const show = (index: number) => {
    setStart(index);
    setRotation((value) => value + 1);
  };

  return (
    <section id="selected-projects" aria-labelledby="featured-projects-heading" className={`${styles.section} ${styles.portfolio}`}>
      <div className="site-width">
        <div className="flex flex-wrap items-end justify-between gap-x-4">
          <h2 className={styles.heading + ' !text-[clamp(1.75rem,3vw,3rem)]'} id="featured-projects-heading">
            Selected <em>projects</em>
          </h2>
          <Link className={styles.link} href="/projects">View all projects <ArrowUpRight size={17} /></Link>
        </div>
        {count ? (
          <div role="region" aria-roledescription="carousel" aria-label="Selected projects"
            className={`lhasa-project-rotation ${count > 1 ? 'is-rotating' : ''}`}
            style={{
              '--rotation-duration': `${count * 3}s`,
              '--rotation-name': `lhasa-project-show-${count}`,
              '--rotation-still-name': `lhasa-project-still-${count}`,
              '--rotation-dot-name': `lhasa-project-dot-${count}`,
            } as CSSProperties}>
            <div key={rotation} className="lhasa-project-carousel">
              {projects.map((project, n) => {
                const offset = (n - start + count) % count;
                const delay = offset === 0 ? 0 : -(count - offset) * 3;
                const previous = projects[(n + count - 1) % count];
                const next = projects[(n + 1) % count];
                return (
                  <div key={project.slug} className="lhasa-project-rotation-slide"
                    style={{ '--rotation-delay': `${delay}s`, '--slide-order': n === start ? 1 : 0 } as CSSProperties}>
                    {count > 1 && <div className="lhasa-project-peek" aria-hidden="true"><Image src={previous.image} alt="" fill sizes="12vw" className="object-cover" /></div>}
                    <div className="lhasa-project-feature">
                      <div className="lhasa-project-slide is-active" aria-hidden="true">
                        <Image src={project.image} alt="" fill sizes="(min-width: 768px) 85vw, 100vw" className="object-cover" />
                      </div>
                      <div className="lhasa-project-shade" aria-hidden="true" />
                      <div className="lhasa-project-copy">
                        <span className="lhasa-project-category">{project.categoryLabel}</span>
                        <h3>{project.title}</h3>
                        <p>{project.description}</p>
                        <span className="lhasa-project-meta">{project.visualisation ? '3D visualisation' : [project.area, project.location].join(' · ')}</span>
                        <Link href={`/projects/${project.slug}`} className="lhasa-project-link">Explore Project <ArrowRight size={17} /></Link>
                      </div>
                    </div>
                    {count > 1 && <div className="lhasa-project-peek" aria-hidden="true"><Image src={next.image} alt="" fill sizes="12vw" className="object-cover" /></div>}
                  </div>
                );
              })}
            </div>
            {count > 1 && <div key={`dots-${rotation}`} className="mt-5 flex items-center justify-center gap-3">
              {projects.map((item, n) => <button key={item.slug} type="button" aria-label={`Show project ${n + 1}`} onClick={() => show(n)} className="lhasa-project-dot-button">
                <span className="lhasa-project-dot" style={{ '--rotation-delay': `${n === start ? 0 : -(count - (n - start + count) % count) * 3}s` } as CSSProperties} />
              </button>)}
            </div>}
          </div>
        ) : <p>No projects in this category yet.</p>}
      </div>
    </section>
  );
}
