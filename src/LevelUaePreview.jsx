'use client';

import { useEffect, useRef, useState } from 'react';
import ArrowIcon from './ArrowIcon';
import { projectThumbnails } from './portfolio-projects';

const slides = [
  { label: 'Cover', ...projectThumbnails['level-uae'] },
  { label: 'Homepage', src: '/previews/level-uae-home.webp', width: 960, height: 711,
    alt: 'Level UAE homepage introducing the Dubai engineering consultancy' },
  { label: 'BIM Solutions', src: '/previews/level-uae-bim.webp', width: 960, height: 711,
    alt: 'Level UAE’s Building Information Modeling solutions page' },
  { label: 'Projects', src: '/previews/level-uae-projects.webp', width: 960, height: 711,
    alt: 'Level UAE’s project portfolio page' },
];

export default function LevelUaePreview() {
  const track = useRef(null);
  const [hydrated, setHydrated] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => setHydrated(true), []);

  function move(offset) {
    const slide = (active + offset + slides.length) % slides.length;
    const viewport = track.current;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewport.scrollTo({ left: slide * viewport.clientWidth, behavior: reducedMotion ? 'instant' : 'smooth' });
  }

  return <section className="level-preview" aria-label="Level UAE website preview">
    <div className="editorial-project-media level-preview-track" ref={track} tabIndex={0}
      aria-label="Website screenshots" onScroll={event => {
        const viewport = event.currentTarget;
        setActive(Math.min(slides.length - 1, Math.max(0, Math.round(viewport.scrollLeft / viewport.clientWidth))));
      }}>
      {slides.map(({ label, ...image }) => <img key={label} {...image} />)}
    </div>
    {hydrated && <div className="level-preview-controls">
      <span role="status">{slides[active].label} <span className="level-preview-count">{active + 1}/{slides.length}</span></span>
      <div>
        <button type="button" onClick={() => move(-1)} aria-label="Previous Level UAE screenshot"><ArrowIcon direction="left" /></button>
        <button type="button" onClick={() => move(1)} aria-label="Next Level UAE screenshot"><ArrowIcon /></button>
      </div>
    </div>}
  </section>;
}
