import { cross, norm } from "./math";
import { SNOWTROOPER } from "./snowtrooper";

// The formations the spheres flow along. Closed curves are resampled by arc length; the tube frame uses a fixed Z
// reference (valid while the tangent never points along Z), so there is no seam.





function buildCurve(fn                     , tubeR        , M = 720)        {
  const raw         = [], D = 4096; let len = 0; const cum = [0];
  for (let i = 0; i <= D; i++) raw.push(fn(i / D * Math.PI * 2));
  for (let i = 1; i <= D; i++) { len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]); cum.push(len); }
  const P = new Float32Array(M * 3), Nn = new Float32Array(M * 3), B = new Float32Array(M * 3);
  let j = 0;
  for (let i = 0; i < M; i++) {
    const s = i / M * len; while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), a = raw[j], b = raw[j + 1];
    const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    const T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const n = norm(cross(T, [0, 0, 1])), bn = cross(T, n);
    P.set(p, i * 3); Nn.set(n, i * 3); B.set(bn, i * 3);
  }
  return { P, N: Nn, B, M, len, tubeR };
}

export const FORMS                  = [
  // 0 — infinity: a lemniscate whose two passes through the centre are lifted apart in Z,
  //     i.e. an oval twisted once into a figure eight.
  buildCurve((t) => { const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s; return [3.45 * c / d, 1.32 * 3.45 * s * c / d, 0.92 * s]; }, 0.53),
  // 1 — trefoil knot
  buildCurve((t) => [0.95 * (Math.sin(t) + 2 * Math.sin(2 * t)), 0.95 * (Math.cos(t) - 2 * Math.cos(2 * t)), -1.1 * Math.sin(3 * t)], 0.46),
  // 2 — halo: a wavy ring
  buildCurve((t) => [2.75 * Math.cos(t), 2.2 * Math.sin(t), 0.55 * Math.sin(3 * t)], 0.6),
  // 3 — orb (handled analytically)
  { orb: true, radius: 2.2 },
  // 4 — heart: a softened cleft and tip keep the tube frame continuous.
  {
    ...buildCurve((t) => {
      const s = Math.sin(t);
      return [
        0.18 * s * (2.7 + 13.3 * s * s),
        0.17 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.6),
        0,
      ];
    }, 0.32),
    portraitUpright: true,
  },
  { samples: SNOWTROOPER, portraitUpright: true },
];
