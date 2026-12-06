// The GLSL of the scene, exactly as designed (WebGL2, GLSL ES 3.00). Every number here is tuned with the others.

export const HEAD = '#version 300 es\nprecision highp float;\n';
export const FS_TRI = HEAD + `out vec2 vUv; void main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); vUv = p; gl_Position = vec4(p*2.-1., 0., 1.); }`;

/* cubes — six flat faces generated from the corner index */
export const CUBE_VS = HEAD + `
  layout(location=0) in float aCorner;
  layout(location=1) in vec3 iPos;
  layout(location=3) in float iRad;
  layout(location=4) in vec3 iCol;
  layout(location=5) in float iHeat;
  uniform mat4 uView, uProj; uniform mat3 uRot;
  out vec3 vN; out vec3 vW; out vec3 vCol; out float vHeat; out float vDist;
  const vec3 faces[6] = vec3[6](
    vec3(1., 0., 0.), vec3(-1., 0., 0.),
    vec3(0., 1., 0.), vec3(0., -1., 0.),
    vec3(0., 0., 1.), vec3(0., 0., -1.)
  );
  const vec2 corners[6] = vec2[6](
    vec2(-1., -1.), vec2(1., -1.), vec2(1., 1.),
    vec2(-1., -1.), vec2(1., 1.), vec2(-1., 1.)
  );
  void main(){
    int vertex = int(aCorner);
    vec3 n = faces[vertex / 6];
    vec3 ref = abs(n.y) < .5 ? vec3(0., 1., 0.) : vec3(0., 0., 1.);
    vec3 tangent = cross(ref, n), bitangent = cross(n, tangent);
    vec2 corner = corners[vertex % 6];
    // The corners fit inside the central sphere of the simulation's collision capsule.
    float halfEdge = iRad / sqrt(3.);
    vec3 p = iPos + (n + tangent * corner.x + bitangent * corner.y) * halfEdge;
    vec3 w = uRot * p;
    vec4 v = uView * vec4(w, 1.);
    vN = uRot * n; vW = w; vCol = iCol; vHeat = iHeat; vDist = -v.z;
    gl_Position = uProj * v;
  }`;
export const CUBE_FS = HEAD + `
  in vec3 vN; in vec3 vW; in vec3 vCol; in float vHeat; in float vDist;
  uniform vec3 uCam; uniform float uFocus;
  out vec4 o;
  void main(){
    vec3 N = normalize(vN), V = normalize(uCam - vW);
    vec3 L = normalize(vec3(-.42, .82, .52));
    float wrap = dot(N, L) * .5 + .5;
    // glazed porcelain: lit side keeps the glaze colour, shadow side turns grey-blue, a thin cool edge, crisp small specular
    float lum = dot(vCol, vec3(.30, .59, .11));
    vec3 shade = mix(vCol * vec3(.58, .64, .80), vec3(.80, .84, .91), smoothstep(.55, .92, lum) * .9);
    vec3 col = mix(shade, vCol, smoothstep(.0, .50, wrap));
    col += vec3(.80, .86, .98) * pow(max(-N.y, 0.), 1.6) * (1. - lum) * .10;     // cool bounce from the white floor
    float fres = pow(1. - max(dot(N, V), 0.), 2.6);
    col = mix(col, col * vec3(.80, .85, .94), fres * .45);                        // glaze edge
    vec3 H = normalize(L + V);
    col += vec3(1.) * smoothstep(.985, .997, dot(N, H)) * .95;                    // crisp small specular
    col += vec3(1.) * pow(max(dot(N, H), 0.), 14.) * .06;                         // soft sheen
    col = mix(col, vCol * 1.03, clamp(vHeat * .10, 0., .10));
    float far = smoothstep(uFocus + 1.2, uFocus + 6.5, vDist);
    col = mix(col, vec3(1.), far * .62);                                          // depth haze fades to white
    float coc = clamp((abs(vDist - uFocus) - .8) / 3.2, 0., 1.);
    o = vec4(col, coc);
  }`;
export const GLOW_FS = HEAD + `
  in vec3 vN; in vec3 vW; in vec3 vCol; in float vHeat; in float vDist;
  out vec4 o;
  void main(){ o = vec4(0., 0., 0., 1.); }`;

/* background */
export const BG_FS = HEAD + `
  in vec2 vUv; uniform float uAspect; uniform float uBurst; out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec2 q = vec2((vUv.x - .5) * uAspect, vUv.y);
    // Dark studio ground for compositing into the portfolio hero.
    float fall = smoothstep(.20, -.02, q.y) * (.055 + .015 * uBurst);
    vec3 c = mix(vec3(0.), vec3(.05, .10, .19), fall * exp(-q.x * q.x * .12));
    o = vec4(c, 0.);
  }`;

/* particles — every point rides its own tilted orbit, evaluated on the GPU */
export const PART_VS = HEAD + `
  layout(location=0) in vec3 aE1;
  layout(location=1) in vec3 aE2;
  layout(location=2) in vec4 aPar;       // radius, phase, speed, seed
  layout(location=3) in vec3 aMisc;      // size, tone, wobble
  uniform mat4 uView, uProj; uniform float uT, uPx, uFocus, uBurst, uTime;
  out vec4 vCol;
  void main(){
    float a = aPar.y + uT * aPar.z, s = aPar.w * 6.2831;
    vec3 p = (cos(a) * aE1 + sin(a) * aE2) * aPar.x * (1. + .12 * uBurst);
    p.x *= 1.32;
    p += aMisc.z * vec3(sin(a * 3.1 + s), sin(a * 2.3 + s * 1.7), cos(a * 2.7 + s * .6));
    vec4 v = uView * vec4(p, 1.);
    float dist = -v.z, blur = 1. + abs(dist - uFocus) * .55;
    float px = aMisc.x * uPx / dist * blur;
    gl_PointSize = max(px, 1.5);
    float tw = .65 + .35 * sin(uTime * (1. + aPar.w * 2.) + s * 3.);
    float alpha = min(1., px / 1.5) * tw * (.95 + .8 * uBurst) / (blur * blur);
    // fine specks, cool grey through to cobalt; a few turn coral while a burst runs
    vec3 c = mix(vec3(.60, .64, .72), vec3(.122, .310, .878), smoothstep(.15, .85, aMisc.y));
    c = mix(c, vec3(.106, .122, .165), step(.93, aMisc.y) * uBurst);
    c = mix(c, vec3(1., .420, .341), step(.97, fract(aPar.w * 7.3 + aMisc.y)) * uBurst);
    vCol = vec4(c, clamp(alpha * .75, 0., .9));
    gl_Position = uProj * v;
  }`;
export const PART_FS = HEAD + `
  in vec4 vCol; uniform float uOpacity; out vec4 o;
  void main(){
    float d = length(gl_PointCoord - .5) * 2.;
    float a = smoothstep(1., .35, d);
    o = vec4(vCol.rgb, vCol.a * a * uOpacity);
  }`;

/* post */
export const BLUR_FS = HEAD + `
  in vec2 vUv; uniform sampler2D uT; uniform vec2 uDir; out vec4 o;
  void main(){
    vec3 c = texture(uT, vUv).rgb * .227;
    c += (texture(uT, vUv + uDir * 1.385).rgb + texture(uT, vUv - uDir * 1.385).rgb) * .316;
    c += (texture(uT, vUv + uDir * 3.231).rgb + texture(uT, vUv - uDir * 3.231).rgb) * .070;
    o = vec4(c, 1.);
  }`;
export const DOF_FS = HEAD + `
  in vec2 vUv; uniform sampler2D uT; uniform vec2 uPx; uniform float uMaxR; out vec4 o;
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  void main(){
    vec4 c0 = texture(uT, vUv);
    vec3 acc = c0.rgb; float w = 1.;
    float j = ign(gl_FragCoord.xy) * 1.3;
    for (int i = 0; i < 30; i++) {
      float r = sqrt((float(i) + .5) / 30.), a = float(i) * 2.39996 + j;
      vec4 s = texture(uT, vUv + vec2(cos(a), sin(a)) * r * uMaxR * uPx);
      float k = smoothstep(r - .12, r + .04, s.a);      // a tap only spreads as far as its own blur
      acc += s.rgb * k; w += k;
    }
    o = vec4(acc / w, 1.);
  }`;
export const COMP_FS = HEAD + `
  in vec2 vUv; uniform sampler2D uT, uGlow; uniform float uGlowAmt, uTime, uCA; out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
  void main(){
    vec2 d = vUv - .5; float r2 = dot(d, d);
    vec2 off = d * r2 * uCA;
    vec3 c = vec3(texture(uT, vUv + off).r, texture(uT, vUv).g, texture(uT, vUv - off).b);
    vec3 g = vec3(texture(uGlow, vUv + off).r, texture(uGlow, vUv).g, texture(uGlow, vUv - off).b);
    c += g * uGlowAmt;
    float L = dot(c, vec3(.30, .59, .11));
    c += (h(gl_FragCoord.xy) - .5) * .010 * (1. - smoothstep(.96, 1., L));   // light grain, the white ground stays white
    o = vec4(c, 1.);
  }`;
