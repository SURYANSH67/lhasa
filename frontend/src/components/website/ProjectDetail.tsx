import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowUpRight, Calendar, Clock, MapPin, Maximize2 } from 'lucide-react';
import { projectsData, type Project } from '@/lib/projectsData';
import { ProjectPhotoStories } from './ProjectPhotoStories';
import s from './ProjectDetail.module.css';

const warmLivingStories = [
  {
    name: 'Plum-accented sitting room',
    image: '/hero-plum-luxury-4k.webp',
    description: 'Curved openings and fluted timber bring depth to the sitting room. Plum upholstery adds a rich accent to the soft wall tones, while the round stone table and brass lighting introduce warmer highlights.',
  },
  {
    name: 'Walnut kitchen & breakfast island',
    image: '/luxury-kitchen-plum.webp',
    description: 'Walnut cabinetry frames the work area and keeps the appliance bank visually organised. A generous stone-topped island provides space for preparation and casual seating, with pendant lights defining the breakfast area.',
  },
];

const introductions = {
  residential: ['A home shaped by light and texture', 'Plan your own residence'],
  'living-rooms': ['Opening up the family lounge', 'Plan your living room'],
  kitchens: ['From everyday cooking to family meals', 'Plan your kitchen'],
  bedrooms: ['A quieter bedroom in the city', 'Plan your bedroom'],
  offices: ['Softer light and sound in the boardroom', 'Plan your workspace'],
  commercial: ['From the courtyard to private dining', 'Plan your commercial space'],
};

export function ProjectDetail({ project }: { project: Project }) {
  const facts = [
    { label: 'Location', value: project.location, Icon: MapPin },
    { label: 'Area', value: project.area, Icon: Maximize2 },
    { label: 'Timeline', value: project.timeline, Icon: Clock },
    { label: 'Completed', value: project.year, Icon: Calendar },
  ];
  const [heading, invitation] = introductions[project.category];
  const isBusiness = (item: Project) => ['commercial', 'offices'].includes(item.category);
  const relevance = (item: Project) => Number(isBusiness(item) === isBusiness(project));
  const related = projectsData
    .filter(item => item.slug !== project.slug)
    .sort((a, b) => relevance(b) - relevance(a))
    .slice(0, 3);
  const stories = project.slug === 'warm-contemporary-living' ? warmLivingStories : project.rooms;
  return <main className={s.page}>
    <div className="site-width">
      <Link href="/projects" className={s.back}><ArrowLeft size={16}/> All projects</Link>
      <header className={s.hero}>
        <Image src={project.image} alt={project.title + ' interior'} fill priority sizes="100vw" className={s.heroImage}/>
        <div className={s.heroCopy}>
          <p className={s.kicker}>{project.categoryLabel} · {project.visualisation ? '3D visualisation' : 'Portfolio'}</p>
          <h1>{project.title}</h1>
          <p>{project.description}</p>
        </div>
      </header>
      {!project.visualisation && <dl className={s.facts}>
        {facts.map(({ label, value, Icon }) => <div key={label}><Icon size={21} strokeWidth={1.5}/><div><dt>{label}</dt><dd>{value}</dd></div></div>)}
      </dl>}
      <section className={s.overview} aria-labelledby="project-overview">
        <div>
          <p className={s.kicker}>The design story</p>
          <h2 id="project-overview">{project.concept ?? heading}</h2>
        </div>
        <p>{project.story}</p>
      </section>
      <section aria-labelledby="space-stories">
        <div className={s.sectionHeader}>
          <p className={s.kicker}>Inside the project</p>
          <h2 id="space-stories">{project.visualisation ? 'Design views' : 'Space by space'}</h2>
          <p>Explore the details that give each space its character.</p>
        </div>
        <ProjectPhotoStories stories={stories}/>
      </section>
      <section className={s.materials} aria-labelledby="material-palette">
        <div><p className={s.kicker}>Finishing details</p><h2 id="material-palette">Material palette</h2></div>
        <ul>{project.palette.map(material => <li key={material}>{material}</li>)}</ul>
      </section>
      {related.length > 0 && <section className={s.related} aria-labelledby="related-projects">
        <p className={s.kicker}>Continue exploring</p><h2 id="related-projects">More projects</h2>
        <div className={s.relatedGrid}>{related.map(p => <Link key={p.slug} href={`/projects/${p.slug}#top`}>
          <div className={s.relatedImage}><Image src={p.image} alt="" fill sizes="(min-width: 768px) 30vw, 90vw" className={s.heroImage}/></div>
          <span>{p.title}{p.visualisation && ' · 3D'} <ArrowUpRight size={17}/></span>
        </Link>)}</div>
      </section>}
      <section className={s.cta}>
        <p className={s.kicker}>Lhasa Interiors</p>
        <h2>{invitation}</h2>
        <p>Discuss your space, material preferences and design priorities with our studio.</p>
        <div><Link href="/consultation">{project.visualisation ? 'Discuss a Similar Project' : 'Book a Consultation'} <ArrowUpRight size={17}/></Link>
          <Link href="/get-a-quote">Get a Quote <ArrowUpRight size={17}/></Link>
          <a href="https://wa.me/918448333561" target="_blank" rel="noreferrer">WhatsApp Studio <ArrowUpRight size={17}/></a></div>
      </section>
    </div>
  </main>;
}
