'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import s from './ProjectDetail.module.css';

type Story = { name: string; description: string; image: string };

export function ProjectPhotoStories({ stories }: { stories: Story[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  function move(direction: number) {
    setActive(index => (index + direction + stories.length) % stories.length);
  }
  return <>
    <div className={s.stories}>{stories.map((story, index) => <article key={story.name} className={s.story}>
      <button type="button" className={s.storyImage} aria-label={'Enlarge image of ' + story.name}
        onClick={() => { setActive(index); dialog.current?.showModal(); }}>
        <Image src={story.image} alt={story.name} fill sizes="(min-width: 768px) 55vw, 95vw" className={s.heroImage}/>
        <span><Expand size={17}/></span>
      </button>
      <div className={s.storyCopy}>
        <p className={s.kicker}>Space {String(index + 1).padStart(2, '0')}</p>
        <h3>{story.name}</h3>
        <p>{story.description}</p>
      </div>
    </article>)}</div>
    {stories.length > 0 && <dialog ref={dialog} className={s.dialog} aria-label="Project image gallery"
      onKeyDown={e => { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); }}>
      <button type="button" className={s.close} aria-label="Close gallery" onClick={() => dialog.current?.close()}><X/></button>
      <div className={s.lightboxImage}><Image src={stories[active].image} alt={stories[active].name} fill sizes="90vw" className={s.lightboxPhoto}/></div>
      <div className={s.galleryControls}>
        <button type="button" aria-label="Previous image" onClick={() => move(-1)}><ChevronLeft/></button>
        <span aria-live="polite">{stories[active].name} · {active + 1} / {stories.length}</span>
        <button type="button" aria-label="Next image" onClick={() => move(1)}><ChevronRight/></button>
      </div>
    </dialog>}
  </>;
}
