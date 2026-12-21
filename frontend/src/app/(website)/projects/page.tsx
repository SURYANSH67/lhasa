'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { projectsData, projectCategoryMeta, ProjectCategory } from '@/lib/projectsData';
import { Button } from '@/components/ui/Button';

export default function ProjectsPage() {
  const [filter, setFilter] = useState<'all' | ProjectCategory>('all');

  const filtered =
    filter === 'all'
      ? projectsData
      : projectsData.filter((p) => p.category === filter || (filter === 'commercial' && p.category === 'offices'));

  return (
    <main className="py-10 sm:py-16 bg-soft-cream min-h-screen">
      <div className="site-width">
        {/* Header */}
        <div className="max-w-3xl mb-12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-coffee-brown font-medium mb-2.5">
            Portfolio &amp; Selected Work
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl text-dark-walnut font-normal leading-[1.12] mb-4">
            Considered spaces,{' '}
            <em className="italic font-normal text-coffee-brown">crafted to endure.</em>
          </h1>
          <p className="text-sm sm:text-base text-dark-walnut/80 leading-relaxed">
            Explore homes, offices and commercial spaces designed by Lhasa Interiors. Our 3D visualisations show the proposed layouts, lighting and finishes.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="flex flex-wrap gap-2.5 mb-12 pb-5 border-b border-sand-beige"
          role="tablist"
          aria-label="Filter portfolio by category"
        >
          {projectCategoryMeta.map((c) => {
            const active = filter === c.key;
            return (
              <button
                key={c.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(c.key)}
                className={`px-4 py-2 rounded-sm text-xs font-medium transition-colors ${
                  active
                    ? 'bg-coffee-brown text-soft-cream border border-coffee-brown'
                    : 'bg-warm-ivory/60 text-dark-walnut border border-sand-beige hover:border-coffee-brown hover:text-coffee-brown'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Asymmetric Editorial Portfolio Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {filtered.map((project, idx) => {
            const isHeroItem = idx === 0 && filtered.length > 1;
            return (
              <Link
                key={project.slug}
                href={`/projects/${project.slug}`}
                className={`group block overflow-hidden ${
                  isHeroItem ? 'lg:col-span-8' : 'lg:col-span-4'
                }`}
              >
                <div
                  className={`relative w-full overflow-hidden bg-warm-ivory ${
                    isHeroItem ? 'h-80 sm:h-[440px]' : 'h-72 sm:h-80'
                  }`}
                >
                  <Image
                    src={project.image}
                    alt={project.title}
                    fill
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    sizes={isHeroItem ? '(max-width: 1024px) 100vw, 66vw' : '(max-width: 1024px) 100vw, 33vw'}
                  />
                  <span className="absolute top-4 left-4 bg-dark-walnut/90 text-soft-cream text-[11px] uppercase tracking-[0.14em] px-3 py-1 rounded-sm">
                    {project.categoryLabel}
                  </span>
                </div>

                <div className="pt-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-coffee-brown font-medium mb-2">
                      <span>{project.visualisation ? '3D visualisation' : project.location}</span>
                      <span className="font-mono text-dark-walnut/65">{project.area}</span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-[1.65rem] text-dark-walnut mb-2.5 group-hover:text-coffee-brown transition-colors flex items-center justify-between gap-3">
                      <span>{project.title}</span>
                      <ArrowUpRight className="w-4 h-4 text-coffee-brown shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </h2>
                    <p className="text-xs sm:text-sm text-dark-walnut/75 leading-relaxed line-clamp-2">
                      {project.description}
                    </p>
                  </div>

                  <div className="pt-4 mt-5 border-t border-sand-beige/70 flex items-center justify-between text-xs font-medium text-coffee-brown">
                    <span>View project details</span>
                    <span>{project.visualisation ? project.rooms.length + ' views' : 'Timeline: ' + project.timeline}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mt-20 p-8 sm:p-12 bg-warm-ivory border border-sand-beige rounded-2xl text-center max-w-3xl mx-auto">
          <h3 className="font-serif text-2xl sm:text-3xl text-dark-walnut font-normal mb-3">
            Planning a residence or workspace?
          </h3>
          <p className="text-sm text-dark-walnut/75 mb-6">
            Calculate an indicative room-by-room quotation or book an architectural consultation.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button href="/get-a-quote" variant="bronze" size="md">
              Get a Free Quote ↗
            </Button>
            <Button href="/consultation" variant="outline" size="md">
              Book a Consultation
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
