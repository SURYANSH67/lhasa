import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { designTools } from '@/lib/designTools';
import styles from './HomeSections.module.css';

export function ToolsSection() {
  return (
    <section id="design-tools" className={`${styles.section} bg-lhasa-sand/50`} aria-labelledby="tools-title">
      <div className="site-width">
        <p className={styles.kicker}>Design tools</p>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6">
          <h2 id="tools-title" className={styles.heading}>
            Your Space. Your Vision.
            <br />
            <em>Your Design.</em>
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
        <div id="explore-tools" className="grid scroll-mt-24 gap-5 md:grid-cols-2">
          {designTools.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="relative isolate flex min-h-[370px] flex-col items-start justify-end overflow-hidden rounded-2xl bg-dark-walnut p-6 text-white lg:min-h-[clamp(420px,36vw,550px)] lg:p-10"
            >
              <Image
                src={tool.image}
                alt=""
                fill
                sizes="(min-width:768px) 45vw, 100vw"
                className="-z-20 object-cover"
              />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#200f23] via-[#200f23]/50 to-transparent" />
              <h3 className="text-2xl leading-tight text-white lg:text-3xl">{tool.name}</h3>
              <p className="mt-3 max-w-sm text-[15px] leading-6 md:min-h-12">
                {tool.href === '/vastu-planner'
                  ? 'Upload your floor plan to check room placements and explore Vastu guidance.'
                  : tool.description}
              </p>
              <span className="site-action mt-6 bg-warm-ivory text-coffee-brown">
                {tool.action}
                <ArrowRight size={16} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
