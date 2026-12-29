// p5.js, "Murmuration": one swarm of 26,000 lights. It draws flat 2D slides, then swirls into 3D bodies.
import p5 from 'p5';
import { CUT, DEEP, DISPLAY, END, FOAM, GOLD, H, MONO, OPUS, SKY, W, clamp, keys, mix, seeded, shutter, smooth } from './shared.js';

const COUNT = 26000, UNIT = 137, CY = 1010; // 137 px per unit, y = 0 sits at CY
const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 1.6);
/** When each figure begins to form. */
const AT = [-9, 2.15, 5.62, 9.3, 11.0, 14.2];

const VERT = `#version 300 es
precision highp float;
in vec3 aPosition; in vec2 aTexCoord; in vec4 aP0; in vec4 aP1; in vec4 aP2; in vec4 aP3; in vec4 aP4; in vec4 aP5; in vec4 aSeed;
uniform float uT, uMirror, uFlat, uYaw, uPitch, uZoom; uniform float uAt[6];
uniform vec3 uTint[6]; uniform vec3 uGrow; // report, opus lit, deep lit
uniform vec2 uCols; out vec2 vUv; out vec3 vC;
float ease(float s){ s = clamp(s,0.,1.); return s*s*s*(s*(s*6.-15.)+10.); }
mat2 rot(float a){ return mat2(cos(a),-sin(a),sin(a),cos(a)); }
vec3 ink(float w){ return uTint[int(mod(floor(w), 10.))]; }
vec4 figure(int i){ return i==0?aP0:i==1?aP1:i==2?aP2:i==3?aP3:i==4?aP4:aP5; }
/** Life inside a figure: slow turning, breathing, streaming. */
vec3 live(int i, vec4 f, out vec3 c, out float glow){
  vec3 p = f.xyz; float w = f.w, extra = floor(w/10.); glow = 1.; c = ink(w);
  if (i==0) { if (extra < .5) { p.y += .10*sin(uT*1.6); p.xz = rot(uT*.75)*p.xz; } else p.xz = rot(-uT*.5)*p.xz; glow = .75+.35*sin(uT*3.+aSeed.x*50.); }
  if (i==1 && extra > .5) { // the job streams from window to window
    float s = fract(aSeed.x + (uT-2.4)*.42); float on = smoothstep(3.0,3.8,uT); float a = aSeed.y*6.283 + s*7. + uT*1.5;
    vec3 q = vec3(mix(-1.7,1.7,s) + 1.9*sin(s*3.1416)*sin(s*6.283), mix(1.35,-1.0,ease(s)), 2.6*sin(s*3.1416));
    float r = .05+.26*sin(s*3.1416)*sqrt(aSeed.z); q += r*vec3(cos(a), sin(a), sin(a*1.3)); p = mix(p, q, on); glow = mix(.5, .55*smoothstep(0.,.08,s)*smoothstep(1.,.9,s), on); }
  if (i==2) { if (extra > .5) { float s = fract(aSeed.x + (uT-6.6)*.5), on = smoothstep(7.2,7.9,uT); // the answer spirals up
      float a = s*9. + floor(aSeed.y*3.)*2.094; float r = 3.0*(1.-s*.45); vec3 q = vec3(cos(a+uT)*r, -2.6+6.0*s, sin(a+uT)*r) + .30*(aSeed.zwx-.5)*aSeed.z; p = mix(p, q, on); glow = mix(.12, smoothstep(0.,.1,s)*smoothstep(1.,.85,s)*1.3, on); }
    else { float h = (p.y+2.7)/4.2, up = smoothstep(h*.62, h*.62+.16, uGrow.x); p.y = mix(-2.75, p.y, up); glow = .25+.8*up; p.xz = rot(uT*.35)*p.xz; } }
  if (i==3) p += .035*vec3(sin(uT*2.+aSeed.x*30.), cos(uT*1.7+aSeed.y*30.), sin(uT*1.3+aSeed.z*30.));
  if (i==4) { float n = aSeed.w; float lit = extra < .5 ? smoothstep(n, n+.05, uGrow.y) : smoothstep(n, n+.05, uGrow.z);
    float push = lit*(1.-smoothstep(n+.05, n+.35, extra<.5?uGrow.y:uGrow.z)); glow = .22 + .75*lit + 1.4*push;
    float cy = extra < .5 ? 1.35 : -1.65; p.y -= cy; p *= 1.+.10*push; p.xz = rot((extra<.5?1.:-1.)*(uT-11.)*.42)*p.xz; p.yz = rot(.34+.05*sin(uT*1.2+extra))*p.yz; p.y += cy; }
  if (i==5) { if (extra < 1.5) { float h = extra<.5?uCols.x:uCols.y; float y = (p.y+3.4); float top = step(y, h+.02); glow = (.45+.65*smoothstep(h-.5,h,y))*top + .0; if (top < .5) { p.y = -3.4+h; glow = .06; }
      p.x -= extra<.5?-1.6:1.6; p.xz = rot(uT*.5)*p.xz; p.x += extra<.5?-1.6:1.6; }
    else { p.y = -3.4 + mod(p.y + uT*(.3+aSeed.x), 8.); glow = .3; } }
  return p;
}
void main(){
  int a = 0; for (int i=1;i<6;i++) if (uT >= uAt[i]) a = i;
  vec3 c1, c0; float g1, g0; vec3 p = live(a, figure(a), c1, g1); if (a==0) p.y -= .55; vec3 c = c1; float glow = g1, k = 0.;
  if (a > 0) { vec3 o = live(a-1, figure(a-1), c0, g0); if (a==1) o.y -= .55;
    float dl = .55*aSeed.x*aSeed.y + .22*clamp((o.x+4.)/8.,0.,1.), s = ease((uT-uAt[a]-dl)/.95); k = sin(s*3.14159);
    p = mix(o, p, s); float an = aSeed.z*6.283 + s*3.2; // swarm: a wide common swirl plus a little of its own
    p += k*vec3(1.0*sin(p.y*.8+uT*1.3)+.45*cos(an), .55*sin(p.x*.9+uT)+.4*sin(an), 1.7*cos(p.x*.55+p.y*.4+uT)+.9*(aSeed.w-.5));
    p.xz = rot(k*.75)*p.xz; c = mix(c0,c1,s); glow = mix(g0,g1,s)*(1.-.45*k); }
  p.xz = rot(uYaw)*p.xz; p.yz = rot(uPitch)*p.yz;
  // uFlat 0: no perspective at all, 1: strong perspective
  float cam = 10.5, z = cam/(cam - p.z*uFlat*1.15); z = clamp(z, .3, 4.);
  p.xy *= z*uZoom; float size = mix(.026,.036,uFlat)*(.65+.7*aSeed.y)*z*(1.+.5*k);
  float fine = (a==1||a==3) ? 1.-uFlat*.3 : 0.; size *= 1.-.42*fine*(1.-k);
  float far = mix(1., clamp(1.15*z*z-.15,.12,1.8), uFlat);
  if (uMirror < 0.) { p.y = -8.2 - p.y; p.x += .10*sin(p.y*5.+uT*2.2)*clamp((-4.0-p.y)*.6,0.,1.); if (p.y > -4.05) glow = 0.; glow *= .38*smoothstep(-8.,-4.,p.y); }
  p.xy += aTexCoord*size*2.4;
  vUv = aTexCoord; vC = c*glow*far*(.75+.25*sin(uT*4.+aSeed.x*90.));
  gl_Position = vec4(p.x*${UNIT}./540., (p.y*${UNIT}. + ${960 - CY}.)/960., 0., 1.);
}`;
const FRAG = `#version 300 es
precision highp float; in vec2 vUv; in vec3 vC; out vec4 o;
void main(){ float d = dot(vUv,vUv); float a = exp(-d*7.)*1.0 + exp(-d*2.2)*.10*(1.-min(d,1.)); if (d>1.) discard; o = vec4(vC*a*1.15, 1.); }`;
const BACKV = `#version 300 es
precision highp float; in vec3 aPosition; out vec2 vUv; void main(){ vUv = aPosition.xy*.5+.5; gl_Position = vec4(aPosition.xy,0.,1.); }`;
const BACKF = `#version 300 es
precision highp float; in vec2 vUv; uniform float uT; uniform vec3 uPool; out vec4 o; ${SKY}
void main(){ float line = (4.05*-${UNIT}. + ${960 - CY}.)/1920. + .5; vec3 c;
  if (vUv.y > line) c = sky(vUv, uT); else { float d = line - vUv.y; vec2 q = vec2(vUv.x + .012*sin(d*160./(1.+d*9.)-uT*2.)*(d*4.+.2), line + d*1.6); c = sky(q, uT)*.55 + vec3(.0,.012,.03); }
  float x = (vUv.x-.5); c += uPool*(exp(-x*x*9. - pow((vUv.y-line)*20.,2.))*.35 + exp(-x*x*7. - pow((vUv.y-.5)*3.2,2.))*.10);
  o = vec4(c,1.); }`;

/** Draws a flat picture and returns places of lights on it, taking colour numbers from the paint used. */
function sample(rand, n, paint) {
  const k = document.createElement('canvas'); k.width = 540; k.height = 960;
  const c = k.getContext('2d', { willReadFrequently: true }); c.scale(0.5, 0.5);
  paint(c); const d = c.getImageData(0, 0, 540, 960).data, hits = [];
  for (let i = 0; i < 540 * 960; i++) if (d[i * 4 + 3] > 120) hits.push(i);
  return Array.from({ length: n }, () => {
    const i = hits[Math.floor(rand() * hits.length)], x = (i % 540 + rand()) * 2, y = (Math.floor(i / 540) + rand()) * 2;
    return [(x - 540) / UNIT, (CY - y) / UNIT, (rand() - 0.5) * 0.05, Math.round(d[i * 4] / 50)];
  });
}
const paintOf = (i) => `rgb(${i * 50},0,0)`; // colour number as red

export async function setup() {
  p5.disableFriendlyErrors = true;
  const p = await new Promise((ready) => { new p5((s) => { s.setup = () => { s.pixelDensity(1); s.createCanvas(W, H, s.WEBGL); s.noLoop(); ready(s); }; }); });
  const rand = seeded(9), TAU = Math.PI * 2, gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const tints = [OPUS, DEEP, GOLD, FOAM, '#7a6bff', '#ff9a5f'].map(rgb).flat();
  const seeds = Array.from({ length: COUNT }, () => [rand(), rand(), rand(), rand()]);
  const F = [[], [], [], [], [], []];

  // 0: the boss: a crown (Opus) over a globe (DeepSeek)
  for (let i = 0; i < COUNT; i++) {
    if (i < COUNT * 0.42) {
      const a = rand() * TAU, u = rand(), kind = rand(), R = 1.75;
      const spike = 1 - Math.abs(((a / TAU) * 7) % 1 - 0.5) * 2, top = 0.35 + 1.55 * spike ** 1.15;
      if (kind < 0.16) { const r = R + 0.06 * gauss(); F[0].push([Math.cos(a) * r, 1.45 + 0.05 * gauss(), Math.sin(a) * r, 2]); }
      else if (kind < 0.27) { const j = Math.floor(rand() * 7), b = ((j + 0.5) / 7) * TAU, e = rand() * TAU, z = rand() * 2 - 1, q = Math.sqrt(1 - z * z) * 0.17, fl = 1.24; F[0].push([Math.cos(b) * R * fl + q * Math.cos(e), 3.5 + z * 0.17, Math.sin(b) * R * fl + q * Math.sin(e), 0]); }
      else if (kind < 0.62) { const r = R * (1 + 0.13 * top); F[0].push([Math.cos(a) * r, 1.45 + top, Math.sin(a) * r, 2]); }
      else { const h = top * u, r = R * (1 + 0.13 * h); F[0].push([Math.cos(a) * r, 1.45 + h, Math.sin(a) * r, u < 0.5 ? 0 : 5]); }
    } else {
      const j = rand(), R = 1.95; let z, a;
      if (j < 0.4) { z = Math.sin(((Math.floor(rand() * 9) + 0.5) / 9 - 0.5) * Math.PI); a = rand() * TAU; } else if (j < 0.8) { a = (Math.floor(rand() * 16) / 16) * TAU; z = Math.sin((rand() - 0.5) * Math.PI); } else { z = rand() * 2 - 1; a = rand() * TAU; }
      const q = Math.sqrt(1 - z * z) * R; F[0].push([q * Math.cos(a), -1.2 + z * R, q * Math.sin(a), 10 + 1]);
    }
  }
  // 1: flat slide with two windows; every fourth light is part of the message
  const windows = sample(rand, COUNT, (c) => {
    const win = (y, ink, name, text) => {
      c.strokeStyle = c.fillStyle = paintOf(ink); c.lineWidth = 9; c.beginPath(); c.roundRect(90, y, 860, 350, 48); c.stroke();
      c.font = `800 78px ${DISPLAY}`; c.fillText(name, 140, y + 105); c.fillRect(140, y + 140, 760, 5);
      c.font = `700 58px ${MONO}`; c.fillStyle = paintOf(3); c.fillText(text, 140, y + 232);
    };
    win(570, 0, 'Opus 5.6', '> 3 build jobs_'); win(1090, 1, 'DeepSeek', '> reading brief_');
  });
  windows.forEach((q, i) => F[1].push(i % 5 === 0 ? [q[0], q[1], q[2], 10 + (i % 10 ? 0 : 2)] : q));
  // 2: three buildings, one per job; every fifth light carries the answer
  for (let i = 0; i < COUNT; i++) {
    if (i % 5 === 0) { F[2].push([gauss() * 3, -2.7, gauss() * 3, 10 + 2]); continue; }
    const b = i % 3, a = (b / 3) * TAU + 0.5, cx = Math.cos(a) * 1.75, cz = Math.sin(a) * 1.75, high = [4.2, 3.1, 3.6][b], floors = [10, 7, 8][b], s = 0.72;
    const kind = rand(), side = Math.floor(rand() * 4), u = rand() * 2 - 1; let x, z, y;
    if (kind < 0.55) { y = (Math.floor(rand() * (floors + 1)) / floors) * high; [x, z] = [[u, 1], [u, -1], [1, u], [-1, u]][side]; }
    else if (kind < 0.8) { y = rand() * high; [x, z] = [[1, 1], [1, -1], [-1, 1], [-1, -1]][side]; }
    else { y = (Math.floor(rand() * floors) + 0.25 + 0.5 * rand()) / floors * high; const w = (Math.floor(rand() * 4) - 1.5) * 0.45 + (rand() - 0.5) * 0.2; [x, z] = [[w, 1], [w, -1], [1, w], [-1, w]][side]; }
    F[2].push([cx + x * s, -2.7 + y, cz + z * s, kind < 0.8 ? 1 : 2]);
  }
  // 3: flat slide: the number itself
  F[3] = sample(rand, COUNT, (c) => { c.textAlign = 'center'; c.font = `800 700px ${DISPLAY}`; const g = c; g.fillStyle = paintOf(2); g.fillText('51', 520, 1270); c.font = `700 74px ${MONO}`; c.fillStyle = paintOf(3); c.fillText('hidden checks', 520, 1420); });
  // 4: two rings with 51 beads each
  for (let i = 0; i < COUNT; i++) {
    const o = i % 2, bead = Math.floor(rand() * 51), a = (bead / 51) * TAU, R = 2.75, z = rand() * 2 - 1, e = rand() * TAU, r = 0.142 * Math.cbrt(rand()), q = Math.sqrt(1 - z * z) * r;
    seeds[i][3] = (bead / 51) * 0.92; // also: when this bead lights up
    F[4].push([Math.cos(a) * (R + q * Math.cos(e)), (o ? -1.65 : 1.35) + z * r, Math.sin(a) * (R + q * Math.cos(e)) + q * Math.sin(e), o * 10 + o]);
  }
  // 5: two columns, 0.066 high per cent, so to scale
  for (let i = 0; i < COUNT; i++) {
    const kind = i % 8; if (kind === 7) { F[5].push([gauss() * 5, rand() * 8, gauss() * 3, 20 + (rand() < 0.5 ? 0 : 1)]); continue; }
    const o = kind < 5 ? 0 : 1, tall = (o ? 11 : 81) * 0.066, a = rand() * TAU, u = rand(), disc = rand() < 0.16, r = 0.95 * (disc ? Math.sqrt(rand()) : 1);
    const cent = Math.floor(u * (o ? 11 : 81)); F[5].push([(o ? 1.6 : -1.6) + Math.cos(a) * r, -3.4 + (disc ? tall : (cent + 0.5 * rand()) * 0.066), Math.sin(a) * r, o * 10 + (o ? 1 : 0)]);
  }

  const swarm = new p5.Geometry(1, 1), screen = new p5.Geometry(1, 1);
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (let i = 0; i < COUNT; i++) {
    corners.forEach(([x, y]) => {
      swarm.vertices.push(new p5.Vector(x, y, 0)); swarm.uvs.push(x, y);
      F.forEach((f, j) => swarm.vertexProperty(`aP${j}`, f[i])); swarm.vertexProperty('aSeed', seeds[i]);
    });
    const n = i * 4; swarm.faces.push([n, n + 1, n + 2], [n + 1, n + 3, n + 2]);
  }
  corners.forEach(([x, y]) => { screen.vertices.push(new p5.Vector(x, y, 0)); screen.uvs.push(x, y); }); screen.faces.push([0, 1, 2], [1, 3, 2]);
  const lights = p.createShader(VERT, FRAG), back = p.createShader(BACKV, BACKF);
  p.noStroke(); p.fill(255);

  const flat = keys([0, 1], [2.1, 1], [2.9, 0], [3.3, 0], [4.4, 1], [9.2, 1], [10.1, 0], [11.0, 0], [12.0, 1], [16.9, 1], [18.0, 0]);
  const yaw = keys([0, -0.25], [2.2, 0.2], [2.9, 0], [3.3, 0], [4.6, 0.62], [5.7, 0.3], [9.2, 0.3], [10.1, 0], [11, 0], [12.6, 0], [18, 0]);
  const pitch = keys([0, 0.16], [2.2, 0.16], [2.9, 0], [3.3, 0], [4.6, 0.2], [6.5, 0.34], [9.2, 0.26], [10.1, 0], [11, 0], [12, 0.12], [14.4, 0.12], [15.6, 0.24], [17, 0.2], [18, 0]);
  const zoom = keys([0, 0.86], [2.0, 0.88], [2.9, 1], [4.5, 0.95], [7, 1.12], [9.2, 1.05], [10.1, 1], [11.1, 1.03], [14.3, 1], [18, 1]);
  const scene = p.createFramebuffer({ width: W, height: H, density: 1, format: p.HALF_FLOAT, depth: false, antialias: false });
  const film = p.createShader(BACKV, `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uImage; out vec4 o;
void main(){ vec3 c = texture(uImage, vUv).rgb; float m = max(c.r, max(c.g, c.b)); float k = m < .55 ? 1. : (.55 + .45*(1.-exp(-(m-.55)*.9)))/m; c *= k; c = mix(c, vec3(max(c.r,max(c.g,c.b))), .38*smoothstep(1.2, 7., m)); o = vec4(c, 1.); }`);
  const pool = (t) => { const o = rgb(OPUS), d = rgb(DEEP), g = rgb(GOLD), s = smooth(5.2, 6.4, t) * (1 - smooth(9.2, 10, t)), n = smooth(9.2, 10, t) * (1 - smooth(11, 12, t)); return o.map((x, i) => mix(mix(x, d[i], s), g[i], n)); };
  const cents = (t) => [81 * smooth(14.8, 16.4, t), 11 * smooth(16.7, 17.7, t)];
  const opusLit = (t) => mix(0, 1.35, clamp((t - 11.5) / 1.75)), deepLit = (t) => mix(0, 1.35, clamp((t - 13.2) / 1.2));

  function render(t) {
    const gl = p.drawingContext; scene.begin(); gl.disable(gl.DEPTH_TEST);
    p.blendMode(p.BLEND); p.shader(back); back.setUniform('uT', t); back.setUniform('uPool', pool(t)); p.model(screen);
    p.blendMode(p.ADD); p.shader(lights);
    const [a, b] = cents(t);
    const u = { uT: t, uFlat: flat(t), uYaw: yaw(t), uPitch: pitch(t), uZoom: zoom(t), uAt: AT, uTint: tints, uGrow: [smooth(5.9, 8.2, t) * 1.1, opusLit(t), deepLit(t)], uCols: [a * 0.066, b * 0.066] };
    for (const sign of [-1, 1]) { for (const [k, v] of Object.entries(u)) lights.setUniform(k, v); lights.setUniform('uMirror', sign); p.model(swarm); }
    p.blendMode(p.BLEND); scene.end(); gl.disable(gl.DEPTH_TEST); p.shader(film); film.setUniform('uImage', scene); p.model(screen);
  }
  const small = document.createElement('canvas'); small.width = 270; small.height = 480; const sc = small.getContext('2d');
  const over = (c, t) => {
    sc.filter = 'blur(7px)'; sc.drawImage(c.canvas, 0, 0, 270, 480); sc.filter = 'none';
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.34; c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, W, H); c.restore();
    const label = (big, name, x, y, color, a, s = 1) => { if (a <= 0) return; c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.translate(540 + x * UNIT, CY - y * UNIT); c.scale(s, s); c.shadowColor = color; c.shadowBlur = 30; c.fillStyle = FOAM; c.font = `800 118px ${DISPLAY}`; c.fillText(big, 0, 0); c.shadowBlur = 0; c.fillStyle = color; c.font = `700 38px ${MONO}`; c.fillText(name, 0, 48); c.restore(); };
    const show = smooth(11.7, 12.3, t) * (1 - smooth(14.0, 14.3, t));
    label(`${Math.min(51, Math.round((51 * opusLit(t)) / 0.95))}/51`, 'Opus alone', 0, 1.3, OPUS, show, 0.9); label(`${Math.min(51, Math.round((51 * deepLit(t)) / 0.95))}/51`, 'DeepSeek', 0, -1.7, DEEP, show, 0.9);
    const [a, b] = cents(t), cash = (v) => `$0.${String(Math.round(v)).padStart(2, '0')}`;
    label(cash(a), 'Opus alone', -1.6, -3.4 + a * 0.066 + 0.72, OPUS, smooth(15, 15.4, t), 0.8); label(cash(b), 'DeepSeek', 1.6, -3.4 + b * 0.066 + 0.72, DEEP, smooth(16.7, 17.1, t), 0.8);
  };
  render(1);
  return shutter(p.drawingContext.canvas, render, over, 4);
}
