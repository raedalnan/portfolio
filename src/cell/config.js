// Portfolio palette in normalized RGB, with a dark neutral for contrast.
export const PALETTE = {
  cream: [232 / 255, 210 / 255, 181 / 255],
  sage: [165 / 255, 167 / 255, 155 / 255],
  burgundy: [89 / 255, 9 / 255, 7 / 255],
  graphite: [0.24, 0.20, 0.18],
};

export const CFG = {
  rings: 62, lanes: 9,               // spheres = rings × lanes
  sphereR: 0.150,
  spring: 20, damping: 5.2,
  flow: 0.013,                       // loops per second along the tube
  burstFlow: 7.0,                    // flow multiplier while space is held
  hoverFlow: 8.0,                    // extra flow multiplier for spheres under the cursor
  cursorRadius: 1.1, cursorPush: 40,
  fov: 32 * Math.PI / 180, camDist: 13.6,
  particles: { streams: 10, perStream: 520, dust: 3200 },
}         ;

// Weighted colors for the resting, hover, and burst states.

const P = PALETTE;
export const BASE_TABLE = [[0.42, P.graphite], [0.25, P.burgundy], [0.23, P.sage], [0.10, P.cream]];
export const TONE_TABLE = [[0.60, P.burgundy], [0.40, P.sage]];
export const BURST_TABLE = [[0.45, P.burgundy], [0.25, P.graphite], [0.18, P.sage], [0.12, P.cream]];
