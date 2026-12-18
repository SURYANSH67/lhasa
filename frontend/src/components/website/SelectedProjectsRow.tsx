'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { projectsData, projectCategoryMeta, ProjectCategory } from '@/lib/projectsData';

export function SelectedProjectsRow() {
  const [activeCategory, setActiveCategory] = useState<'all' | ProjectCategory>('all');

  const filtered =
    activeCategory === 'all'
      ? projectsData
      : projectsData.filter((p) => p.category === activeCategory);

  const featured = filtered[0];
  const rest = filtered.slice(1, 5);

  return (
    <section
      className="bg-warm-ivory/45 pt-7 pb-14 sm:pt-9 sm:pb-16 lg:pt-10 lg:pb-20 border-b border-sand-beige"
      id="selected-projects"
      aria-labelledby="featured-projects-heading"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        {/* Section Header + Category Filter Pills */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 mb-9 border-b border-sand-beige">
          <div className="max-w-xl">
            <p className="mb-2.5 flex items-center gap-4 font-sans text-[10px] font-medium uppercase tracking-[0.22em] text-coffee-brown">
              Selected Portfolio <span className="h-px w-12 bg-natural-wood/70" />
            </p>
            <h2
              id="featured-projects-heading"
              className="font-sans text-3xl font-medium leading-[1.12] tracking-[-0.035em] text-dark-walnut sm:text-4xl lg:text-[2.7rem]"
            >
              Spaces Crafted for Living
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-dark-walnut/65 sm:text-base">
              Explore thoughtfully designed spaces that bring together comfort, functionality and timeless aesthetics.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter featured projects">
              {projectCategoryMeta.map((cat) => {
                const active = activeCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(cat.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      active
                        ? 'bg-coffee-brown text-soft-cream border border-coffee-brown'
                        : 'bg-warm-ivory/60 text-dark-walnut/80 border border-sand-beige hover:border-coffee-brown hover:text-coffee-brown'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-coffee-brown hover:text-dark-walnut transition-colors"
            >
              <span>View All Projects</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Asymmetric Editorial Showcase */}
        {featured && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Large Left Featured Project (7 columns) */}
            <Link
              href={`/projects/${featured.slug}`}
              className="lg:col-span-7 group block"
            >
              <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] overflow-hidden rounded-md border border-sand-beige bg-warm-ivory">
                <Image
                  src={featured.image}
                  alt={featured.title}
                  fill
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                />
              </div>

              <div className="mt-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-sand-beige/80 pb-6">
                <div>
                  <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-coffee-brown font-medium mb-1.5">
                    <span>{featured.categoryLabel}</span>
                    <span className="text-natural-wood">·</span>
                    <span>{featured.location}</span>
                    <span className="text-natural-wood">·</span>
                    <span>{featured.area}</span>
                  </div>
                  <h3 className="font-sans text-xl font-medium tracking-tight text-dark-walnut transition-colors group-hover:text-coffee-brown sm:text-2xl">
                    {featured.title}
                  </h3>
                  <p className="text-sm text-dark-walnut/75 mt-2 max-w-xl leading-relaxed">
                    {featured.description}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-coffee-brown shrink-0 mt-1 group-hover:translate-x-1 transition-transform">
                  Explore case study <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>

            {/* Asymmetric Staggered Right Column (5 columns) */}
            <div className="lg:col-span-5 space-y-8">
              {rest.length > 0 ? (
                rest.slice(0, 3).map((proj, idx) => (
                  <Link
                    key={proj.slug}
                    href={`/projects/${proj.slug}`}
                    className="group grid grid-cols-12 gap-4 sm:gap-5 items-center pb-6 border-b border-sand-beige/70 last:border-b-0 last:pb-0"
                  >
                    <div
                      className={`col-span-5 relative overflow-hidden rounded-sm border border-sand-beige bg-warm-ivory ${
                        idx === 0 ? 'aspect-[4/5]' : 'aspect-[4/3]'
                      }`}
                    >
                      <Image
                        src={proj.image}
                        alt={proj.title}
                        fill
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        sizes="(max-width: 1024px) 42vw, 20vw"
                      />
                    </div>
                    <div className="col-span-7 space-y-1.5">
                      <span className="block text-[10.5px] uppercase tracking-[0.16em] text-coffee-brown font-medium">
                        {proj.categoryLabel} · {proj.location}
                      </span>
                      <h4 className="font-sans text-lg font-medium leading-snug text-dark-walnut transition-colors group-hover:text-coffee-brown sm:text-xl">
                        {proj.title}
                      </h4>
                      <p className="text-xs text-dark-walnut/70 line-clamp-2 leading-relaxed">
                        {proj.description}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-coffee-brown pt-1">
                        View project <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="p-8 rounded-md bg-warm-ivory/60 border border-sand-beige text-sm text-dark-walnut/80 space-y-4">
                  <p>
                    Exploring <strong className="font-medium text-dark-walnut">{featured.categoryLabel}</strong> interiors?
                    Open the project case study for floor layouts, material boards, and room breakdowns.
                  </p>
                  <Link
                    href={`/projects/${featured.slug}`}
                    className="inline-flex items-center gap-2 text-xs font-medium text-coffee-brown hover:underline"
                  >
                    Inspect {featured.title} ↗
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
