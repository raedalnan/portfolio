// Every tunable of the scene. The palette matches the CSS tokens in src/styles/tokens.css (as 0–1 RGB).


export const PALETTE = {
  porcelain: [0.957, 0.953, 0.937],   // #F4F3EF
  cobalt: [0.122, 0.310, 0.878],      // #1F4FE0
  pale: [0.686, 0.761, 0.949],        // #AFC2F2
  graphite: [0.106, 0.122, 0.165],    // #1B1F2A
  coral: [1.0, 0.420, 0.341],         // #FF6B57
}                                       ;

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

// Weighted colour tables: [share, colour]. Most spheres are the pale swatch; roughly one in five is permanently one
// of the darker ones. `tone` is the colour a sphere warms to when it wakes, `burst` the one it takes while Space is held.

const P = PALETTE;
export const BASE_TABLE        = [[0.85, P.porcelain], [0.08, P.cobalt], [0.07, P.graphite]];
export const TONE_TABLE        = [[0.60, P.cobalt], [0.40, P.pale]];
export const BURST_TABLE        = [[0.36, P.cobalt], [0.30, P.graphite], [0.18, P.pale], [0.08, P.coral], [0.08, P.porcelain]];
