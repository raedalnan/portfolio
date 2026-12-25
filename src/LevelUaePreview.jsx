'use client';

import { useEffect, useRef, useState } from 'react';
import ArrowIcon from './ArrowIcon';

const slides = [
  ['home', 'Homepage', 'Level UAE homepage introducing the Dubai engineering consultancy'],
  ['bim', 'BIM Solutions', 'Level UAE’s Building Information Modeling solutions page'],
  ['projects', 'Projects', 'Level UAE’s project portfolio page'],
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
      {slides.map(([id, , alt]) =>
        <img key={id} src={'/previews/level-uae-' + id + '.webp'} alt={alt} width="960" height="711" />
      )}
    </div>
    {hydrated && <div className="level-preview-controls">
      <span role="status">{slides[active][1]} <span className="level-preview-count">{active + 1}/{slides.length}</span></span>
      <div>
        <button type="button" onClick={() => move(-1)} aria-label="Previous Level UAE screenshot"><ArrowIcon direction="left" /></button>
        <button type="button" onClick={() => move(1)} aria-label="Next Level UAE screenshot"><ArrowIcon /></button>
      </div>
    </div>}
  </section>;
}
