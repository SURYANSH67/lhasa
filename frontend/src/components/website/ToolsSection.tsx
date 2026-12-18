import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { designTools } from '@/lib/designTools';

export function ToolsSection() {
  return (
    <section className="mx-auto max-w-[1400px] px-6 py-16 lg:px-12" aria-labelledby="tools-title">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[.2em] text-coffee-brown">
            Design tools
          </p>
          <h2 id="tools-title" className="text-3xl font-medium tracking-tight md:text-4xl">
            Discover the possibilities of your space.
          </h2>
        </div>
        <Link
          href="/my-projects"
          className="text-sm font-medium text-coffee-brown underline underline-offset-4"
        >
          My Projects
        </Link>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {designTools.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className="group relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl bg-dark-walnut p-6 text-white lg:min-h-[430px]"
          >
            <Image
              src={tool.image}
              alt=""
              fill
              sizes="(min-width:768px) 33vw, 100vw"
              className="-z-20 object-cover motion-safe:transition-transform motion-safe:duration-1000 motion-safe:group-hover:scale-105"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
            <h3 className="text-2xl font-medium text-white">{tool.name}</h3>
            <p className="mt-2 min-h-12 text-sm leading-6 text-white/95">{tool.description}</p>
            <span className="mt-5 flex items-center gap-2 text-sm font-semibold">
              {tool.action}
              <ArrowRight size={16} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
