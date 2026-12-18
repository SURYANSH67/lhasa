import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Check, MapPin, Calendar, Maximize2, Clock } from 'lucide-react';
import { projectsData } from '@/lib/projectsData';
import { Button } from '@/components/ui/Button';

export function generateStaticParams() {
  return projectsData.map((project) => ({
    slug: project.slug,
  }));
}

export default function ProjectDetailPage({ params }: { params: { slug: string } }) {
  const project = projectsData.find((p) => p.slug === params.slug);

  if (!project) {
    notFound();
  }

  return (
    <main className="py-12 sm:py-20 bg-transparent min-h-screen">
      <div className="max-w-6xl mx-auto px-6">
        {/* Breadcrumb / Back link */}
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-xs font-medium text-deep-espresso/70 hover:text-muted-bronze transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to all projects
        </Link>

        {/* Title & Metadata Banner */}
        <div className="mb-10">
          <span className="text-[11px] sm:text-xs uppercase tracking-[0.2em] text-muted-bronze font-medium block mb-2">
            {project.categoryLabel}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-deep-espresso font-normal leading-[1.18] mb-6 tracking-tight">
            {project.title}
          </h1>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 glass-panel rounded-2xl text-xs">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-bronze shrink-0" />
              <div>
                <span className="block text-deep-espresso/50 text-[10px] uppercase tracking-wider">Location</span>
                <span className="font-medium text-deep-espresso">{project.location}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Maximize2 className="w-4 h-4 text-muted-bronze shrink-0" />
              <div>
                <span className="block text-deep-espresso/50 text-[10px] uppercase tracking-wider">Area</span>
                <span className="font-medium text-deep-espresso">{project.area}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-bronze shrink-0" />
              <div>
                <span className="block text-deep-espresso/50 text-[10px] uppercase tracking-wider">Timeline</span>
                <span className="font-medium text-deep-espresso">{project.timeline}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-bronze shrink-0" />
              <div>
                <span className="block text-deep-espresso/50 text-[10px] uppercase tracking-wider">Completed</span>
                <span className="font-medium text-deep-espresso">{project.year}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Hero Image */}
        <div className="relative h-[400px] sm:h-[550px] w-full rounded-sm overflow-hidden border border-sand shadow-sm mb-16">
          <Image
            src={project.image}
            alt={project.title}
            fill
            className="object-cover"
            priority
          />
        </div>

        {/* Project Concept & Material Palette */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-16">
          <div className="lg:col-span-8">
            <h2 className="font-serif text-2xl sm:text-3xl text-deep-espresso font-normal mb-4">
              Design philosophy & spatial flow
            </h2>
            <p className="text-base text-deep-espresso/80 leading-relaxed whitespace-pre-line mb-6 font-normal">
              {project.story}
            </p>
          </div>

          <div className="lg:col-span-4 glass-panel rounded-2xl p-6">
            <h3 className="text-[11px] font-medium tracking-[0.16em] uppercase text-muted-bronze mb-4">
              Material palette & finishes
            </h3>
            <ul className="space-y-2.5">
              {project.palette.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2 text-xs text-deep-espresso font-normal">
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-bronze" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 pt-6 border-t border-sand">
              <span className="text-xs text-deep-espresso/60 block mb-3">
                Love this design direction?
              </span>
              <Button href="/get-a-quote" variant="bronze" size="sm" className="w-full">
                Get a quote for this style ↗
              </Button>
            </div>
          </div>
        </div>

        {/* Room by Room Gallery */}
        <div className="mb-20">
          <h2 className="font-serif text-2xl sm:text-3xl text-deep-espresso font-normal mb-8">
            Room-by-room execution
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {project.rooms.map((room, idx) => (
              <div key={idx} className="glass-panel glass-panel-hover rounded-2xl overflow-hidden">
                <div className="relative h-72 w-full overflow-hidden">
                  <Image
                    src={room.image}
                    alt={room.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="p-6">
                  <h3 className="font-serif text-xl text-deep-espresso font-normal mb-2">{room.name}</h3>
                  <p className="text-xs sm:text-sm text-deep-espresso/70 leading-relaxed font-normal">
                    {room.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Similar Projects CTA */}
        <div className="p-8 sm:p-12 bg-deep-espresso text-warm-ivory rounded-3xl text-center relative overflow-hidden">
          <div className="glass-dark rounded-2xl p-6 sm:p-10 relative z-10">
          <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-white font-normal mb-4">
            Plan your home transformation with Lhasa Interiors
          </h3>
          <p className="text-sm sm:text-base text-warm-ivory/80 max-w-xl mx-auto mb-8 font-normal leading-relaxed">
            Our interior architects collaborate with you to create custom bespoke layouts,
            accurate BOQs, and flawless on-site execution.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button href="/get-a-quote" variant="bronze" size="md">
              Calculate instant room estimate ↗
            </Button>
            <Button
              href="/consultation"
              variant="outline"
              size="md"
              className="!bg-white/10 !border-white/25 !text-warm-ivory hover:!bg-white/20 rounded-full"
            >
              Book studio consultation
            </Button>
          </div>
          </div>
        </div>
      </div>
    </main>
  );
}
