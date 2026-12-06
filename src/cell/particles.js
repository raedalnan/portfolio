import { CFG } from "./config";
import { cross, norm } from "./math";

// The orbiting particles: comet-like streams with a dense head and a fraying tail, plus ambient dust. Each point is
// only its orbit (two basis vectors, radius, phase, speed, seed, size, tone, wobble); the GPU moves it (PART_VS).
export const PS = 13; // floats per particle

export function buildParticles(rnd              ) {
  const PC = CFG.particles, PN = PC.streams * PC.perStream + PC.dust, pd = new Float32Array(PN * PS);
  const basis = (n      )               => { const e1 = norm(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [e1, cross(n, e1)]; };
  let pi = 0;
  const putP = (e1      , e2      , radius        , phase        , speed        , size        , tone        , wob        ) => {
    pd.set([...e1, ...e2, radius, phase, speed, rnd(), size, tone, wob], pi * PS); pi++;
  };
  for (let s = 0; s < PC.streams; s++) {                       // comet-like streams with a dense head and a fraying tail
    const n = norm([(rnd() - 0.5) * 1.3, 1, (rnd() - 0.5) * 1.3]), [e1, e2] = basis(n);
    const R = 3.0 + rnd() * 3.2, speed = (0.10 + rnd() * 0.16) * (rnd() < 0.8 ? 1 : -1), head = rnd() * 6.283, arc = 1.1 + rnd() * 1.9;
    const tone = rnd() < 0.7 ? rnd() * 0.5 : 0.5 + rnd() * 0.28;
    for (let k = 0; k < PC.perStream; k++) {
      const t = Math.pow(rnd(), 1.7), spread = 0.02 + t * 0.34 * rnd();
      putP(e1, e2, R + (rnd() - 0.5) * (0.04 + t * 0.5), head - Math.sign(speed) * t * arc, speed, 0.016 + rnd() * 0.030 * (1 - t * 0.5), rnd() < 0.85 ? tone : rnd(), spread);
    }
  }
  for (let k = 0; k < PC.dust; k++) {                          // ambient dust
    const n = norm([rnd() - 0.5, (rnd() - 0.5) * 2.2, rnd() - 0.5]), [e1, e2] = basis(n);
    putP(e1, e2, 2.4 + Math.pow(rnd(), 1.4) * 9.5, rnd() * 6.283, 0.015 + rnd() * 0.06, rnd() < 0.04 ? 0.07 + rnd() * 0.06 : 0.012 + rnd() * 0.028, rnd() < 0.45 ? 0.8 + rnd() * 0.2 : rnd() * 0.78, 0.15 + rnd() * 0.25);
  }
  return { data: pd, count: PN };
}
