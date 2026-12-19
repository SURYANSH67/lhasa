'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { projectsData, projectCategoryMeta, type ProjectCategory } from '@/lib/projectsData';
import styles from './HomeSections.module.css';

const highlights = ['warm-contemporary-living', 'walnut-marble-kitchen', 'serene-sanctuary-bedroom'];

export function SelectedProjectsRow() {
  const [category, setCategory] = useState<'all' | ProjectCategory>('all');
  const projects = projectsData.filter((p) =>
    category === 'all' ? highlights.includes(p.slug) : p.category === category,
  );
  const single = projects.length === 1;
  return (
    <section
      id="selected-projects"
      aria-labelledby="featured-projects-heading"
      className={`${styles.section} ${styles.portfolio}`}
    >
      <div className="site-width">
        <div className="flex flex-wrap items-end justify-between gap-x-4">
          <h2 className={styles.heading} id="featured-projects-heading">
            Selected <em>projects</em>
          </h2>
          <Link className={styles.link} href="/projects">
            View all projects <ArrowUpRight size={17} />
          </Link>
        </div>
        <div
          role="group"
          aria-label="Filter projects"
          className="my-6 flex gap-6 overflow-x-auto border-b border-sand-beige lg:my-9 lg:gap-9"
        >
          {projectCategoryMeta.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={category === key}
              onClick={() => setCategory(key)}
              className="shrink-0 border-b-2 border-transparent py-3 text-sm text-dark-walnut/70 hover:text-coffee-brown aria-pressed:border-coffee-brown aria-pressed:font-medium aria-pressed:text-coffee-brown focus-visible:!outline-offset-[-3px]"
            >
              {label}
            </button>
          ))}
        </div>
        <div aria-live="polite" className={single ? '' : styles.gallery}>
          {projects.map((p) => (
            <Link
              key={p.slug}
              href={`/projects/${p.slug}`}
              className={single ? styles.single : 'block min-w-0'}
            >
              <div className={styles.photo}>
                <Image
                  src={p.image}
                  alt={p.title}
                  fill
                  sizes="(min-width:900px) 55vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="pt-4">
                <h3 className="flex items-start justify-between gap-3 text-lg leading-tight lg:text-xl">
                  {p.title}
                  <ArrowUpRight className="mt-1 shrink-0" size={18} />
                </h3>
                <p className="mt-1 text-sm text-dark-walnut/70">
                  {p.categoryLabel} · {p.location} · {p.area}
                </p>
                {single && (
                  <>
                    <p className="mt-5 max-w-md">{p.description}</p>
                    <span className={styles.link}>
                      View project <ArrowUpRight size={16} />
                    </span>
                  </>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
