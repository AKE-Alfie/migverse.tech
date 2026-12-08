// Migverse — the background field. WebGL2, one full-screen pass rendered at one pixel per
// 2 CSS px and scaled up with image-rendering: pixelated, so the dither reads as chunky cells.
// Hero: a dark world (Miguel's side) whose limb glows blue into a violet, dithered night (Miggy's side).
// Spreads: two worlds leave a lit seam between them, coloured by each panel's accent.
const canvas = document.querySelector('.field');
const gl = canvas?.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false });
const stage = document.querySelector('.stage');
const CELL = 2;
const MAXQ = 12;

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;      // canvas size in CSS px
uniform float uCell, uTime, uHeroOn, uSpreadOn, uWide, uS, uPan, uPix;
uniform vec3 uWorld, uFace, uL, uR;
uniform vec3 uAccL, uAccR;
uniform vec3 uRimL, uBandL, uDeepL, uGndL, uRimR, uBandR, uDeepR, uGndR;
uniform vec2 uPar;       // pointer parallax offset (CSS px) for the work cone's dither
uniform float uParOn;    // 1 = pointer effects enabled (any view, fine pointer, motion allowed)
uniform vec2 uMouse;     // pointer position, CSS px, y down (lerped)
uniform vec4 uRip[4];    // click ripples: x, y (CSS px), start time, active
uniform vec4 uQ[${MAXQ}];
uniform int uQN;
uniform float uQW[${MAXQ}];
out vec4 o;
const vec3 SPACE = vec3(0.035, 0.035, 0.045);
const vec3 LIMB = vec3(0.42, 0.68, 1.0);
const vec3 BLUE = vec3(0.2, 0.32, 0.96);
const vec3 STAR = vec3(0.92, 0.94, 1.0);
const vec3 VIOLET = vec3(0.24, 0.09, 0.48);
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float h2(vec2 c, float k){ uvec2 u = uvec2(ivec2(c) + 32768); return float(pcg(u.x ^ pcg(u.y + uint(k) * 1013u))) / 4294967295.0; }
float ign(vec2 c){ return fract(52.9829189 * fract(dot(c, vec2(0.06711056, 0.00583715)))); }
float hash2(vec2 c){ return h2(c, 31.0); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
}
float starB(vec2 c, float q){ return q > 0.45 && h2(c, 41.0) < 0.0014 * q ? 0.3 + 0.6 * h2(c, 42.0) : 0.0; }
// depth layer: stars sample the noise at a larger pointer offset than the dither band
vec2 starCell(vec2 c){ return c - floor(uPar * 1.9 * uParOn / uCell + 0.5); }
// cursor glow + click ripples: returns an additive brightness for this pixel (only outside the worlds)
float interact(vec2 p){
  float s = uS;
  float g = 0.0;
  float dm = length(p - uMouse) / (170.0 * s);
  g += exp(-dm * dm) * 0.22;
  for (int i = 0; i < 4; i++) {
    if (uRip[i].w < 0.5) continue;
    float age = uTime - uRip[i].z;
    if (age < 0.0 || age > 1.6) continue;
    float r = age * 420.0 * s;
    float band = (length(p - uRip[i].xy) - r) / (46.0 * s);
    g += exp(-band * band) * (1.0 - age / 1.6) * 0.45;
  }
  return g * uParOn;
}
float quiet(vec2 p){
  float q = 1.0;
  for (int i = 0; i < ${MAXQ}; i++) {
    if (i >= uQN) break;
    vec4 r = uQ[i];
    float d = length(max(abs(p - (r.xy + r.zw) * 0.5) - (r.zw - r.xy) * 0.5, 0.0));
    q = min(q, mix(1.0, mix(0.3, 1.0, smoothstep(0.0, 70.0, d)), uQW[i]));
  }
  return q;
}
// threshold for a cell: interleaved-gradient (blue-ish) noise with a slow shimmer
float thr(vec2 c){ return fract(ign(c) + 0.618 * floor(uTime * 0.6 + h2(c, 3.0) * 4.0)); }
vec3 stars(vec2 c, float amount){
  float r = h2(c, 7.0);
  if (r > 1.0 - 0.0035 * amount) {
    float tw = 0.55 + 0.45 * sin(uTime * (0.6 + h2(c, 8.0) * 1.6) + r * 40.0);
    return vec3(0.92, 0.94, 1.0) * (0.35 + 0.65 * h2(c, 9.0)) * tw;
  }
  return vec3(0.0);
}
vec3 hero(vec2 p, vec2 c){
  float s = uS;
  float d = length(p - uWorld.xy) - uWorld.z;   // > 0 in space
  if (d < 0.0) {
    float f = length(p - uFace.xy) / max(uFace.z * 4.5, 1.0);
    vec3 col = mix(vec3(0.062, 0.064, 0.072), vec3(0.15, 0.155, 0.172), exp(-f * f * 1.6));
    vec2 g = mod(c, 16.0);
    col += (g.x < 1.0 || g.y < 1.0) ? 0.012 : 0.0;
    col += LIMB * (exp(d / (5.0 * s)) * 0.45 + exp(d / (60.0 * s)) * 0.06);
    return col;
  }
  float dens = 0.95 * exp(-d / (26.0 * s)) + 0.45 * exp(-d / (130.0 * s)) + 0.07 * exp(-d / (520.0 * s));
  dens *= quiet(p);
  vec3 tint = mix(LIMB, BLUE, smoothstep(0.0, 45.0 * s, d));
  tint = mix(tint, VIOLET, smoothstep(45.0 * s, 320.0 * s, d));
  vec3 col = SPACE + LIMB * (exp(-d / (4.0 * s)) * 0.7 + exp(-d / (40.0 * s)) * 0.07);
  if (dens > thr(c)) col = max(col, tint * (0.45 + 0.75 * h2(c, 1.0)));
  return col + stars(c, 1.0);
}
vec3 groundP(float s, vec3 base, vec3 rim){
  return base * (1.0 + 0.7 * exp(-s / (260.0 * uS))) + rim * (exp(-s / (5.0 * uS)) * 0.45 + exp(-s / (60.0 * uS)) * 0.06);
}
vec3 ground(float d, vec3 rim){
  return vec3(0.052, 0.053, 0.06) + rim * (exp(d / (5.0 * uS)) * 0.5 + exp(d / (90.0 * uS)) * 0.08);
}
vec3 spread(vec2 p, vec2 c){
  float s = uS;
  vec2 cr = vec2(c.x, c.y + floor(uTime * 9.0));   // the dither climbs
  if (uWide > 0.5) {
    float dl = length(p - uL.xy) - uL.z, dr = length(p - uR.xy) - uR.z;
    if (dl < 0.0) return ground(dl, uAccL);
    if (dr < 0.0) return ground(dr, uAccR);
    float dm = min(dl, dr);
    vec3 rim = dl < dr ? uAccL : uAccR, other = dl < dr ? uAccR : uAccL;
    float half_ = (dl + dr) * 0.5;
    float t = clamp(dm / max(half_, 1.0), 0.0, 1.0);
    float dens = 0.5 + 0.5 * exp(-dm / (24.0 * s));
    dens *= quiet(p);
    float pick = h2(cr, 5.0);
    vec3 tint = pick < 1.0 - 0.7 * t ? rim : (pick < 0.86 ? other : mix(BLUE, VIOLET, 0.5));
    vec3 col = SPACE + rim * (exp(-dm / (4.0 * s)) * 0.8 + exp(-dm / (40.0 * s)) * 0.1);
    if (dens > thr(cr)) col = max(col, tint * (0.35 + 0.8 * h2(cr, 1.0)) * mix(1.0, 0.75, t));
    return col;
  }
  // narrow screens: the field rises from the bottom edge
  float y = p.y / uRes.y;
  vec3 acc = mix(uAccL, uAccR, uPan);
  float dens = 1.05 * pow(smoothstep(0.52, 1.04, y), 2.2) + 0.004;
  dens *= quiet(p);
  vec3 col = SPACE;
  float pick = h2(cr, 5.0);
  vec3 tint = pick < 0.72 ? acc : mix(BLUE, VIOLET, 0.6);
  if (dens > thr(cr)) col = tint * (0.3 + 0.8 * h2(cr, 1.0)) * (0.5 + 0.5 * y);
  return col + stars(c, 0.7) * (1.0 - y);
}
// Night outside a limb, exactly the original's three dither bands (rim, band, deep) thinning into space.
vec3 nightO(float d, float q, float thr, float star, vec2 cc, vec3 rim, vec3 band, vec3 deep){
  float shimmer = 0.86 + 0.3 * vnoise(cc / (240.0 * uS) + vec2(uTime * 0.05, -uTime * 0.03));
  float a1 = exp(-d / (9.0 * uS));
  float a2 = exp(-d / (60.0 * uS)) * min(1.0, d / (8.0 * uS)) * 0.75 * q;
  float a3 = exp(-d / (240.0 * uS)) * min(1.0, d / (24.0 * uS)) * 0.38 * q;
  vec3 col = SPACE;
  if (d < 5.0 * uS || thr < a1) col = rim * shimmer;
  else if (thr < a1 + a2) col = band;
  else if (thr < min(1.0, a1 + a2 + a3)) col = deep;
  else if (star > 0.0) col = mix(col, STAR, star);
  return col;
}
// A second scene's night in dither-cell column cx, lifted by "lift" canvas px (the dither climbs ~9 px/s).
vec3 lifted(vec2 fp, float cx, float lift, float w0, float w1, float q, float cxs){
  vec2 cl = vec2(cxs, floor((fp.y + lift - uParOn * uPar.y) / uCell));   // noise sampled at a pointer-shifted cell
  vec2 cg = vec2(cx, floor((fp.y + lift) / uCell));                       // fixed cell: picks the limb, keeps the silhouette
  vec2 tc = (cg + 0.5) * uCell - vec2(0.0, lift);
  bool left = h2(cg, 5.0) * (w0 + w1) < w0;
  float beat = floor(uTime * 0.22 + h2(cl, 6.0) * 16.0);
  float thr = fract(ign(cl) + beat * 0.618034);
  float d = length(tc - (left ? uL.xy : uR.xy)) - (left ? uL.z : uR.z);
  float star = starB(starCell(cl), q);
  return left ? nightO(d, q, thr, star, tc, uRimL, uBandL, uDeepL) : nightO(d, q, thr, star, tc, uRimR, uBandR, uDeepR);
}
// Each column glides between its two nearest whole-pixel lifts, on its own phase, so the climb is smooth.
vec3 rising(vec2 fp, float climb, float w0, float w1, float q){
  float cx = floor(fp.x / uCell);
  float ox = uParOn * uPar.x;
  float cxs = floor((fp.x - ox) / uCell);
  if (uSpreadOn < 0.5) return lifted(fp, cx, 0.0, w0, w1, q, cxs);
  float x = climb + h2(vec2(mod(cx, 64.0), 0.0), 21.0);
  float lift = floor(x);
  return mix(lifted(fp, cx, lift, w0, w1, q, cxs), lifted(fp, cx, lift + 1.0, w0, w1, q, cxs), x - lift);
}
// Night outside every world: each cell is lent to one limb (more often the nearer one), and lit with that limb's
// colours: the studio night for the hero world, the climbing seam for the spread worlds.
vec3 night3(vec2 fp, vec2 p, vec2 c, float dh, float d0, float d1, bool hasH){
  float s = uS;
  float oh = hasH ? dh : 1e9;
  float near = min(oh, min(d0, d1));
  float blend = 70.0 * s;
  float wh = exp(-(oh - near) / blend), w0 = exp(-(d0 - near) / blend), w1 = exp(-(d1 - near) / blend);
  float pick = h2(c, 5.0) * (wh + w0 + w1);
  float q = quiet(p);
  if (pick < wh) {
    vec2 cs = c - floor(uPar * uParOn / uCell + 0.5);          // band noise drifts with the pointer
    float beat = floor(uTime * 0.22 + h2(cs, 6.0) * 16.0);
    float thr = fract(ign(cs) + beat * 0.618034);
    return nightO(oh, q, thr, starB(starCell(c), q), p, LIMB, BLUE, VIOLET);
  }
  return rising(fp, uTime * 9.0 * uSpreadOn, w0, w1, q);
}
vec3 studio(vec2 p){
  float d = length(p - uFace.xy) / max(uFace.z * 4.5, 1.0);
  vec3 col = mix(vec3(0.062, 0.064, 0.072), vec3(0.15, 0.155, 0.172), exp(-d * d * 1.6));
  vec2 g = mod(p, 32.0);
  return col + (g.x < 1.0 || g.y < 1.0 ? 0.012 : 0.0);
}
vec3 studioGround(vec2 p, vec2 c, float d){
  float f = length(p - uFace.xy) / max(uFace.z * 4.5, 1.0);
  vec3 col = mix(vec3(0.062, 0.064, 0.072), vec3(0.15, 0.155, 0.172), exp(-f * f * 1.6));
  vec2 g = mod(c, 16.0);
  col += (g.x < 1.0 || g.y < 1.0) ? 0.012 : 0.0;
  return col + LIMB * (exp(d / (5.0 * uS)) * 0.45 + exp(d / (60.0 * uS)) * 0.06);
}
void main(){
  vec2 fp = vec2(gl_FragCoord.x * uPix, uRes.y - gl_FragCoord.y * uPix);   // CSS px, y down
  vec2 c = floor(fp / uCell);                                  // dither-cell index
  vec2 p = (c + 0.5) * uCell;
  float dh = length(p - uWorld.xy) - uWorld.z;   // > 0 outside the studio world
  float d0 = length(p - uL.xy) - uL.z, d1 = length(p - uR.xy) - uR.z;
  bool hasH = uHeroOn > 0.5;
  vec3 col;
  if (d0 < 0.0 && d0 <= d1) col = groundP(-d0, uGndL, uRimL);
  else if (d1 < 0.0) col = groundP(-d1, uGndR, uRimR);
  else if (hasH && dh < 0.0) col = studio(p) + LIMB * (exp(dh / (5.0 * uS)) * 0.45 + exp(dh / (60.0 * uS)) * 0.06);
  // (phones use the same compositor: two huge worlds below the bottom edge, see frame())
  else { col = night3(fp, p, c, dh, d0, d1, hasH); col += interact(p) * (vec3(0.30) + col * 0.9); }
  float v = length(p - uRes * 0.5) / (1600.0 * uS);
  col *= max(1.0 - v * v * v, 0.2);
  col += (h2(c, 11.0 + floor(uTime * 12.0)) - 0.5) * 0.012;
  o = vec4(col, 1.0);
}`;

const PVERT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uCell, uS;
uniform vec4 uArc;       // theta start, theta end, reach
uniform float uPS;
uniform vec3 uWorld;
uniform vec3 uBlock[2];
uniform vec3 uTint;
out vec4 vColor;
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float rnd(uint x){ return float(pcg(x) >> 8) / 16777216.0; }
void main(){
  uint s = pcg(uint(gl_VertexID) * 0x9e3779b9u + 1u);
  float u1 = rnd(s), u2 = rnd(s ^ 0x68bc21ebu), u3 = rnd(s ^ 0x2c1b3c6du), u4 = rnd(s ^ 0x297a2d39u), u5 = rnd(s ^ 0x1b873593u);
  float reach = uArc.z;
  float h = reach * (1.0 - pow(u2, 1.0 / 3.0)) * u3;
  float r = uWorld.z + h;
  float span = max(uArc.y - uArc.x, 1e-3);
  float th = uArc.x + fract(u1 + uTime * (3.0 + 7.0 * u4) * uS / max(r, 1.0) / span) * span;
  th += sin(uTime * (0.25 + 0.5 * u5) + u5 * 6.2831) * 0.0015;
  vec2 p = uWorld.xy + vec2(cos(th), sin(th)) * r;
  float alpha = clamp(min(h / (3.0 * uS), (reach - h) / (reach * 0.25)), 0.0, 1.0);
  alpha *= (0.72 + 0.28 * sin(uTime * (0.8 + 2.0 * u4) + u5 * 6.2831)) ;
  alpha = clamp(alpha * uPS, 0.0, 1.0);
  for (int i = 0; i < 2; i++) alpha *= step(uBlock[i].z - length(p - uBlock[i].xy), 0.0);
  vColor = vec4(uTint, alpha);
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
  gl_PointSize = uCell;
}`;
const PFRAG = `#version 300 es
precision highp float;
in vec4 vColor; out vec4 o;
void main(){ o = vColor; }`;

function circle3(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, C = c[0] ** 2 + c[1] ** 2;
  const x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d;
  const y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d;
  return [x, y, Math.hypot(a[0] - x, a[1] - y)];
}

if (gl) {
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const link = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return p; };
  const prog = link(VERT, FRAG);
  const pprog = link(PVERT, PFRAG);
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (p, n) => gl.getUniformLocation(p, n);
  const u = Object.fromEntries(['uRes', 'uCell', 'uTime', 'uHeroOn', 'uSpreadOn', 'uWide', 'uS', 'uPan', 'uWorld', 'uFace', 'uL', 'uR', 'uAccL', 'uAccR', 'uQ', 'uQN', 'uRimL', 'uBandL', 'uDeepL', 'uGndL', 'uRimR', 'uBandR', 'uDeepR', 'uGndR', 'uPix', 'uQW', 'uPar', 'uParOn', 'uMouse', 'uRip'].map(n => [n, U(prog, n)]));
  const pu = Object.fromEntries(['uRes', 'uTime', 'uCell', 'uS', 'uArc', 'uPS', 'uWorld', 'uBlock', 'uTint'].map(n => [n, U(pprog, n)]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 760px)');
  let spreadScene = 'skills';
  addEventListener('migverse:view', e => { if (e.detail !== 'hero') spreadScene = e.detail; });
  if (location.hash === '#work') spreadScene = 'work';
  const hexRGB = h => { const m = /#?([0-9a-f]{6})/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0x8b7bff; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const t0 = performance.now();
  // Pointer parallax for the work cone: lerped target, off for touch/coarse pointers and reduced motion.
  const fine = matchMedia('(pointer: fine) and (hover: hover)');
  let parTX = 0, parTY = 0, parX = 0, parY = 0, parOn = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !fine.matches || reduce.matches) return;
    parTX = (e.clientX / innerWidth) * 2 - 1; parTY = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { parTX = 0; parTY = 0; mouseIn = 0; });
  // Cursor glow + click ripples (same gating as the parallax).
  let mTX = -1e4, mTY = -1e4, mX = -1e4, mY = -1e4, mouseIn = 0, glowOn = 0;
  const rips = [];   // {x, y, t}
  const fxOK = () => fine.matches && !reduce.matches;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !fxOK()) return;
    mTX = e.clientX; mTY = e.clientY; mouseIn = 1;
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || !fxOK()) return;
    if (e.target.closest && e.target.closest('a,button,input,textarea,select,summary,[role=button]')) return;
    rips.push({ x: e.clientX, y: e.clientY, t: null });
    if (rips.length > 4) rips.shift();
  }, { passive: true });
  let accL = [0.55, 0.48, 1], accR = [0.79, 0.83, 0.9], accTL = accL, accTR = accR;
  // Background palettes of the two spread scenes, as in the original (rim / band / deep / ground per world).
  const PAL = {
    work: [[[0.86, 1, 0.6], [0.66, 0.95, 0.15], [0.15, 0.3, 0.04], [0.05, 0.054, 0.048]], [[1, 0.9, 0.66], [0.83, 0.68, 0.41], [0.17, 0.21, 0.4], [0.066, 0.074, 0.105]]],
    skills: [[[0.82, 0.78, 1], [0.545, 0.482, 1], [0.24, 0.09, 0.48], [0.058, 0.054, 0.082]], [[0.9, 0.93, 1], [0.6, 0.7, 0.92], [0.16, 0.24, 0.55], [0.062, 0.064, 0.072]]],
  };
  let palCur = PAL.skills.map(w => w.map(c => c.slice()));
  const FAR = [1e7, 1e7, 0];
  // Hero coin avatar removed: a virtual coin keeps the old coin->photo offset, so the seam and exit motion are unchanged.
  const coinEl = document.querySelector('[data-coin]') || document.querySelector('[data-face]'), faceEl = document.querySelector('[data-face]');
  const panelEls = {}, quietEls = {};
  const heroQuietEls = [...document.querySelectorAll('.hero [data-quiet]')];
  const boxW = [];
  for (const sc of ['skills', 'work']) {
    panelEls[sc] = [...document.querySelectorAll(`.spread[data-scene="${sc}"] .panel`)];
    quietEls[sc] = [...document.querySelectorAll(`.spread[data-scene="${sc}"] [data-quiet]`)];
  }

  function visibleArc(cx, cy, W, H) {
    const mid = Math.atan2(H / 2 - cy, W / 2 - cx);
    if (cx > 0 && cx < W && cy > 0 && cy < H) return [mid - Math.PI, mid + Math.PI];
    let lo = Infinity, hi = -Infinity;
    for (let k = 0; k <= 32; k++) for (const [x, y] of [[W * k / 32, 0], [W * k / 32, H], [0, H * k / 32], [W, H * k / 32]]) {
      let a = Math.atan2(y - cy, x - cx) - mid; a = Math.atan2(Math.sin(a), Math.cos(a));
      lo = Math.min(lo, a); hi = Math.max(hi, a);
    }
    return [mid + lo - 0.04, mid + hi + 0.04];
  }
  function particles(world, blocks, tint, count, W, H, cell, s, time) {
    if (!(world[2] > 0) || world[0] > 1e6) return;
    const [a0, a1] = visibleArc(world[0], world[1], W, H);
    const reach = Math.min(500 * s, world[2] * 0.9);
    const n = Math.round(Math.min(count, 0.00625 * (a1 - a0) * (world[2] + reach / 2) * reach));
    if (n <= 0) return;
    gl.useProgram(pprog);
    gl.uniform2f(pu.uRes, W, H); gl.uniform1f(pu.uTime, time); gl.uniform1f(pu.uCell, cell); gl.uniform1f(pu.uS, s);
    gl.uniform4f(pu.uArc, a0, a1, reach, 0);
    gl.uniform3fv(pu.uWorld, world);
    gl.uniform3fv(pu.uBlock, [...blocks[0], ...blocks[1]]);
    gl.uniform3fv(pu.uTint, tint);
    gl.uniform1f(pu.uPS, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS, 0, n);
    gl.disable(gl.BLEND);
    gl.useProgram(prog);
  }

  function frame(now) {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    // Internal resolution: one canvas pixel per 2 CSS px on desktop (the dither cell), upscaled with
    // image-rendering: pixelated. Quarter of the fragments of a full-CSS-pixel canvas; same look (2 px cells).
    const dpr = window.devicePixelRatio || 1;
    const RS = Math.max(CELL, dpr > 2 ? dpr / 2 : 1);   // >= 2 CSS px per canvas pixel everywhere
    const cw = Math.max(1, Math.round(W / RS)), ch = Math.max(1, Math.round(H / RS));   // full CSS-pixel resolution, like the original; dither cells are CELL canvas px
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    gl.viewport(0, 0, cw, ch);
    // --out: the hero (studio) world leaving, 0 = home. --in: the spread worlds arriving, 1 = in place.
    // Both are CSS-transitioned on .stage with the original's timing (see style.css).
    const cs = getComputedStyle(stage);
    const out = Math.min(1, Math.max(0, parseFloat(cs.getPropertyValue('--out')) || 0));
    const inn = Math.min(1, Math.max(0, parseFloat(cs.getPropertyValue('--in')) || 0));
    const s = Math.min(2, Math.max(0.5, Math.sqrt((cw * ch) / 2073600)));   // original uScale
    const narrow = W <= 760;
    const coin = coinEl.getBoundingClientRect();
    const face = faceEl.getBoundingClientRect();
    let fx = face.left + face.width / 2, fy = face.top + face.height / 2;
    let kx = coin.left + coin.width / 2, ky = coin.top + coin.height / 2;
    if (coinEl === faceEl) {   // no coin: photo sits centred where the pair's midpoint was
      const ox = face.width * (narrow ? 0.178 : 0.359), oy = face.width * (narrow ? 0.352 : 0.139);
      kx = fx - ox; ky = fy - oy; fx += ox; fy += oy;
    }
    let world;
    {
      let dx = fx - kx, dy = fy - ky; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const big = Math.max(W, H) * 1.4;
      world = [(kx + fx) / 2 + dx * big, (ky + fy) / 2 + dy * big, big];
    }
    // exit direction: from the coin through the face, so the studio slides away past Miguel
    const ccx = kx, ccy = ky;
    let ex = fx - ccx, ey = fy - ccy; const el = Math.hypot(ex, ey) || 1; ex /= el; ey /= el;
    const travel = Math.hypot(W, H) + 600 * s;
    const faceC = [fx + ex * travel * out, fy + ey * travel * out, face.width / 2];
    world = out >= 1 ? FAR : [world[0] + ex * travel * out, world[1] + ey * travel * out, world[2]];

    // spreads: two worlds leaving a seam the width of the bars (rest positions)
    const wide = W >= 1280;
    let L, Rr;
    {
      const rc = (panelEls[spreadScene] || []).map(e => e.getBoundingClientRect());
      if (rc.length === 2) {
        const C = rc.map(r => [r.left + r.width / 2, r.top + r.height / 2]);
        const len = Math.hypot(C[1][0] - C[0][0], C[1][1] - C[0][1]) || 1;
        const zx = (C[1][0] - C[0][0]) / len, zy = (C[1][1] - C[0][1]) / len;
        const out2 = [0, 1].map(n => {
          const rx = n === 0 ? zx : -zx, ry = n === 0 ? zy : -zy;
          const a = Math.abs(rx) * rc[n].width / 2 + Math.abs(ry) * rc[n].height / 2;
          const sx = C[n][0] + rx * a, sy = C[n][1] + ry * a;
          const u = Math.max(1.1 * (Math.abs(rx) * H + Math.abs(ry) * W), 2.4 * a);
          const d = u + travel * (1 - inn);
          return [sx - rx * d, sy - ry * d, u];
        });
        [L, Rr] = out2;
      } else { L = FAR; Rr = FAR; }
    }
    if (narrow) { const t = 40 * H; L = [W / 2, H + 160 * s + t, t]; Rr = L; }
    if (inn <= 0.0005) { L = FAR; Rr = FAR; }
    const panels = inn > 0 ? (panelEls[spreadScene] || []) : [];
    if (panels.length === 2) { accTL = hexRGB(panels[0].style.getPropertyValue('--accent')); accTR = hexRGB(panels[1].style.getPropertyValue('--accent')); }
    const palT = PAL[spreadScene] || PAL.skills;
    for (let w = 0; w < 2; w++) for (let k = 0; k < 4; k++) palCur[w][k] = palCur[w][k].map((v, i) => v + (palT[w][k][i] - v) * 0.08);
    accL = accL.map((v, i) => v + (accTL[i] - v) * 0.08); accR = accR.map((v, i) => v + (accTR[i] - v) * 0.08);
    const boxes = [];
    boxW.length = 0;
    const addQ = (els, w) => { for (const el of els) { const r = el.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < H && boxes.length < MAXQ * 4) { boxes.push(r.left, r.top, r.right, r.bottom); boxW.push(w); } } };
    if (out < 1) addQ(heroQuietEls, 1 - out);
    if (inn > 0) addQ(quietEls[spreadScene] || [], inn);
    const spEl = document.querySelector(`.spread[data-scene="${spreadScene}"]`);
    const pan = Number(spEl?.style.getPropertyValue('--pan')) || 0;
    const time = reduce.matches ? 0 : (now - t0) / 1000 + 20;
    gl.useProgram(prog);
    gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uCell, CELL); gl.uniform1f(u.uPix, RS); gl.uniform1f(u.uS, s);
    gl.uniform1f(u.uTime, time); gl.uniform1f(u.uHeroOn, out < 1 ? 1 : 0); gl.uniform1f(u.uSpreadOn, inn > 0 ? 1 : 0);
    gl.uniform1f(u.uWide, wide ? 1 : 0); gl.uniform1f(u.uPan, pan);
    const parWant = fxOK() ? 1 : 0;
    parOn += (parWant - parOn) * 0.05;
    parX += (parTX - parX) * 0.06; parY += (parTY - parY) * 0.06;
    gl.uniform2f(u.uPar, parX * 28 * s, parY * 28 * s); gl.uniform1f(u.uParOn, parOn);
    if (mX < -1e3) { mX = mTX; mY = mTY; }
    mX += (mTX - mX) * 0.12; mY += (mTY - mY) * 0.12;
    glowOn += ((mouseIn && fxOK() ? 1 : 0) - glowOn) * 0.08;
    gl.uniform2f(u.uMouse, glowOn > 0.01 ? mX : -1e4, glowOn > 0.01 ? mY : -1e4);
    const rip = new Float32Array(16);
    for (let i = 0; i < rips.length; i++) {
      const r = rips[i];
      if (r.t === null) r.t = time;
      const alive = time - r.t < 1.6 && fxOK();
      rip.set([r.x, r.y, r.t, alive ? 1 : 0], i * 4);
    }
    gl.uniform4fv(u.uRip, rip);
    gl.uniform3fv(u.uWorld, world); gl.uniform3fv(u.uFace, faceC);
    gl.uniform3fv(u.uL, L); gl.uniform3fv(u.uR, Rr); gl.uniform3fv(u.uAccL, accL); gl.uniform3fv(u.uAccR, accR);
    gl.uniform3fv(u.uRimL, palCur[0][0]); gl.uniform3fv(u.uBandL, palCur[0][1]); gl.uniform3fv(u.uDeepL, palCur[0][2]); gl.uniform3fv(u.uGndL, palCur[0][3]);
    gl.uniform3fv(u.uRimR, palCur[1][0]); gl.uniform3fv(u.uBandR, palCur[1][1]); gl.uniform3fv(u.uDeepR, palCur[1][2]); gl.uniform3fv(u.uGndR, palCur[1][3]);
    const q = new Float32Array(MAXQ * 4); q.set(boxes.slice(0, MAXQ * 4));
    gl.uniform4fv(u.uQ, q); gl.uniform1i(u.uQN, boxes.length / 4);
    const qw = new Float32Array(MAXQ); qw.set(boxW.slice(0, MAXQ)); gl.uniform1fv(u.uQW, qw);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // drifting limb particles
    const desk = !phone.matches;
    if (out < 1) particles(world, [L, Rr], [0.93, 0.95, 1], desk ? 30000 : 12000, W, H, CELL / RS, s, time);
    if (inn > 0) {
      particles(L, [Rr, world], accL.map(v => Math.min(1, v * 1.1 + 0.1)), desk ? 15000 : 6000, W, H, CELL / RS, s, time);
      particles(Rr, [L, world], accR.map(v => Math.min(1, v * 1.1 + 0.1)), desk ? 15000 : 6000, W, H, CELL / RS, s, time);
    }
    if (!document.hidden) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(frame); });
  requestAnimationFrame(frame);
}
