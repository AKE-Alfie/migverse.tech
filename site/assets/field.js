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
uniform float uCell, uTime, uMix, uWide, uS, uPan;
uniform vec3 uWorld, uFace, uL, uR;
uniform vec3 uAccL, uAccR;
uniform vec4 uQ[${MAXQ}];
uniform int uQN;
out vec4 o;
const vec3 SPACE = vec3(0.035, 0.035, 0.045);
const vec3 LIMB = vec3(0.42, 0.68, 1.0);
const vec3 BLUE = vec3(0.22, 0.33, 0.97);
const vec3 VIOLET = vec3(0.33, 0.16, 0.66);
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float h2(vec2 c, float k){ uvec2 u = uvec2(ivec2(c) + 32768); return float(pcg(u.x ^ pcg(u.y + uint(k) * 1013u))) / 4294967295.0; }
float ign(vec2 c){ return fract(52.9829189 * fract(dot(c, vec2(0.06711056, 0.00583715)))); }
float quiet(vec2 p){
  float q = 1.0;
  for (int i = 0; i < ${MAXQ}; i++) {
    if (i >= uQN) break;
    vec4 r = uQ[i];
    float d = length(max(abs(p - (r.xy + r.zw) * 0.5) - (r.zw - r.xy) * 0.5, 0.0));
    q = min(q, mix(0.28, 1.0, smoothstep(0.0, 70.0, d)));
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
void main(){
  vec2 c = vec2(floor(gl_FragCoord.x), floor(uRes.y / uCell - gl_FragCoord.y));
  vec2 p = (c + 0.5) * uCell;
  vec3 col = uMix < 0.999 ? hero(p, c) : vec3(0.0);
  if (uMix > 0.001) col = mix(col, spread(p, c), uMix);
  float v = length(p - uRes * 0.5) / (1600.0 * uS);
  col *= max(1.0 - v * v * v, 0.2);
  col += (h2(c, 11.0 + floor(uTime * 12.0)) - 0.5) * 0.012;
  o = vec4(col, 1.0);
}`;

function circle3(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, C = c[0] ** 2 + c[1] ** 2;
  const x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d;
  const y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d;
  return [x, y, Math.hypot(a[0] - x, a[1] - y)];
}

if (gl) {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = Object.fromEntries(['uRes', 'uCell', 'uTime', 'uMix', 'uWide', 'uS', 'uPan', 'uWorld', 'uFace', 'uL', 'uR', 'uAccL', 'uAccR', 'uQ', 'uQN'].map(n => [n, U(n)]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hexRGB = h => { const m = /#?([0-9a-f]{6})/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0x8b7bff; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  let mix = stage.dataset.view === 'hero' ? 0 : 1, last = performance.now(), t0 = last, from = mix, target = mix, start = 0;
  let accL = [0.55, 0.48, 1], accR = [0.79, 0.83, 0.9], accTL = accL, accTR = accR;
  const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function frame(now) {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const cw = Math.max(1, Math.round(W / CELL)), ch = Math.max(1, Math.round(H / CELL));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    gl.viewport(0, 0, cw, ch);
    const view = stage.dataset.view;
    const want = view === 'hero' ? 0 : 1;
    if (want !== target) { from = mix; target = want; start = now; }
    const k = reduce.matches ? 1 : Math.min(1, (now - start) / 1100);
    mix = from + (target - from) * ease(k);
    const s = H / 900;
    const narrow = W <= 760;
    // hero world, anchored between the two portraits
    const coin = document.querySelector('[data-coin]').getBoundingClientRect();
    const face = document.querySelector('[data-face]').getBoundingClientRect();
    const fx = face.left + face.width / 2, fy = face.top + face.height / 2;
    let world;
    if (!narrow) {
      const cx = coin.left + coin.width / 2, bx = cx + 0.33 * (fx - cx);
      world = circle3([bx + 197 * s, 0], [bx, H * 0.5], [bx - 72 * s, H]);
    } else {
      const my = (coin.bottom + face.top) / 2 + face.height * 0.1;
      world = circle3([0, my + 0.14 * H], [W * 0.5, my], [W, my - 0.095 * H]);
    }
    // spreads: two worlds leaving a seam the width of the bars
    const wide = W >= 1280;
    const hg = Math.max(110, 0.08 * W), dd = 0.066 * W, hh = 0.5 * H, R = (hh * hh + dd * dd) / (2 * dd);
    const L = [W / 2 - hg - R, H / 2, R], Rr = [W / 2 + hg + R, H / 2, R];
    // accents and quiet boxes from the active scene
    const active = document.querySelector('[data-scene][data-active]');
    const panels = active?.querySelectorAll('.panel') || [];
    if (panels.length === 2) { accTL = hexRGB(panels[0].style.getPropertyValue('--accent')); accTR = hexRGB(panels[1].style.getPropertyValue('--accent')); }
    accL = accL.map((v, i) => v + (accTL[i] - v) * 0.08); accR = accR.map((v, i) => v + (accTR[i] - v) * 0.08);
    const boxes = [];
    for (const el of active ? active.querySelectorAll('[data-quiet], .panel .head, .panel .pitch, .panel .figures, .panel .specs, .person .line, .person .name') : []) {
      const r = el.getBoundingClientRect();
      if (r.width && r.bottom > 0 && r.top < H && boxes.length < MAXQ * 4) boxes.push(r.left, r.top, r.right, r.bottom);
    }
    const pan = Number(active?.style.getPropertyValue('--pan')) || 0;
    gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uCell, W / cw); gl.uniform1f(u.uS, s);
    gl.uniform1f(u.uTime, reduce.matches ? 0 : (now - t0) / 1000); gl.uniform1f(u.uMix, mix);
    gl.uniform1f(u.uWide, wide ? 1 : 0); gl.uniform1f(u.uPan, pan);
    gl.uniform3fv(u.uWorld, world); gl.uniform3f(u.uFace, fx, fy, face.width / 2);
    gl.uniform3fv(u.uL, L); gl.uniform3fv(u.uR, Rr); gl.uniform3fv(u.uAccL, accL); gl.uniform3fv(u.uAccR, accR);
    const q = new Float32Array(MAXQ * 4); q.set(boxes.slice(0, MAXQ * 4));
    gl.uniform4fv(u.uQ, q); gl.uniform1i(u.uQN, boxes.length / 4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    last = now;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
