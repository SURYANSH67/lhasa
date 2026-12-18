'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface ProjectItem {
  id: string;
  num: string;
  title: string;
  category: 'residential' | 'kitchen' | 'bedroom' | 'storage' | 'renovation';
  categoryLabel: string;
  location: string;
  image: string;
  caption: string;
  slug: string;
}

export const sampleProjects: ProjectItem[] = [
  {
    id: 'noida-residence',
    num: '01',
    title: 'Warm Contemporary Living',
    category: 'residential',
    categoryLabel: 'Full Home Interior',
    location: 'Sector 150, Noida',
    image: '/hero-plum-luxury-4k.webp',
    caption: 'Sunlit living room with warm oak, natural limestone and bespoke brass hardware.',
    slug: 'warm-contemporary-living',
  },
  {
    id: 'delhi-kitchen',
    num: '02',
    title: 'Walnut & Marble Kitchen',
    category: 'kitchen',
    categoryLabel: 'Kitchen Architecture',
    location: 'Vasant Vihar, South Delhi',
    image: '/luxury-kitchen-plum.webp',
    caption: 'Gourmet kitchen and pantry with fluted walnut, quartz surfaces, and concealed appliances.',
    slug: 'walnut-marble-kitchen',
  },
  {
    id: 'gurugram-bedroom',
    num: '03',
    title: 'Serene Sanctuary Bedroom',
    category: 'bedroom',
    categoryLabel: 'Master Suite',
    location: 'Golf Course Extension, Gurugram',
    image: '/luxury-bedroom-plum.webp',
    caption: 'Restful master suite with tactile linen acoustic wall paneling and layered ambient lighting.',
    slug: 'serene-sanctuary-bedroom',
  },
  {
    id: 'greater-noida-wardrobe',
    num: '04',
    title: 'Bespoke Dressing Suite',
    category: 'storage',
    categoryLabel: 'Storage & Wardrobes',
    location: 'Jaypee Greens, Greater Noida',
    image: '/hero-plum-luxury-4k.webp',
    caption: 'Custom glass and smoked timber walk-in dressing suite with tailored jewelry drawers.',
    slug: 'bespoke-dressing-suite',
  },
  {
    id: 'ghaziabad-renovation',
    num: '05',
    title: 'Heritage Villa Refresh',
    category: 'renovation',
    categoryLabel: 'Renovation & Vastu',
    location: 'Ahinsa Khand, Indirapuram',
    image: '/luxury-kitchen-plum.webp',
    caption: 'A complete spatial transformation restoring natural light and traditional Vastu orientation.',
    slug: 'heritage-villa-refresh',
  },
];

export function PortfolioPreview() {
  const [selectedImage, setSelectedImage] = useState<ProjectItem | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const filtered =
    filter === 'all'
      ? sampleProjects
      : sampleProjects.filter((p) => p.category === filter);

  return (
    <section className="py-20 lg:py-28 bg-warm-ivory border-b border-sand" id="projects">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-bronze font-semibold mb-2">
              Lhasa Interiors · Selected Spaces
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-deep-espresso">
              Spaces designed to <br />
              <em className="italic font-normal text-muted-bronze">live beautifully.</em>
            </h2>
          </div>
          <div className="mt-6 md:mt-0">
            <Button href="/projects" variant="outline" size="sm">
              View All Projects ↗
            </Button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 mb-10">
          {[
            { key: 'all', label: 'All Projects' },
            { key: 'residential', label: 'Residential' },
            { key: 'kitchen', label: 'Kitchens' },
            { key: 'bedroom', label: 'Bedrooms' },
            { key: 'storage', label: 'Wardrobes' },
            { key: 'renovation', label: 'Renovations' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setFilter(item.key)}
              className={`px-4 py-2 rounded-xs text-xs uppercase tracking-wider transition-all duration-200 ${
                filter === item.key
                  ? 'bg-deep-espresso text-warm-ivory font-semibold'
                  : 'bg-white border border-sand text-deep-espresso/70 hover:border-deep-espresso/40'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item, idx) => (
            <div
              key={item.id}
              className={`group relative bg-white border border-sand rounded-sm overflow-hidden flex flex-col transition-all duration-300 hover:shadow-xl ${
                idx === 0 ? 'lg:col-span-2' : ''
              }`}
            >
              <div
                onClick={() => setSelectedImage(item)}
                className="relative h-72 sm:h-80 w-full overflow-hidden cursor-zoom-in bg-sand/30"
              >
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute top-4 left-4 bg-deep-espresso/80 backdrop-blur-sm text-warm-ivory text-xs font-mono px-2.5 py-1 rounded-xs">
                  {item.num}
                </span>
                <span className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm text-deep-espresso text-xs px-2.5 py-1 rounded-xs font-medium">
                  {item.location}
                </span>
              </div>

              <div className="p-6 flex items-center justify-between">
                <div>
                  <span className="text-xs uppercase tracking-widest text-muted-bronze font-medium block mb-1">
                    {item.categoryLabel}
                  </span>
                  <h3 className="font-serif text-xl text-deep-espresso font-medium">
                    {item.title}
                  </h3>
                </div>

                <Link
                  href={`/projects/${item.slug}`}
                  className="p-2 border border-sand rounded-full text-deep-espresso hover:text-white hover:bg-muted-bronze hover:border-muted-bronze transition-colors"
                  aria-label={`View ${item.title} case study`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Dialog */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-sm overflow-hidden p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-deep-espresso/80 text-white rounded-full hover:bg-deep-espresso transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative h-96 sm:h-[500px] w-full">
              <Image
                src={selectedImage.image}
                alt={selectedImage.title}
                fill
                className="object-contain bg-neutral-900"
              />
            </div>
            <div className="p-4 bg-warm-ivory border-t border-sand flex items-center justify-between">
              <div>
                <h4 className="font-serif text-lg text-deep-espresso font-medium">
                  {selectedImage.title} · {selectedImage.location}
                </h4>
                <p className="text-xs text-deep-espresso/70">{selectedImage.caption}</p>
              </div>
              <Button href={`/projects/${selectedImage.slug}`} variant="bronze" size="sm">
                Case Study ↗
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
