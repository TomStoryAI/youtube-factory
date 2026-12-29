// GSAP + SVG. One paused timeline; draw(t) only seeks it.
// Timeline time = 10 + t: idle motion starts somewhere in the first ten seconds, so it is already
// running at t = 0, and the falling drop is placed twice (9.55 and 19.55), so the loop closes by itself.
import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { Physics2DPlugin } from 'gsap/Physics2DPlugin';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(MorphSVGPlugin, DrawSVGPlugin, MotionPathPlugin, Physics2DPlugin, CustomEase);
gsap.defaults({ lazy: false, overwrite: false });

const CX = 540;
const WATER = 1320; // where the drop hits; the mirror line
const HORIZON = 1080;
const FLAT = 0.25; // rings in perspective
const TAU = Math.PI * 2;
const f = (n) => n.toFixed(2);

const random = (() => {
  let s = 20240;
  return (a, b) => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return a + (((x ^ (x >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
})();

/* ---------- shapes ---------- */

/** Smooth curve through points (Catmull-Rom as cubic Beziers). */
function smooth(p, closed) {
  const n = p.length;
  const at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])},${f(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
/** tail > 0 points up, tail < 0 points down. */
function dropShape(r, tail, n = 20) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * TAU;
    const s = Math.sin(a) * -Math.sign(tail || 1); // 1 at the tail
    const k = Math.max(0, s) ** 3 * Math.abs(tail);
    p.push([Math.cos(a) * r * (1 - 0.32 * Math.min(1, k)), Math.sin(a) * r * (1 + k)]);
  }
  return smooth(p, true);
}
function flower(r) {
  const p = [];
  for (let i = 0; i < 5; i++) {
    const c = -Math.PI / 2 + (i / 5) * TAU;
    for (const [da, k] of [[0, 0.94], [0.4, 0.96], [TAU / 10, 0.52], [TAU / 5 - 0.4, 0.96]])
      p.push([Math.cos(c + da) * r * k, Math.sin(c + da) * r * k]);
  }
  return smooth(p, true);
}
function clump(r) {
  const p = [];
  const n = 11;
  const phase = random(0, 1);
  for (let i = 0; i < n * 2; i++) {
    const a = ((i + phase) / (n * 2)) * TAU;
    const k = i % 2 ? 0.93 : random(1, 1.1);
    p.push([Math.cos(a) * r * k * 1.08, Math.sin(a) * r * k * 0.88]);
  }
  return smooth(p, true);
}
const petal = (l, w, tip = 0) =>
  `M0,0C${-w * 0.75},${-l * 0.12} ${-w * 1.05},${-l * 0.62} ${tip},${-l}C${w * 1.05},${-l * 0.62} ${w * 0.75},${-l * 0.12} 0,0Z`;
const leaf = (l) => `M0,0C${l * 0.25},${-l * 0.42} ${l * 0.75},${-l * 0.36} ${l},0C${l * 0.72},${l * 0.3} ${l * 0.25},${l * 0.3} 0,0Z`;
/** Splash crown; w = half width, h = height, same number of points for every size. */
function crown(w, h, flare, spike) {
  const p = [[-w * 0.72, 30]];
  const n = 7;
  const add = (u, y, dx) => p.push([u * w * (0.8 + 0.2 * y + flare * 0.22 * y * y) + dx, -h * y]);
  for (let i = 0; i < n; i++) {
    // Fingers with round heads stand closer together towards the edge, as on a real round wall.
    const u = Math.sin(((i / (n - 1)) * 2 - 1) * 1.45);
    const top = 0.62 + spike * [0.62, 0.36, 0.55, 0.3, 0.5, 0.42, 0.6][i];
    const thin = w * 0.034;
    add(u, 0.56, -thin * 1.5);
    add(u, top - 0.12, -thin * 0.55);
    add(u, top - 0.03, -thin);
    add(u, top + 0.03, 0);
    add(u, top - 0.03, thin);
    add(u, top - 0.12, thin * 0.55);
    add(u, 0.56, thin * 1.5);
    if (i < n - 1) add(Math.sin((((i + 0.5) / (n - 1)) * 2 - 1) * 1.45), 0.47, 0);
  }
  p.push([w * 0.72, 30]);
  return smooth(p, true);
}
const jet = (w, h, head) =>
  smooth([[-w * 2.4, 20], [-w * 1.1, -h * 0.12], [-w * 0.55, -h * 0.5], [-head, -h * 0.86], [0, -h], [head, -h * 0.86], [w * 0.55, -h * 0.5], [w * 1.1, -h * 0.12], [w * 2.4, 20]], true);

/* ---------- small DOM helpers ---------- */

const NS = 'http://www.w3.org/2000/svg';
function el(parent, name, attrs = {}) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent.appendChild(e);
  return e;
}
/** Group with its origin at its own zero point. */
function group(parent, vars = {}, attrs) {
  const g = el(parent, 'g', attrs);
  gsap.set(g, { svgOrigin: '0 0', ...vars });
  return g;
}
const stops = (list) => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
const linear = (id, list, extra = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${extra}>${stops(list)}</linearGradient>`;
const radial = (id, list, extra = '') => `<radialGradient id="${id}" ${extra}>${stops(list)}</radialGradient>`;

const DEFS = `<defs>
${linear('night', [[0, '#04061a'], [0.45, '#0d1244'], [0.8, '#1d2470'], [1, '#2f4a9c']])}
${linear('dusk', [[0, '#1b0f4d'], [0.35, '#54218a'], [0.72, '#c1407f'], [1, '#ffa07a']])}
${linear('seaNight', [[0, '#27418f'], [0.12, '#142462'], [0.5, '#090f36'], [1, '#03051a']])}
${linear('seaDusk', [[0, '#ff9a80'], [0.1, '#b0407f'], [0.36, '#4a1d78'], [1, '#150a3a']])}
${radial('moon', [[0, '#fffbe6'], [0.45, '#ffe9b8'], [0.8, '#ffc48c'], [1, '#ff9d7d']], 'cx=".45" cy=".36" r=".68"')}
${radial('halo', [[0, '#ffd9a0', 0.75], [0.42, '#ff9a86', 0.42], [0.7, '#e0559a', 0.14], [1, '#e0559a', 0]])}
${radial('cool', [[0, '#d8fbff', 0.95], [0.16, '#7fe9ff', 0.5], [0.45, '#3d8bff', 0.16], [1, '#3d6bff', 0]])}
${radial('warm', [[0, '#fff6d8', 1], [0.2, '#ffd98a', 0.6], [0.5, '#ff8f7a', 0.2], [1, '#ff6fa8', 0]])}
${radial('drop', [[0, '#ffffff'], [0.3, '#c9fbff'], [0.62, '#46cdf7'], [0.86, '#2a6bea'], [1, '#8a7bff']], 'cx=".42" cy=".7" r=".66"')}
${linear('trail', [[0, '#7fe9ff', 0], [1, '#a9f3ff', 0.6]])}
${linear('splash', [[0, '#ffffff', 0.95], [0.4, '#8feaff', 0.75], [1, '#2f7cf0', 0.35]])}
${linear('strand', [[0, '#ffe08a'], [0.45, '#ffc46b'], [0.75, '#ff8d6b'], [1, '#d9f8ff']], 'gradientUnits="userSpaceOnUse" x1="0" y1="260" x2="0" y2="1320"')}
${linear('bark', [[0, '#5b1d6b'], [1, '#2a0f4a']])}
${linear('clumpA', [[0, '#1f9c9b'], [0.5, '#12627f'], [1, '#123162']])}
${linear('clumpB', [[0, '#57e0b8'], [0.45, '#1b9d9c'], [1, '#124c78']])}
${linear('petalA', [[0, '#ff9ccb'], [0.55, '#e0458f'], [1, '#7a1d78']])}
${linear('petalB', [[0, '#ffd0de'], [0.5, '#ff72a8'], [1, '#a5268a']])}
${linear('petalC', [[0, '#fff4ea'], [0.4, '#ffb3c6'], [1, '#e0458f']])}
${radial('blossom0', [[0, '#ff5d7a'], [0.45, '#ff9aa8'], [1, '#ffe3dc']])}
${radial('blossom1', [[0, '#ff8a3d'], [0.5, '#ffc35c'], [1, '#fff0b8']])}
${radial('blossom2', [[0, '#d63fa0'], [0.5, '#ff7fbf'], [1, '#ffd4ec']])}
${linear('leaf0', [[0, '#c8f56a'], [1, '#2fb98a']])}
${linear('leaf1', [[0, '#7df0c4'], [1, '#1a8f98']])}
${linear('koi', [[0, '#e8263f'], [0.5, '#ff5f3a'], [1, '#ffd2a0']])}
${linear('wing', [[0, '#fff3b0'], [1, '#ff7ab8']])}
${linear('hill1', [[0, '#5a3a9c'], [1, '#3a2a86']])}
${linear('hill2', [[0, '#33227a'], [1, '#1c1a5c']])}
<clipPath id="aboveHorizon"><rect x="-300" y="-400" width="1680" height="${HORIZON + 400}"/></clipPath>
<clipPath id="nearHalf"><rect x="-300" y="${WATER}" width="1680" height="900"/></clipPath>
</defs>`;

export async function setup({ width, height }) {
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#04061a';
  const frame = document.createElement('div');
  frame.style.cssText = `position:absolute;left:0;top:0;width:${width}px;height:${height}px;overflow:hidden;background:#04061a`;
  const stage = document.createElement('div');
  stage.style.cssText = `position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:540px ${WATER}px`;
  frame.appendChild(stage);
  document.body.appendChild(frame);
  const layer = (h, css) => {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('width', 1080);
    s.setAttribute('height', h);
    s.setAttribute('viewBox', `0 0 1080 ${h}`);
    s.style.cssText = `position:absolute;left:0;top:0;${css}`;
    stage.appendChild(s);
    return s;
  };
  const back = layer(1920, 'overflow:visible');
  back.innerHTML = DEFS;
  // Everything that stands on the water: cut at the water line and mirrored by the browser.
  const world = layer(WATER, 'overflow:hidden;-webkit-box-reflect:below 0 linear-gradient(transparent 45%,rgba(0,0,0,.62))');
  const front = layer(1920, 'overflow:visible');

  const tl = gsap.timeline({ paused: true });
  const S = 10;
  /** Endless soft to and fro; `period` divides 10 so that the loop closes. */
  const sway = (target, vars, period, phase = random(0, period)) =>
    tl.to(target, { ...vars, duration: period / 2, repeat: Math.ceil(24 / period) * 2, yoyo: true, ease: 'sine.inOut' }, phase);

  /* ---------- sky, moon, hills, water ---------- */

  const sky = (fill) => el(back, 'rect', { x: -200, y: -400, width: 1480, height: HORIZON + 402, fill });
  sky('url(#night)');
  const starGroup = el(back, 'g', { fill: '#dff6ff' });
  for (let i = 0; i < 110; i++) {
    const star = el(starGroup, 'circle', { cx: f(random(-40, 1120)), cy: f(random(-60, 1000)), r: f(random(1, 3.6)), opacity: 0.95 });
    sway(star, { opacity: 0.15 }, gsap.utils.wrap([2.5, 10 / 3, 5], i));
  }
  const dusk = sky('url(#dusk)');
  const skyClip = el(back, 'g', { 'clip-path': 'url(#aboveHorizon)' });
  const moon = group(skyClip, { x: CX, y: 1620, scale: 0.7 });
  const halo = group(moon);
  el(halo, 'circle', { r: 900, fill: 'url(#halo)' });
  sway(halo, { scale: 1.08 }, 5, 0);
  el(moon, 'circle', { r: 435, fill: 'url(#moon)' });

  [[250, 880, 1.2, 130], [860, 800, 1, -150], [130, 330, 0.8, 110], [930, 250, 0.9, -120], [560, 965, 1.4, 90]].map(([x, y, s, drift], i) => {
    const g = group(skyClip, { x: x - drift, y, scale: s, opacity: 0 });
    el(g, 'path', { d: 'M-190,0C-150,-6 -120,-34 -70,-28C-40,-62 40,-58 62,-26C110,-36 140,-8 200,0C140,12 -130,12 -190,0Z', fill: i % 2 ? '#ffd3c4' : '#ff9fb4', opacity: 0.62 });
    tl.to(g, { opacity: 1, duration: 1.4, ease: 'sine.inOut' }, S + 3 + i * 0.12)
      .to(g, { x: x + drift, duration: 6, ease: 'sine.inOut' }, S + 2.8)
      .to(g, { opacity: 0, duration: 0.9, ease: 'sine.inOut' }, S + 7.2 + i * 0.08);
    return g;
  });

  const hillPath = (list) => smooth([[-300, 60], [-300, 0], ...list, [1380, 0], [1380, 60]], false) + 'Z';
  el(back, 'rect', { x: -200, y: HORIZON, width: 1480, height: 1100, fill: 'url(#seaNight)' });
  const seaDusk = el(back, 'rect', { x: -200, y: HORIZON, width: 1480, height: 1100, fill: 'url(#seaDusk)' });
  gsap.set([dusk, seaDusk], { opacity: 0 });
  const moonPath = el(back, 'ellipse', { cx: CX, cy: HORIZON + 60, rx: 420, ry: 420, fill: 'url(#halo)', opacity: 0, 'clip-path': 'url(#nearHalf)' });
  const hills = [];
  for (const [fill, list, op] of [
    ['url(#hill1)', [[-90, -120], [60, -230], [200, -110], [330, -50], [540, -26], [760, -60], [900, -150], [1030, -260], [1180, -100]], 0.85],
    ['url(#hill2)', [[-60, -60], [90, -120], [230, -66], [400, -14], [600, -10], [720, -26], [850, -84], [980, -130], [1130, -60]], 0.95],
  ]) {
    for (const side of [1, -1]) {
      const g = group(back, { y: HORIZON, scaleY: 0.42 * side }, { opacity: side > 0 ? op : 0.4 });
      if (side < 0) el(g, 'rect', { width: 0, height: 0 });
      el(g, 'path', { d: hillPath(list).replace(/60\.00/g, side > 0 ? '4.00' : '0.00'), fill });
      hills.push([g, side]);
    }
  }

  // Glints: short strokes that breathe. Warm ones appear with the moon.
  const glints = (parent, n, colour, w, y0, y1, xs, op) => {
    const g = el(parent, 'g', { stroke: colour, 'stroke-linecap': 'round', opacity: op });
    for (let i = 0; i < n; i++) {
      const v = random(0, 1);
      const y = y0 + (y1 - y0) * v ** 1.4;
      const l = w * (0.35 + v) * random(0.5, 1.2);
      const h = group(g, { x: CX + random(-1, 1) * xs * (0.7 + 0.5 * v), y, scaleX: 0.15, opacity: 0.15 });
      el(h, 'line', { x1: -l, x2: l, 'stroke-width': f(1.6 + 4 * v) });
      sway(h, { scaleX: 1, opacity: 1, x: `+=${f(random(-26, 26))}` }, gsap.utils.wrap([2.5, 10 / 3, 5], i));
    }
    return g;
  };
  glints(back, 46, '#8fd4ff', 60, HORIZON + 8, 1900, 560, 0.4);
  const warmGlints = glints(back, 44, '#ffe2ae', 70, HORIZON + 6, 1880, 260, 0);

  /* ---------- rings ---------- */

  const ringBack = el(back, 'g', { fill: 'none' });
  const ringFront = el(front, 'g', { fill: 'none', 'clip-path': 'url(#nearHalf)' });
  const ring = (time, { x = CX, r = 900, dur = 2.6, w = 12, colour = '#c9f6ff', op = 0.95, from = 4, soft = 0.08 }) => {
    const pair = [ringBack, ringFront].map((p) => el(p, 'ellipse', { cx: x, cy: WATER, rx: from, ry: from * FLAT, stroke: colour, 'stroke-width': w, opacity: 0 }));
    tl.to(pair, { attr: { rx: r, ry: r * FLAT, 'stroke-width': 1 }, duration: dur, ease: 'power2.out' }, S + time)
      .to(pair, { opacity: op, duration: soft, ease: 'none' }, S + time)
      .to(pair, { opacity: 0, duration: dur - soft, ease: 'sine.in' }, S + time + soft);
  };
  [1, 1.13, 1.3, 1.52, 1.8, 2.1].forEach((time, i) => ring(time, { r: 1000 - i * 110, w: 18 - i * 2, colour: i % 2 ? '#7fe0ff' : '#e6fdff' }));
  for (let i = 0; i < 6; i++) ring(2.7 + i * 0.85, { r: 820, dur: 2.5, w: 6, op: 0.6, from: i ? 350 : 60, soft: 0.5, colour: '#ffe3d0' });
  [8.42, 8.56, 8.74].forEach((time, i) => ring(time, { r: 640 - i * 130, dur: 1.4 - i * 0.12, w: 12 - i * 2 }));

  const flash = group(back, { x: CX, y: WATER, scaleX: 0.2, scaleY: 0.05, opacity: 0 });
  el(flash, 'circle', { r: 700, fill: 'url(#cool)' });
  // Light on the water under the falling drop, twice because the drop falls twice on the timeline.
  for (const s of [S - 0.45, S + 9.55])
    tl.fromTo(flash, { scaleX: 0.2, scaleY: 0.05, opacity: 0 }, { scaleX: 0.55, scaleY: 0.14, opacity: 0.7, duration: 1.45, ease: 'power2.in', immediateRender: false }, s);
  tl.to(flash, { scaleX: 1.6, scaleY: 0.5, opacity: 1, duration: 0.22, ease: 'power2.out' }, S + 1)
    .to(flash, { scaleX: 2, scaleY: 0.62, opacity: 0, duration: 1.3, ease: 'power1.inOut' }, S + 1.22);

  /* ---------- tree ---------- */

  const swayer = group(world);
  gsap.set(swayer, { svgOrigin: `${CX} ${WATER}`, rotation: -0.8 });
  sway(swayer, { rotation: 0.8 }, 5, 0.6);
  const lotusBack = group(world, { x: CX, y: WATER + 8 });
  world.insertBefore(lotusBack, swayer);
  const clumpLayer = el(swayer, 'g');
  const strandLayer = el(swayer, 'g', { fill: 'none', 'stroke-linecap': 'round' });
  const clumpFront = el(swayer, 'g');
  const leafLayer = el(swayer, 'g');
  const blossomLayer = el(world, 'g');

  const clumpSpec = [
    [300, 690, 150, 0], [780, 690, 150, 0], [195, 585, 112, 0], [885, 585, 112, 0], [290, 430, 128, 0], [790, 430, 128, 0],
    [540, 350, 165, 0], [410, 540, 180, 0], [670, 540, 180, 0], [540, 640, 150, 0],
    [235, 660, 84, 1], [850, 670, 84, 1], [400, 380, 92, 1], [690, 360, 92, 1], [545, 505, 104, 1], [350, 560, 70, 1], [745, 555, 74, 1],
  ];
  clumpSpec.forEach(([x, y, r, top], i) => {
    const g = group(top ? clumpFront : clumpLayer, { x: CX + (x - CX) * 0.35, y: y + 190, scale: 0 });
    const inner = group(g);
    el(inner, 'path', { d: clump(r), fill: top ? 'url(#clumpB)' : 'url(#clumpA)', opacity: top ? 0.92 : 1 });
    sway(inner, { scaleX: 1.035, scaleY: 0.97, y: 7 }, 2.5);
    const late = Math.hypot(x - CX, y - 700) / 400;
    tl.to(g, { x, y, duration: 1.3, ease: 'power3.out' }, S + 2.85 + late * 0.5)
      .to(g, { scale: 1, duration: 1.5, ease: 'back.out(1.7)' }, S + 2.85 + late * 0.5)
      .to(g, { x: CX + (x - CX) * 0.2, y: y + 260, scale: 0, duration: 0.85, ease: 'power2.in' }, S + 7.05 + (1 - Math.min(1, late)) * 0.3);
  });

  // The rings themselves become the tree: half ellipses morph into branches.
  const tips = [];
  const N = 25;
  for (let i = 0; i < N; i++) {
    const u = (i / (N - 1)) * 2 - 1;
    const a = -Math.PI / 2 + u * 1.75;
    const reach = i % 2 ? 0.66 : 0.88;
    const tip = [CX + Math.cos(a) * 400 * reach, 600 + Math.sin(a) * 320 * reach];
    tips.push(tip);
    const base = [CX + u * 46, WATER + 10];
    const c1 = [CX - u * 46, 1020];
    const c2 = [CX + u * 60, 830 - Math.abs(u) * 10];
    const branch = [];
    const arc = [];
    const pair = Math.min(i, N - 1 - i);
    const r = 120 + ((pair * 5) % 13) * 32;
    const dir = u < 0 ? -1 : 1;
    for (let k = 0; k <= 8; k++) {
      const s = k / 8;
      const q = 1 - s;
      branch.push([0, 1].map((c) => q ** 3 * base[c] + 3 * q * q * s * c1[c] + 3 * q * s * s * c2[c] + s ** 3 * tip[c]));
      arc.push([CX + dir * Math.sin((s * Math.PI) / 2) * r, WATER + 2 - Math.cos((s * Math.PI) / 2) * r * FLAT]);
    }
    const p = el(strandLayer, 'path', { d: smooth(arc), stroke: 'url(#strand)', 'stroke-width': 3, opacity: 0 });
    const start = S + 2.05 + (Math.min(i, N - 1 - i) % 9) * 0.05;
    gsap.set(p, { drawSVG: '0% 0%' });
    tl.to(p, { drawSVG: '0% 100%', opacity: 1, duration: 0.9, ease: 'power2.out' }, start - 0.5)
      .to(p, { morphSVG: { shape: smooth(branch), shapeIndex: 0 }, duration: 1.7, ease: 'power3.inOut' }, start)
      .to(p, { attr: { 'stroke-width': 11 - Math.abs(u) * 5 }, duration: 1.4, ease: 'sine.inOut' }, start + 0.3)
      .to(p, { drawSVG: '0% 0%', duration: 0.95, ease: 'power2.inOut' }, S + 7.12 + (i % 5) * 0.04)
      .to(p, { opacity: 0, duration: 0.12 }, S + 7.97 + (i % 5) * 0.04);
  }

  for (let i = 0; i < 84; i++) {
    const a = i * 2.39996;
    const k = Math.sqrt((i + 6) / 90);
    const x = CX + Math.cos(a) * 455 * k;
    const y = 555 + Math.sin(a) * 335 * k;
    const out = (Math.atan2(y - 760, x - CX) * 180) / Math.PI;
    const g = group(leafLayer, { x, y, rotation: out - 120, scale: 0 });
    const inner = group(g, { rotation: -9 });
    el(inner, 'path', { d: leaf(random(40, 74)), fill: `url(#leaf${i % 2})`, opacity: 0.95 });
    sway(inner, { rotation: 9 }, i % 2 ? 2.5 : 10 / 3);
    const s = S + 3.5 + k * 0.95 + random(0, 0.15);
    tl.to(g, { scale: 1, rotation: out + random(-35, 35), duration: 1.2, ease: 'back.out(2.2)' }, s)
      .to(g, { scale: 0, x: CX + (x - CX) * 0.45, y: y + 170, rotation: `+=140`, duration: 0.7, ease: 'power2.in' }, S + 6.95 + (1 - k) * 0.35);
  }

  /* ---------- splash drops that stay in the air and open as blossoms ---------- */

  const M = 44;
  for (let i = 0; i < M; i++) {
    const a = i * 2.39996 + 0.6;
    const k = Math.sqrt((i + 0.8) / M);
    const x = CX + Math.cos(a) * 425 * k + random(-14, 14);
    const y = 550 + Math.sin(a) * 325 * k + random(-14, 14);
    const r = 27 + 25 * random(0, 1) ** 1.3 + (i < 5 ? 14 : 0);
    const g = group(blossomLayer, { x: CX + random(-60, 60), y: WATER + 30, scale: 0.5 });
    const float = group(g, { y: -7, x: -4 });
    sway(float, { y: 7, x: 4 }, i % 2 ? 5 : 10 / 3);
    const glow = el(float, 'circle', { r: r * 1.25, fill: 'url(#cool)', opacity: 0.9 });
    const spin = group(float, { rotation: 0 });
    const shape = el(spin, 'path', { d: dropShape(r * 0.36, 0.7), fill: '#c8f8ff' });
    const open = el(spin, 'path', { d: dropShape(r * 0.36, 0.7), fill: `url(#blossom${i % 3})`, opacity: 0 });
    const heart = group(spin, { scale: 0 });
    el(heart, 'circle', { r: r * 0.24, fill: '#fff6c9' });
    el(heart, 'circle', { r: r * 0.12, fill: '#ff9d3c' });
    const up = S + 1.03 + random(0, 0.16);
    const bloom = S + 3.35 + k * 1.1 + random(0, 0.2);
    const home = S + 6.95 + (1 - k) * 0.45 + random(0, 0.08);
    const turn = random(-50, 50);
    const both = [shape, open];
    tl.to(g, { y, duration: 1.75, ease: 'power3.out' }, up)
      .to(g, { x, duration: 2, ease: 'power2.out' }, up)
      .to(g, { scale: 1, duration: 0.6, ease: 'sine.out' }, up)
      .to(both, { morphSVG: { shape: flower(r), shapeIndex: 0 }, duration: 1.15, ease: 'back.out(1.8)' }, bloom)
      .to(open, { opacity: 1, duration: 0.45, ease: 'sine.inOut' }, bloom)
      .to(glow, { opacity: 0, duration: 0.6, ease: 'sine.inOut' }, bloom)
      .to(spin, { rotation: turn, duration: 1.6, ease: 'power2.out' }, bloom)
      .to(heart, { scale: 1, duration: 0.8, ease: 'back.out(3)' }, bloom + 0.3)
      .to(spin, { rotation: turn + 30, duration: 2, ease: 'sine.inOut' }, bloom + 1.6);
    // Home: a swirl along a motion path into the bud, flowers close to drops on the way.
    const swirl = (da, kk) => ({ x: CX + Math.cos(a + da) * 430 * k * kk, y: 640 + Math.sin(a + da) * 330 * k * kk });
    tl.to(both, { morphSVG: { shape: dropShape(r * 0.36, 0.7), shapeIndex: 0 }, duration: 0.6, ease: 'power2.inOut' }, home)
      .to(heart, { scale: 0, duration: 0.4, ease: 'power2.in' }, home)
      .to(open, { opacity: 0, duration: 0.5, ease: 'sine.inOut' }, home + 0.1)
      .to(glow, { opacity: 0.9, duration: 0.5, ease: 'sine.inOut' }, home + 0.1)
      .to(g, { motionPath: { path: [{ x, y }, swirl(0.8, 0.95), swirl(1.7, 0.7), { x: CX + Math.cos(a) * 30, y: 1010 }, { x: CX, y: 1200 }], curviness: 1.1 }, duration: 1.15, ease: 'power2.in' }, home)
      .to(g, { scale: 0, duration: 0.14, ease: 'none' }, home + 1.05);
  }

  /* ---------- lotus ---------- */

  const lotusFront = group(world, { x: CX, y: WATER + 8 });
  const rows = [
    [lotusBack, 'petalA', 9, 84, 345, 62, 2.75], [lotusBack, 'petalB', 8, 66, 318, 66, 2.9],
    [lotusFront, 'petalB', 6, 74, 262, 62, 3.05], [lotusFront, 'petalC', 5, 50, 205, 62, 3.2],
  ];
  for (const [parent, fill, n, spread, l, w, time] of rows) {
    // Outer petals first, so that the middle one lies on top.
    const order = [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const i of order) {
      const u = (i / (n - 1)) * 2 - 1;
      const g = group(parent, { rotation: u * 6, scale: 0 });
      const inner = group(g, { rotation: -1.3 });
      sway(inner, { rotation: 1.3 }, 2.5, 0.3 + Math.abs(u) * 0.4);
      const bud = petal(l * 0.72, w * 0.62);
      const p = el(inner, 'path', { d: bud, fill: `url(#${fill})`, stroke: '#fff', 'stroke-opacity': 0.35, 'stroke-width': 2 });
      const vein = el(inner, 'path', { d: `M0,${-l * 0.2}Q${u * 8},${-l * 0.5} ${u * 10},${-l * 0.82}`, stroke: '#fff', 'stroke-opacity': 0.35, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' });
      gsap.set(vein, { drawSVG: '0% 0%' });
      const s = S + time + Math.abs(u) * 0.12;
      const shut = S + 7.45 + (parent === lotusBack ? 0.12 : 0) + (1 - Math.abs(u)) * 0.1;
      tl.to(g, { scale: 1, duration: 0.9, ease: 'power3.out' }, s)
        .to(g, { rotation: u * spread, duration: 1.9, ease: 'elastic.out(0.9,0.75)' }, s + 0.3)
        .to(p, { morphSVG: { shape: petal(l, w * 1.12, u * 22), shapeIndex: 0 }, duration: 1.3, ease: 'power2.inOut' }, s + 0.3)
        .to(vein, { drawSVG: '0% 100%', duration: 0.9, ease: 'power2.inOut' }, s + 1)
        .to(vein, { drawSVG: '0% 0%', duration: 0.5, ease: 'power2.inOut' }, shut - 0.1)
        .to(p, { morphSVG: { shape: bud, shapeIndex: 0 }, duration: 0.8, ease: 'power2.inOut' }, shut)
        .to(g, { rotation: u * 5, duration: 0.85, ease: 'power2.inOut' }, shut)
        .to(g, { scaleX: 0.95, scaleY: 0.78, duration: 0.22, ease: 'sine.inOut' }, S + 8.3)
        .to(g, { scaleX: 0, scaleY: 0, duration: 0.42, ease: 'power2.in' }, S + 8.52);
    }
  }

  /* ---------- koi, butterflies, sparks ---------- */

  const koi = (start, dur, points, scale, flip, parent, before) => {
    const g = group(parent, { x: points[0].x, y: points[0].y, scale: 1 });
    if (before) parent.insertBefore(g, before);
    const k = group(g, { scaleX: scale, scaleY: scale * flip });
    const tail = group(k, { x: -92, rotation: -24 });
    el(tail, 'path', { d: 'M10,0C-20,-10 -60,-58 -104,-50C-78,-22 -76,-8 -58,0C-76,10 -82,30 -100,52C-56,54 -18,12 10,0Z', fill: '#ff7d62', stroke: '#fff0dc', 'stroke-width': 3 });
    el(k, 'path', { d: 'M20,-34C-6,-78 -44,-74 -62,-60C-50,-46 -52,-30 -46,-22Z', fill: '#ff6a55' });
    const bend = (b) => smooth([[122, 6 + b], [92, -24 + b * 0.6], [30, -42], [-40, -28], [-100, -8 + b], [-104, 6 + b], [-40, 26], [30, 40], [92, 28 + b * 0.6]], true);
    const body = el(k, 'path', { d: bend(-8), fill: 'url(#koi)', stroke: '#fff0dc', 'stroke-width': 3 });
    el(k, 'path', { d: 'M52,-37C30,-46 0,-42 -10,-34C-2,-12 34,-4 50,-16C58,-22 60,-32 52,-37ZM-34,-28C-52,-24 -70,-16 -74,-12C-66,2 -44,0 -36,-8C-30,-16 -28,-24 -34,-28Z', fill: '#fff6e6', opacity: 0.92 });
    const fin = group(k, { x: 34, y: 20, rotation: 10 });
    el(fin, 'path', { d: 'M0,0C-10,30 -40,52 -62,48C-54,28 -40,6 0,0Z', fill: '#ff8a6a' });
    el(k, 'circle', { cx: 88, cy: -8, r: 7, fill: '#2a0f4a' });
    el(k, 'circle', { cx: 90, cy: -10, r: 2.4, fill: '#fff' });
    tl.to(g, { motionPath: { path: points, curviness: 1.25, autoRotate: true }, duration: dur, ease: 'none' }, S + start)
      .to(tail, { rotation: 24, duration: dur / 6, repeat: 5, yoyo: true, ease: 'sine.inOut' }, S + start)
      .to(fin, { rotation: -34, duration: dur / 4, repeat: 3, yoyo: true, ease: 'sine.inOut' }, S + start)
      .to(body, { morphSVG: { shape: bend(12), shapeIndex: 0 }, duration: dur / 2, repeat: 1, yoyo: true, ease: 'sine.inOut' }, S + start);
  };
  const DEEP = 330;
  const leap = (x0, x1, top) => gsap.utils.toArray([0, 1, 2, 3, 4, 5, 6]).map((i) => {
    const s = i / 6;
    return { x: x0 + (x1 - x0) * s, y: WATER + DEEP - (WATER + DEEP - top) * 4 * s * (1 - s) };
  });
  /** When and where such a leap cuts the water line. */
  const cuts = (start, dur, x0, x1, top) => [-1, 1].map((side) => {
    const s = 0.5 + (side * Math.sqrt(1 - DEEP / (WATER + DEEP - top))) / 2;
    return [start + dur * s, x0 + (x1 - x0) * s];
  });
  koi(4.35, 2.15, leap(-60, 1140, 950), 1.15, 1, world);
  koi(5.1, 2, leap(1130, 0, 1000), 0.72, -1, world, swayer);

  const burst = (time, x, n, power, colour, size, spread = 34) => {
    for (let i = 0; i < n; i++) {
      const c = el(world, 'circle', { r: f(random(0.4, 1) * size), fill: colour, opacity: 0 });
      gsap.set(c, { x, y: WATER + 14 });
      tl.set(c, { opacity: 0.95 }, S + time)
        .to(c, { physics2D: { velocity: random(0.45, 1) * power, angle: -90 + random(-spread, spread), gravity: 1500 }, duration: 1.7, ease: 'none' }, S + time)
        .set(c, { opacity: 0 }, S + time + 1.7);
    }
  };
  burst(1.02, CX, 46, 1150, '#d6faff', 13);
  // Entry and exit of the two koi: moment and place where their path crosses the water line.
  for (const [time, x] of [...cuts(4.35, 2.15, -60, 1140, 950), ...cuts(5.1, 2, 1130, 0, 1000)]) {
    burst(time, x, 12, 620, '#ffe9d6', 9, 26);
    ring(time, { x, r: 250, dur: 1.5, w: 7, colour: '#fff0dc', op: 0.8 });
    ring(time + 0.16, { x, r: 170, dur: 1.3, w: 5, colour: '#fff0dc', op: 0.7 });
  }
  burst(8.5, CX, 22, 900, '#d6faff', 9, 20);

  const flights = [
    [[-80, 900], [170, 760], [330, 930], [200, 1050], [90, 860], [260, 700], [430, 880], [540, 1130]],
    [[1160, 700], [930, 850], [760, 950], [880, 1060], [1000, 900], [820, 760], [690, 900], [545, 1130]],
    [[-90, 300], [120, 240], [280, 170], [470, 220], [700, 130], [930, 260], [1010, 560], [900, 830], [550, 1130]],
    [[1170, 1100], [960, 1000], [800, 880], [620, 940], [420, 1010], [240, 900], [90, 700], [130, 960], [535, 1130]],
  ];
  flights.forEach((path, i) => {
    const g = group(front, { x: path[0][0], y: path[0][1] });
    const s = group(g, { scale: 1.15 - i * 0.12 });
    for (const side of [1, -1]) {
      const w = group(s, { scaleY: side });
      el(w, 'path', { d: 'M4,2C22,26 44,70 14,78C-6,80 -10,40 -4,4ZM-4,3C-16,20 -52,58 -58,34C-60,16 -28,4 -4,2Z', fill: 'url(#wing)', stroke: '#8a2a7a', 'stroke-width': 3 });
      tl.to(w, { scaleY: side * 0.22, duration: 0.125, repeat: 47, yoyo: true, ease: 'sine.inOut' }, S + 2.9 + i * 0.07);
    }
    el(s, 'ellipse', { rx: 24, ry: 5, fill: '#4a1660' });
    tl.to(g, { motionPath: { path: path.map(([x, y]) => ({ x, y })), curviness: 1.2, autoRotate: true }, duration: 4.7, ease: CustomEase.create('flutter', 'M0,0 C0.2,0.2 0.3,0.38 0.5,0.5 0.72,0.62 0.8,0.8 1,1') }, S + 3.2 + i * 0.12)
      .to(g, { scale: 0, duration: 0.5, ease: 'power2.in' }, S + 7.4 + i * 0.12);
  });

  for (let i = 0; i < 34; i++) {
    const g = group(front, { x: CX + random(-300, 300), y: random(1050, 1290), scale: 0 });
    el(g, 'circle', { r: f(random(16, 34)), fill: 'url(#warm)' });
    const s = S + 3.3 + (i / 34) * 2.6;
    const d = random(1.6, 2.2);
    tl.to(g, { y: `-=${f(random(260, 700))}`, duration: d, ease: 'sine.out' }, s)
      .to(g, { x: `+=${f(random(-70, 70))}`, duration: d / 2, repeat: 1, yoyo: true, ease: 'sine.inOut' }, s)
      .to(g, { scale: 1, duration: d / 2, repeat: 1, yoyo: true, ease: 'sine.inOut' }, s);
  }

  /* ---------- splash crown and jet ---------- */

  const splash = group(world, { x: CX, y: WATER });
  [[1, 0.5], [0.72, 0.9]].forEach(([k, op], i) => {
    const p = el(splash, 'path', { d: crown(40, 2, 0, 0), fill: 'url(#splash)', opacity: 0 });
    tl.set(p, { opacity: op }, S + 0.98)
      .to(p, { morphSVG: { shape: crown(170 * k, 230 / k ** 0.4, 0.6, 0.45), shapeIndex: 0 }, duration: 0.22, ease: 'power2.out' }, S + 0.98)
      .to(p, { morphSVG: { shape: crown(270 * k, 330 / k ** 0.4, 1.2, 0.9), shapeIndex: 0 }, duration: 0.24, ease: 'sine.out' }, S + 1.2)
      .to(p, { morphSVG: { shape: crown(380 * k, -25, 1.6, 0), shapeIndex: 0 }, duration: 0.5, ease: 'power2.in' }, S + 1.44 - i * 0.04)
      .set(p, { opacity: 0 }, S + 1.96);

  });
  const column = el(splash, 'path', { d: jet(30, 1, 10), fill: 'url(#splash)', opacity: 0 });
  tl.set(column, { opacity: 0.95 }, S + 1.5)
    .to(column, { morphSVG: { shape: jet(34, 330, 26), shapeIndex: 0 }, duration: 0.5, ease: 'power2.out' }, S + 1.5)
    .to(column, { morphSVG: { shape: jet(60, -25, 12), shapeIndex: 0 }, duration: 0.55, ease: 'power2.in' }, S + 2)
    .set(column, { opacity: 0 }, S + 2.56);

  /* ---------- the drop ---------- */

  const budGlow = group(world, { x: CX, y: 1190, scale: 0.3, opacity: 0 });
  el(budGlow, 'circle', { r: 420, fill: 'url(#warm)' });
  tl.to(budGlow, { scale: 1, opacity: 0.9, duration: 0.95, ease: 'power2.inOut' }, S + 7.6)
    .to(budGlow, { y: 900, scale: 0.5, opacity: 0, duration: 0.6, ease: 'power1.out' }, S + 8.55);

  const R = 82;
  const TOP = 300;
  const drop = group(world, { x: CX, y: TOP, opacity: 1 });
  const dropHalo = group(drop);
  el(dropHalo, 'circle', { r: 420, fill: 'url(#cool)' });
  sway(dropHalo, { scale: 1.12 }, 2.5, 0);
  const trail = group(drop, { scaleY: 0 });
  el(trail, 'path', { d: `M${-R * 0.5},0L0,-430L${R * 0.5},0Z`, fill: 'url(#trail)' });
  const dropBody = group(drop, { scale: 1 });
  const skin = el(dropBody, 'path', { d: dropShape(R, 0.02), fill: 'url(#drop)' });
  // A seed of the coming world glows inside.
  const seed = group(dropBody, { y: 12 });
  el(seed, 'circle', { r: 40, fill: 'url(#warm)' });
  el(seed, 'path', { d: flower(17), fill: '#fff3cf' });
  tl.to(seed, { rotation: 360 * 3, duration: 30, ease: 'none' }, 0);
  sway(seed, { scale: 1.25 }, 2.5, 0.4);
  el(dropBody, 'path', { d: 'M-54,-8C-58,24 -40,54 -14,64', stroke: '#fff', 'stroke-width': 8, 'stroke-linecap': 'round', fill: 'none', opacity: 0.85 });
  el(dropBody, 'circle', { cx: 24, cy: -20, r: 7, fill: '#fff', opacity: 0.8 });

  const fall = (s) => {
    // power1.in is exactly a free fall; it runs on below the water line.
    tl.fromTo(drop, { y: TOP }, { y: 1530, duration: 1.65, ease: 'power1.in', immediateRender: false }, s)
      .to(skin, { morphSVG: { shape: dropShape(R, 1.15), shapeIndex: 0 }, duration: 1.2, ease: 'sine.inOut' }, s)
      .fromTo(trail, { scaleY: 0 }, { scaleY: 1, duration: 1.4, ease: 'power1.in', immediateRender: false }, s);
  };
  fall(S - 0.45);
  tl.set(drop, { opacity: 0 }, S + 1.2)
    .to(skin, { morphSVG: { shape: dropShape(R, -0.9), shapeIndex: 0 }, duration: 0.1 }, S + 3)
    .set(trail, { scaleY: 0 }, S + 3)
    .set(drop, { y: 1235 }, S + 3)
    .set(dropBody, { scale: 0 }, S + 3)
    .to(drop, { opacity: 1, duration: 0.25, ease: 'sine.inOut' }, S + 8.32)
    .to(dropBody, { scale: 1, duration: 0.4, ease: 'back.out(1.6)' }, S + 8.36)
    .to(trail, { scaleY: -0.9, duration: 0.25, ease: 'sine.out' }, S + 8.5)
    .to(trail, { scaleY: 0, duration: 0.75, ease: 'sine.inOut' }, S + 8.8)
    .to(drop, { y: TOP, duration: 1.05, ease: 'power1.out' }, S + 8.5)
    .to(skin, { morphSVG: { shape: dropShape(R, 0.02), shapeIndex: 0 }, duration: 0.85, ease: 'sine.inOut' }, S + 8.68);
  fall(S + 9.55);

  /* ---------- light and camera ---------- */

  tl.to([dusk, seaDusk], { opacity: 1, duration: 1.9, ease: 'sine.inOut' }, S + 2.2)
    .to(moon, { y: 610, scale: 1, duration: 2.6, ease: 'power3.out' }, S + 2.3)
    .to(moon, { y: 570, duration: 2.6, ease: 'sine.inOut' }, S + 4.9)
    .to([moonPath, warmGlints], { opacity: 0.9, duration: 1.8, ease: 'sine.inOut' }, S + 2.9)
    .to([moonPath, warmGlints], { opacity: 0, duration: 1.3, ease: 'sine.inOut' }, S + 7.2)
    .to(moon, { y: 1620, scale: 0.7, duration: 1.7, ease: 'power2.in' }, S + 7.05)
    .to([dusk, seaDusk], { opacity: 0, duration: 1.6, ease: 'sine.inOut' }, S + 7.4);
  hills.forEach(([g, side], i) => {
    tl.to(g, { scaleY: side, duration: 1.8, ease: 'back.out(1.3)' }, S + 2.5 + i * 0.06)
      .to(g, { scaleY: 0.42 * side, duration: 1.4, ease: 'power2.inOut' }, S + 7.3);
  });
  gsap.set(stage, { scale: 1.14, force3D: false });
  tl.to(stage, { scale: 1, duration: 3.4, ease: 'sine.inOut' }, S + 1)
    .to(stage, { scale: 1.05, duration: 2.6, ease: 'sine.inOut' }, S + 4.4)
    .to(stage, { scale: 1.14, duration: 2.6, ease: 'sine.inOut' }, S + 7.1);

  // Visit every tween once in order, so that all start values are fixed before the first picture.
  tl.progress(1).progress(0);
  return { draw: (t) => { tl.time(S + t); } };
}
