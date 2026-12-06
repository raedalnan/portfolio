import { makeRng } from './math';
import { buildParticles } from './particles';
import { createRenderer } from './renderer';
import { createSim } from './sim';

export function mountCell(viewport, onReady, onFailure) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  viewport.appendChild(canvas);
  const input = {
    ptr: { x: 0, y: 0, sx: 0, sy: 0, active: 0, inside: false, strength: 0 },
    holdKey: false,
    holdPtr: false,
  };
  const seed = makeRng();
  const sim = createSim(seed, false, input);
  sim.settle();
  const particles = buildParticles(seed);
  const renderer = createRenderer(canvas, sim.N, particles.data, particles.count);
  if (!renderer) {
    canvas.remove();
    onFailure();
    return;
  }

  let raf = 0;
  let last = 0;
  let firstFrame = true;
  let elapsed = 0;
  const listeners = new AbortController();
  const { signal } = listeners;
  const scale = 0.91;

  function release() {
    input.holdPtr = false;
    input.ptr.inside = false;
  }

  function move(event) {
    const rect = canvas.getBoundingClientRect();
    input.ptr.x = ((event.clientX - rect.left) / rect.width * 2 - 1) / scale;
    input.ptr.y = (1 - (event.clientY - rect.top) / rect.height * 2) / scale;
    input.ptr.inside = true;
    input.ptr.active = elapsed;
  }

  viewport.addEventListener('pointermove', move, { signal });
  viewport.addEventListener('pointerdown', event => {
    move(event);
    input.holdPtr = true;
  }, { signal });
  for (const event of ['pointerleave', 'pointercancel', 'pointerup']) {
    viewport.addEventListener(event, release, { signal });
  }
  window.addEventListener('blur', release, { signal });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cancelAnimationFrame(raf);
    onFailure();
  }, { signal });

  function draw(now) {
    try {
      const dt = Math.min((now - (last || now)) / 1000, 1 / 30);
      elapsed += dt * 1000;
      last = now;
      renderer.resize(0.85);
      const [width, height] = renderer.size();
      sim.step(dt, dt, elapsed, width, height);
      renderer.draw(sim.S, sim.S.inst, 1, { x: 0, y: 0, scale });
      if (firstFrame) {
        firstFrame = false;
        onReady();
      }
      raf = requestAnimationFrame(draw);
    } catch {
      onFailure();
    }
  }

  return {
    next() {
      sim.nextFormation();
      return sim.form + 1;
    },
    play() {
      if (!raf) raf = requestAnimationFrame(draw);
    },
    pause() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      release();
    },
    dispose() {
      this.pause();
      listeners.abort();
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
