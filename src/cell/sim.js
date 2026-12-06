import { BASE_TABLE, BURST_TABLE, CFG, TONE_TABLE } from "./config";
import { FORMS } from "./forms";
import { clamp, cross, dot, norm, rot3, smooth } from "./math";

// The spheres: each one rides its own lane along the current formation, pulled there by a spring, pushed by the
// cursor, kept in order inside its lane and never allowed to overlap another (every sphere is a capsule). step()
// also places the camera, so the renderer only draws what it is handed.

export const STRIDE = 11; // per-instance floats: position 3, capsule axis 3, radius 1, colour 3, heat 1

/** What the page feeds the simulation: the pointer in clip space and whether a burst is being held. */






/** What one step hands the renderer (and the gauge). */







export function createSim(rnd              , reduced         , input       ) {
  const K = CFG.rings, J = CFG.lanes, N = K * J;
  let form = 0;
  let previousPortraitTurn = true;
  let previousSurface = false;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  const heat = new Float32Array(N), cur = new Float32Array(N), bst = new Float32Array(N), boost = new Float32Array(N);
  const uAcc = new Float64Array(N);                       // each sphere's own (unwrapped) position along the track
  const axisV = new Float32Array(N * 3), prevT = new Float32Array(N * 3), rad = new Float32Array(N), hlen = new Float32Array(N);
  const sU = new Float32Array(N), sV = new Float32Array(N), sLane = new Float32Array(N), sJit = new Float32Array(N), sRad = new Float32Array(N);
  const sBase = new Float32Array(N * 3), sTone = new Float32Array(N * 3), sBurst = new Float32Array(N * 3), sDelay = new Float32Array(N), sOrb = new Float32Array(N * 3);
  const laneSpeed = Array.from({ length: J }, () => 0.78 + rnd() * 0.44);
  const pick = (table                                       )      => { let r = rnd(); for (const [w, c] of table) { if ((r -= w) <= 0) return c; } return table[0][1]; };
  let freshTargets = true;
  for (let k = 0, i = 0; k < K; k++) for (let j = 0; j < J; j++, i++) {
    uAcc[i] = sU[i] = (k + (rnd() - 0.5) * 0.1) / K;
    sV[i] = (j + 0.5 * (k & 1)) / J * Math.PI * 2;
    sLane[i] = laneSpeed[j];
    sJit[i] = (rnd() - 0.5) * 0.04;
    sRad[i] = CFG.sphereR * (0.9 + rnd() * 0.2);
    sDelay[i] = 0.7 + rnd() * 1.6;
    sBase.set(pick(BASE_TABLE), i * 3);
    sTone.set(pick(TONE_TABLE), i * 3);
    sBurst.set(pick(BURST_TABLE), i * 3);
    const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996323;       // fibonacci sphere
    sOrb.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
    // intro: start scattered, the springs pull everything into shape
    const d = norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]), R = reduced ? 0 : 7 + rnd() * 7;
    pos.set([d[0] * R, d[1] * R, d[2] * R], i * 3);
  }
  const introPositions = pos.slice();

  const tgt       = [0, 0, 0], TWIST = Math.PI * 2;      // lanes are closed helices: one turn around the tube per loop
  function target(i        , time        , burst        ) {
    const F = FORMS[form], travel = uAcc[i] - sU[i];
    if ("samples" in F) {
      const offset = i * 4;
      const breathe = 1 + 0.012 * Math.sin(time * 0.8) + 0.08 * burst;
      tgt[0] = F.samples[offset] * breathe;
      tgt[1] = F.samples[offset + 1] * breathe;
      tgt[2] = F.samples[offset + 2] * breathe;
      return;
    }
    const breathe = 1 + 0.05 * Math.sin(uAcc[i] * Math.PI * 4 - time * 0.8) + 0.12 * burst;
    if (F.orb) {
      const a = travel * Math.PI * 2 * 1.6, c = Math.cos(a), s = Math.sin(a), o = i * 3;
      const R = F.radius * breathe + sJit[i];
      tgt[0] = (sOrb[o] * c + sOrb[o + 2] * s) * R; tgt[1] = sOrb[o + 1] * R; tgt[2] = (-sOrb[o] * s + sOrb[o + 2] * c) * R;
      return;
    }
    const u = uAcc[i] - Math.floor(uAcc[i]);
    const x = u * F.M, i0 = Math.floor(x) % F.M, i1 = (i0 + 1) % F.M, f = x - Math.floor(x), a = i0 * 3, b = i1 * 3;
    const v = sV[i] + TWIST * travel + time * 0.1, cv = Math.cos(v), sv = Math.sin(v);
    const r = F.tubeR * breathe + sJit[i];
    for (let c = 0; c < 3; c++) {
      const p = F.P[a + c] + (F.P[b + c] - F.P[a + c]) * f;
      const n = F.N[a + c] + (F.N[b + c] - F.N[a + c]) * f;
      const bn = F.B[a + c] + (F.B[b + c] - F.B[a + c]) * f;
      tgt[c] = p + (n * cv + bn * sv) * r;
    }
  }

  /* collisions — every sphere is a capsule (segment + radius); overlaps are pushed apart each frame */
  const CELL = 1.0, HSZ = 4096, head = new Int32Array(HSZ), nxt = new Int32Array(N), cell = new Int32Array(N * 3);
  const hkey = (x        , y        , z        ) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (HSZ - 1);
  const cn       = [0, 0, 0], PAIRS = N * 40, pairs = new Int32Array(PAIRS * 2);
  function capsuleDist(i        , j        ) {            // closest distance between the two capsule axes; cn = direction j → i
    const oi = i * 3, oj = j * 3;
    const d1x = 2 * axisV[oi], d1y = 2 * axisV[oi + 1], d1z = 2 * axisV[oi + 2], d2x = 2 * axisV[oj], d2y = 2 * axisV[oj + 1], d2z = 2 * axisV[oj + 2];
    const p1x = pos[oi] - axisV[oi], p1y = pos[oi + 1] - axisV[oi + 1], p1z = pos[oi + 2] - axisV[oi + 2];
    const p2x = pos[oj] - axisV[oj], p2y = pos[oj + 1] - axisV[oj + 1], p2z = pos[oj + 2] - axisV[oj + 2];
    const rx = p1x - p2x, ry = p1y - p2y, rz = p1z - p2z;
    const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz, EPS = 1e-9;
    let s = 0, t = 0;
    if (a <= EPS && e <= EPS) { /* two spheres */ }
    else if (a <= EPS) t = clamp(f / e, 0, 1);
    else {
      const c = d1x * rx + d1y * ry + d1z * rz;
      if (e <= EPS) s = clamp(-c / a, 0, 1);
      else {
        const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b;
        s = den > EPS ? clamp((b * f - c * e) / den, 0, 1) : 0.5;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
      }
    }
    cn[0] = rx + d1x * s - d2x * t; cn[1] = ry + d1y * s - d2y * t; cn[2] = rz + d1z * s - d2z * t;
    return Math.hypot(cn[0], cn[1], cn[2]);
  }
  function collide(iters        ) {
    head.fill(-1);
    for (let i = 0; i < N; i++) {
      const o = i * 3, x = Math.floor(pos[o] / CELL), y = Math.floor(pos[o + 1] / CELL), z = Math.floor(pos[o + 2] / CELL), h = hkey(x, y, z);
      cell[o] = x; cell[o + 1] = y; cell[o + 2] = z; nxt[i] = head[h]; head[h] = i;
    }
    let np = 0;
    for (let i = 0; i < N; i++) {
      const oi = i * 3, reachI = rad[i] + hlen[i];
      for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        for (let j = head[hkey(cell[oi] + dx, cell[oi + 1] + dy, cell[oi + 2] + dz)]; j >= 0; j = nxt[j]) {
          if (j <= i || np >= PAIRS) continue;
          const oj = j * 3, ex = pos[oi] - pos[oj], ey = pos[oi + 1] - pos[oj + 1], ez = pos[oi + 2] - pos[oj + 2], reach = reachI + rad[j] + hlen[j] + 0.3;
          if (ex * ex + ey * ey + ez * ez <= reach * reach) { pairs[np * 2] = i; pairs[np * 2 + 1] = j; np++; }
        }
      }
    }
    for (let it = 0; it < iters; it++) for (let q = 0; q < np; q++) {
      const i = pairs[q * 2], j = pairs[q * 2 + 1], oi = i * 3, oj = j * 3;
      let d = capsuleDist(i, j); const min = (rad[i] + rad[j]) * 1.04;
      if (d >= min) continue;
      if (d < 1e-6) { cn[0] = (pos[oi] - pos[oj]) || 1e-3; cn[1] = pos[oi + 1] - pos[oj + 1]; cn[2] = pos[oi + 2] - pos[oj + 2]; d = Math.hypot(cn[0], cn[1], cn[2]); }
      const nx = cn[0] / d, ny = cn[1] / d, nz = cn[2] / d, corr = (min - d) * 0.5;
      pos[oi] += nx * corr; pos[oi + 1] += ny * corr; pos[oi + 2] += nz * corr;
      pos[oj] -= nx * corr; pos[oj + 1] -= ny * corr; pos[oj + 2] -= nz * corr;
      const vn = (vel[oi] - vel[oj]) * nx + (vel[oi + 1] - vel[oj + 1]) * ny + (vel[oi + 2] - vel[oj + 2]) * nz;
      if (vn < 0) { const k = vn * 0.5; vel[oi] -= nx * k; vel[oi + 1] -= ny * k; vel[oi + 2] -= nz * k; vel[oj] += nx * k; vel[oj + 1] += ny * k; vel[oj + 2] += nz * k; }
    }
  }

  function settle() {
    for (let i = 0; i < N; i++) {
      target(i, time, burstS);
      pos.set(tgt, i * 3);
    }
    collide(6);
    age = 2.6;
  }

  /** Select the next formation and prepare its starting positions. */
  function nextFormation(mode                                 = "scatter") {
    previousPortraitTurn = !FORMS[form].portraitUpright;
    previousSurface = "samples" in FORMS[form];
    form = (form + 1) % FORMS.length;
    const F = FORMS[form];
    if ("samples" in F) {
      axisV.fill(0);
      hlen.fill(0);
      for (let i = 0; i < N; i++) rad[i] = F.samples[i * 4 + 3];
    }
    freshTargets = true;
    if (mode !== "scatter") {
      vel.fill(0);
      axisV.fill(0);
      hlen.fill(0);
      if (!("samples" in F)) rad.set(sRad);
      if (mode === "intro") {
        pos.set(introPositions);
        age = 0;
      } else {
        settle();
      }
      return form;
    }
    for (let i = 0; i < N; i++) {
      const o = i * 3, l = Math.hypot(pos[o], pos[o + 1], pos[o + 2]) || 1, k = 1.5 + rnd() * 3.5;
      vel[o] += pos[o] / l * k + (rnd() - 0.5) * 4; vel[o + 1] += pos[o + 1] / l * k + (rnd() - 0.5) * 4; vel[o + 2] += pos[o + 2] / l * k + (rnd() - 0.5) * 4;
      cur[i] = Math.max(cur[i], rnd() * 0.9);
    }
    return form;
  }

  /* ───────────── one step ───────────── */
  const view = new Float32Array(16), proj = new Float32Array(16), inst = new Float32Array(N * STRIDE);
  let time = 0, partT = 0, burstS = 0, age = 0;
  const S        = { aspect: 1, tanH: 1, eye: [0, 0, 10], focus: 10, R: rot3(0, 0, 0), burst: 0, view, proj, inst, time: 0, partT: 0 };
  const ptr = input.ptr;

  /** Advances the scene by dt (simulated) / rawDt (wall) seconds. `now` is in ms. Returns the share of awake spheres. */
  function step(dt        , rawDt        , now        , W        , H        , flightProgress = 1)         {
    const burst = (input.holdKey || input.holdPtr) ? 1 : 0;
    burstS += (burst - burstS) * (1 - Math.exp(-dt * (burst ? 3.2 : 1.6)));
    time += dt; age += dt;
    partT += dt * (1 + 5 * burstS);

    /* camera */
    const aspect = (W / H) || 1, portrait = aspect < 0.85;
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-rawDt * 3)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-rawDt * 3));
    const tanH = Math.tan(CFG.fov / 2);
    const D = CFG.camDist * Math.max(1, (portrait ? 0.9 : 1.5) / aspect);
    const eye       = [ptr.sx * 1.1, 0.25 + ptr.sy * 0.7, D];
    const f = norm([-eye[0], -eye[1], -eye[2]]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    view.set([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);
    const shiftX = portrait ? 0 : 0.04, shiftY = portrait ? 0.13 : 0.10, near = 0.5, far = 80;
    proj.set([1 / (tanH * aspect), 0, 0, 0, 0, 1 / tanH, 0, 0, -shiftX, -shiftY, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
    const focus = Math.hypot(eye[0], eye[1], eye[2]);

    /* the whole formation sways rather than spins, so the ∞ stays readable */
    const F = FORMS[form];
    const turn = F.portraitUpright ? 0 : 1;
    const portraitTurn = portrait ? (Number(previousPortraitTurn) * (1 - flightProgress) + turn * flightProgress) * Math.PI / 2 : 0;
    const surface = Number(previousSurface) * (1 - flightProgress) + Number("samples" in F) * flightProgress;
    const R = rot3(
      0.26 - 0.17 * surface + Math.sin(time * 0.17 + 1) * (0.13 - 0.09 * surface),
      Math.sin(time * 0.21) * (0.55 - 0.23 * surface),
      -0.10 + 0.08 * surface + Math.sin(time * 0.13) * (0.06 - 0.04 * surface) + portraitTurn,
    );

    /* cursor ray, brought into the formation's local space */
    const idle = (now - ptr.active) / 1000;
    ptr.strength += ((ptr.inside && idle < 4 ? 1 : 0) - ptr.strength) * (1 - Math.exp(-rawDt * 4));
    const xv = (ptr.x - shiftX) * tanH * aspect, yv = (ptr.y - shiftY) * tanH;
    const dw = norm([r[0] * xv + u[0] * yv + f[0], r[1] * xv + u[1] * yv + f[1], r[2] * xv + u[2] * yv + f[2]]);
    const tl = (v      )       => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];   // Rᵀ·v
    const ro = tl(eye), rd = tl(dw);

    /* spheres */
    const k = CFG.spring * smooth(0, 2.6, age + (reduced ? 9 : 0)) + 0.6, c = CFG.damping, Rc = CFG.cursorRadius, Rs = Rc * 1.9;
    const cool = Math.exp(-dt / 2.4), hover = ptr.strength > 0.01;
    let sum = 0;

    // 1 — travel along the track. Speed depends on where a sphere is: under the cursor the lane runs
    //     several times faster, so spheres there pull apart from each other (same flux, lower density).
    for (let i = 0; i < N; i++) {
      const o = i * 3; let prox = 0;
      if (hover) {
        const wx = pos[o] - ro[0], wy = pos[o + 1] - ro[1], wz = pos[o + 2] - ro[2], t = wx * rd[0] + wy * rd[1] + wz * rd[2];
        prox = smooth(Rs, Rc * 0.9, Math.hypot(wx - rd[0] * t, wy - rd[1] * t, wz - rd[2] * t)) * ptr.strength;
      }
      boost[i] += (prox - boost[i]) * (1 - Math.exp(-dt * (prox > boost[i] ? 7 : 2.2)));
      if (boost[i] > cur[i]) cur[i] = boost[i];             // whatever speeds up also wakes up
      uAcc[i] += dt * CFG.flow * sLane[i] * (1 + CFG.burstFlow * burstS + CFG.hoverFlow * boost[i]);
    }
    // keep the order inside every lane: nobody overtakes, and gaps slowly even out again
    const minGap = 0.7 / K, even = (1 - Math.exp(-dt * 0.5)) * 0.25;
    for (let it = 0; it < 2; it++) for (let i = 0; i < N; i++) {
      const w = i + J < N ? 0 : 1, nx = w ? i + J - N : i + J, gap = uAcc[nx] + w - uAcc[i];
      if (gap < minGap) { const m = (minGap - gap) * 0.5; uAcc[i] -= m; uAcc[nx] += m; }
    }
    for (let i = 0; i < N; i++) {
      const w = i + J < N ? 0 : 1, nx = w ? i + J - N : i + J, wb = i - J >= 0 ? 0 : 1, pv = wb ? i - J + N : i - J;
      uAcc[i] += even * ((uAcc[nx] + w - uAcc[i]) - (uAcc[i] - uAcc[pv] + wb));
    }

    // 2 — springs toward the track, cursor pushes outward like a repelling pole
    const follow = 1 - Math.exp(-dt * 9);
    for (let i = 0; i < N; i++) {
      const o = i * 3;
      target(i, time, burstS);
      const px = pos[o], py = pos[o + 1], pz = pos[o + 2];
      let vx = vel[o], vy = vel[o + 1], vz = vel[o + 2];
      let ax = k * (tgt[0] - px) - c * vx, ay = k * (tgt[1] - py) - c * vy, az = k * (tgt[2] - pz) - c * vz;
      if (hover) {
        const wx = px - ro[0], wy = py - ro[1], wz = pz - ro[2], t = wx * rd[0] + wy * rd[1] + wz * rd[2];
        const cx = wx - rd[0] * t, cy = wy - rd[1] * t, cz = wz - rd[2] * t, d = Math.hypot(cx, cy, cz);
        if (d < Rc && d > 1e-4) {
          const fo = 1 - d / Rc, push = fo * fo * CFG.cursorPush * ptr.strength / d;
          ax += cx * push; ay += cy * push; az += cz * push;
          cur[i] = Math.max(cur[i], Math.min(1, fo * 1.6) * ptr.strength);
        }
      }
      vx += ax * dt; vy += ay * dt; vz += az * dt;
      pos[o] = px + vx * dt; pos[o + 1] = py + vy * dt; pos[o + 2] = pz + vz * dt; vel[o] = vx; vel[o + 1] = vy; vel[o + 2] = vz;

      // stretch: along the direction the sphere travels on its track, by how fast it travels there
      if (!("samples" in F) && dt > 0 && !freshTargets) {
        const tx = (tgt[0] - prevT[o]) / dt, ty = (tgt[1] - prevT[o + 1]) / dt, tz = (tgt[2] - prevT[o + 2]) / dt, sp = Math.hypot(tx, ty, tz);
        const g = sp > 1e-5 ? clamp((sp - 0.36) * 0.17, 0, 0.30) / sp : 0;
        axisV[o] += (tx * g - axisV[o]) * follow; axisV[o + 1] += (ty * g - axisV[o + 1]) * follow; axisV[o + 2] += (tz * g - axisV[o + 2]) * follow;
      }
      prevT[o] = tgt[0]; prevT[o + 1] = tgt[1]; prevT[o + 2] = tgt[2];
      const hl = Math.hypot(axisV[o], axisV[o + 1], axisV[o + 2]);
      hlen[i] = hl;
      rad[i] = "samples" in F ? F.samples[i * 4 + 3] : sRad[i] * (1 - 0.9 * hl);

      // colour: slow waves wander over the surface, the cursor wakes what it touches
      const wave = Math.sin(tgt[0] * 0.85 + time * 0.55) + Math.sin(tgt[1] * 1.25 - time * 0.42 + 1.7) + Math.sin(tgt[2] * 1.1 + time * 0.33 + sU[i] * 6.283);
      cur[i] *= cool;
      const want = Math.max(smooth(1.2, 2.1, wave), cur[i]);
      heat[i] += (want - heat[i]) * (1 - Math.exp(-dt * (want > heat[i] ? 5 : 0.9)));
      bst[i] += (burst - bst[i]) * (1 - Math.exp(-dt * (burst ? 2.2 * sDelay[i] : 0.45 / sDelay[i])));
      sum += Math.max(heat[i], bst[i]);
    }
    freshTargets = false;

    // 3 — no sphere may sit inside another
    if (dt > 0) collide(6);

    for (let i = 0; i < N; i++) {
      const o = i * 3, q = i * STRIDE, h = heat[i], b = bst[i];
      inst[q] = pos[o]; inst[q + 1] = pos[o + 1]; inst[q + 2] = pos[o + 2];
      inst[q + 3] = axisV[o]; inst[q + 4] = axisV[o + 1]; inst[q + 5] = axisV[o + 2];
      inst[q + 6] = rad[i];
      for (let ch = 0; ch < 3; ch++) {
        const base = sBase[o + ch] + (sTone[o + ch] - sBase[o + ch]) * h;
        inst[q + 7 + ch] = base + (sBurst[o + ch] - base) * b;
      }
      inst[q + 10] = Math.max(h, b * 0.5);
    }
    S.aspect = aspect; S.tanH = tanH; S.eye = eye; S.focus = focus; S.R = R; S.burst = burstS; S.time = time; S.partT = partT;
    return clamp(sum / N, 0, 1);
  }

  /** Test numbers: mean speed, worst overlap, longest stretch, the track's length and spacing. */
  function stats() {
    let v = 0; for (let i = 0; i < N; i++) v += Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]);
    let pen = 0, cnt = 0, hl = 0;
    for (let i = 0; i < N; i++) { hl = Math.max(hl, hlen[i]); for (let j = i + 1; j < N; j++) { const d = rad[i] + rad[j] - capsuleDist(i, j); if (d > 0.004) cnt++; if (d > pen) pen = d; } }
    const len = FORMS[form].len || 0;
    return { speed: v / N, maxOverlap: pen, overlapping: cnt, maxHalfLen: hl, len, spacing: len / K };
  }

  return { N, S, step, nextFormation, settle, stats, get form() { return form; } };
}
