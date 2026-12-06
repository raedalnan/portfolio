

/** The scene's seeded random numbers: every run (and every __render replay) draws the same sequence. */
export function makeRng(seed = 1234567)               {
  let s = seed;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)), (s ^= s >>> 16) >>> 0) / 4294967296;
}
export const clamp = (x        , a        , b        ) => Math.min(b, Math.max(a, x));
export const smooth = (a        , b        , x        ) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const cross = (a                   , b                   )       => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a                   )       => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const dot = (a                   , b                   ) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** R = Ry · Rx · Rz, column-major. */
export function rot3(ax        , ay        , az        )               {
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
  return new Float32Array([
    cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
    -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
    sy * cx, -sx, cy * cx,
  ]);
}
