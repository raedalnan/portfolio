'use client';

import dynamic from 'next/dynamic';
import { Component, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const PreviewScene = dynamic(() => import('./PreviewScene'), { ssr: false });
const ActivePreview = createContext(null);

export function PreviewProvider({ children }) {
  const [active, setActive] = useState(null);
  return <ActivePreview.Provider value={{ active, setActive }}>{children}</ActivePreview.Provider>;
}

export function HeroMedia() {
  const { active } = useContext(ActivePreview);
  const viewport = useRef(null);
  const scene = useRef(null);
  const shouldRun = useRef(false);
  const [visible, setVisible] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [requested, setRequested] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [formation, setFormation] = useState(1);

  useEffect(() => {
    const node = viewport.current;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    /** @typedef {EventTarget & { saveData?: boolean, effectiveType?: string }} NetworkConnection */
    const { connection } = /** @type {Navigator & { connection?: NetworkConnection }} */ (navigator);
    const update = () => setAllowed(!preference.matches && !connection?.saveData &&
      !['slow-2g', '2g', '3g'].includes(connection?.effectiveType));
    update();
    observer.observe(node);
    preference.addEventListener('change', update);
    connection?.addEventListener('change', update);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', update);
      connection?.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (visible && allowed && active === null) setRequested(true);
  }, [visible, allowed, active]);

  useEffect(() => {
    const canPlay = visible && allowed && active === null && !failed;
    const sync = () => {
      shouldRun.current = canPlay && !document.hidden;
      if (shouldRun.current) scene.current?.play();
      else scene.current?.pause();
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [visible, allowed, active, failed]);

  useEffect(() => {
    if (!requested || failed) return;
    let cancelled = false;
    const node = viewport.current;
    import('./cell/preview').then(({ mountCell }) => {
      if (cancelled) return;
      scene.current = mountCell(node, () => setReady(true), () => setFailed(true));
      if (shouldRun.current) scene.current?.play();
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [requested, failed]);

  return <figure className="editorial-hero-media">
    <div className="editorial-hero-viewport" data-live={allowed && ready && !failed} ref={viewport}>
      <img src="/previews/cell.webp" width="600" height="600" alt="Cell.core’s looping particle formation" />
    </div>
    <figcaption>
      <span>Interactive by nature</span>
      {allowed && ready && !failed && <button type="button" onClick={() => setFormation(scene.current.next())}>
        Change formation<span className="sr-only"> (current formation {formation})</span>
      </button>}
    </figcaption>
  </figure>;
}

class PreviewBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFailure();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function ProjectMedia({ slug, title, thumbnail, interactive }) {
  if (!interactive) return <div className="editorial-project-media"><img {...thumbnail} /></div>;
  return <InteractiveMedia slug={slug} title={title} thumbnail={thumbnail} />;
}

function InteractiveMedia({ slug, title, thumbnail }) {
  const { active, setActive } = useContext(ActivePreview);
  const [hydrated, setHydrated] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const running = active === slug;

  useEffect(() => setHydrated(true), []);

  function activate() {
    setReady(false);
    setFailed(false);
    setActive(running ? null : slug);
  }

  const failure = useCallback(() => {
    setReady(false);
    setFailed(true);
    setActive(current => current === slug ? null : current);
  }, [slug, setActive]);
  const markReady = useCallback(() => setReady(true), []);

  return <div className="editorial-project-media">
    <img {...thumbnail} />
    {running && <div className="scene-canvas" data-ready={ready}>
      <PreviewBoundary onFailure={failure}>
        <PreviewScene slug={slug} onReady={markReady} onFailure={failure} />
      </PreviewBoundary>
    </div>}
    {hydrated && <button className="try-preview" type="button" aria-pressed={running} aria-label={(running ? 'Close 3D preview of ' : 'Try 3D preview of ') + title} onClick={activate}>
      {running ? 'Close 3D' : 'Try 3D'}
    </button>}
    {((running && !ready) || failed) && <p className="preview-status" role="status">{failed ? '3D preview unavailable.' : 'Loading 3D…'}</p>}
  </div>;
}
