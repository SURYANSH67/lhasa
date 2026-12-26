'use client';

import { useState } from 'react';
import { DetectCity } from './DetectCity';

const cities = ['Delhi', 'New Delhi', 'Noida', 'Greater Noida', 'Greater Noida West', 'Gurugram', 'Ghaziabad', 'Faridabad'];

export function ProjectCity({ city, setCity, disabled }: {
  city: string; setCity: (city: string) => void; disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const query = city.trim().toLowerCase().replace('gurgaon', 'gurugram');
  const matches = cities.filter(name => name.toLowerCase().includes(query));
  const expanded = open && matches.length > 0;

  function choose(name: string) {
    setCity(name);
    setOpen(false);
    setIndex(-1);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <label htmlFor="callback-city">Project city</label>
        <DetectCity value={city} onCity={choose} disabled={disabled} />
      </div>
      <div className="relative">
        <input id="callback-city" name="city" value={city} required maxLength={120} pattern=".*\S.*"
          placeholder="Type a city or choose from the list" autoComplete="off"
          role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls="city-options"
          aria-activedescendant={expanded && index >= 0 ? 'city-option-' + index : undefined}
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
          onBlur={() => { setOpen(false); setIndex(-1); }}
          onChange={event => { setCity(event.target.value); setIndex(-1); setOpen(true); }}
          onKeyDown={event => {
            if (event.key === 'Escape' && expanded) {
              event.preventDefault();
              setOpen(false);
              setIndex(-1);
            } else if (event.key === 'Enter' && expanded && index >= 0) {
              event.preventDefault();
              choose(matches[index]);
            } else if (matches.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
              event.preventDefault();
              const next = event.key === 'ArrowDown' ? (index + 1) % matches.length
                : index <= 0 ? matches.length - 1 : index - 1;
              setOpen(true);
              setIndex(next);
              requestAnimationFrame(() => document.getElementById('city-option-' + next)?.scrollIntoView({ block: 'nearest' }));
            }
          }} />
        <ul id="city-options" role="listbox" aria-label="Suggested cities" hidden={!expanded}
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-44 overflow-y-auto overscroll-contain rounded-xl border border-sand-beige bg-white shadow-lg">
          {matches.map((name, i) => (
            <li key={name} id={'city-option-' + i} role="option" aria-selected={index === i}
              className="cursor-pointer px-4 py-3 hover:bg-warm-ivory aria-selected:bg-sand-beige"
              onMouseDown={event => event.preventDefault()} onClick={() => choose(name)}>{name}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
