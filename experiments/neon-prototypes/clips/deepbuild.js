// GSAP + CSS 3D, "Folding slides" in the colours of Deep Build Lab (content/bible/look.md, Deep Dive). No glow, no motion blur.
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { PALETTE as P } from '../../../channels/deepbuildlab/src/render/theme.ts';
import { DISPLAY as D, END, H, MONO as M, W, clamp, outExpo, seeded, smooth, HEADLINES, pages } from './shared.js';

const DISPLAY = D.replaceAll('"', "'"), MONO = M.replaceAll('"', "'"); // they sit inside style=""
// the same sides as in the channel's own terminals scene
const OPUS = P.shallow, DEEP = P.sun, FOAM = P.foam, INK = P.abyss;
gsap.registerPlugin(CustomEase);
gsap.defaults({ lazy: false, overwrite: false });
const glide = CustomEase.create('glide', 'M0,0 C0.55,0 0.1,1 1,1'); // slow, fast, very long landing
const soft = 'sine.inOut';

const el = (parent, css, html = '') => { const d = document.createElement('div'); d.style.cssText = `position:absolute;${css}`; d.innerHTML = html; parent.append(d); return d; };
const shade = (color, k) => `color-mix(in srgb, ${color} ${100 - k}%, ${color === P.sun || color === P.orange ? P.rust : INK})`; // warm colours get a warm shadow
/** A solid box out of six CSS faces, lit from the top left; its middle lies on the origin of the parent. */
function box(parent, w, h, d, color, { front = '', radius = 0, side = color, lines = '' } = {}) {
  const g = el(parent, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  const face = (fw, fh, move, paint, html = '', r = 0) => el(g, `width:${fw}px;height:${fh}px;left:${-fw / 2}px;top:${-fh / 2}px;transform:${move};border-radius:${r}px;overflow:hidden;background:${paint}`, html);
  const i = radius * 0.3;
  face(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, shade(side, 45), '', radius);
  // round slabs: a stack of thin layers instead of four flat sides
  if (radius) for (let z = -d / 2 + 4; z < d / 2; z += 4) face(w, h, `translateZ(${z}px)`, shade(side, 34), '', radius);
  else {
    face(d, h, `rotateY(90deg) translateZ(${w / 2}px)`, lines + shade(side, 36)); face(d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, lines + shade(side, 22));
    face(w, d, `rotateX(90deg) translateZ(${h / 2}px)`, `color-mix(in srgb, ${side} 72%, ${FOAM})`); face(w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, shade(side, 40));
  }
  face(w, h, `translateZ(${d / 2}px)`, lines + color, front, radius);
  return g;
}

/** Headline and source as in the channel: capitals, one line on yellow. */
function headlines(c, t) {
  for (const h of HEADLINES) {
    if (t < h.from - 0.05 || t > h.to + 0.5) continue;
    if (h.source) {
      c.globalAlpha = smooth(h.from + 0.15, h.from + 0.6, t) * (1 - smooth(h.to, h.to + 0.35, t));
      c.fillStyle = P.coral; c.beginPath(); c.arc(85, 165, 9, 0, 7); c.fill();
      c.font = `700 29px ${M}`; c.fillStyle = FOAM; c.textBaseline = 'middle'; c.fillText(h.source, 108, 167); c.globalAlpha = 1;
    }
    const lines = h.lines.map((l) => l.toUpperCase());
    c.font = `800 100px ${D}`; c.letterSpacing = '-2.5px';
    const size = Math.min(132, 86000 / Math.max(...lines.map((l) => c.measureText(l).width))), high = size * 1.16;
    lines.forEach((line, i) => {
      const start = i && h.second ? h.second : h.from + i * 0.1, come = outExpo(start, start + 0.7, t), go = smooth(h.to + i * 0.05, h.to + 0.4 + i * 0.05, t), y = 226 + i * high;
      if (come <= 0 || go >= 1) return;
      c.save(); c.beginPath(); c.rect(0, y, W, high); c.clip(); c.translate(0, (1 - come - go) * high * 1.05);
      c.font = `800 ${size}px ${D}`; c.letterSpacing = `${-0.025 * size}px`; c.textBaseline = 'alphabetic';
      if (i) { c.fillStyle = P.sun; c.beginPath(); c.roundRect(70, y, c.measureText(line).width + 36, size * 1.12, 16); c.fill(); }
      c.fillStyle = i ? INK : FOAM; c.fillText(line, i ? 88 : 76, y + size * 0.91); c.restore();
    });
  }
}
function captions(c, t) {
  const ms = t * 1000, page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page || t < 0.02 || page.startMs > 18200) return;
  const enter = outExpo(page.startMs / 1000, page.startMs / 1000 + 0.2, t), words = page.tokens.map((w) => ({ ...w, text: w.text.trim().toUpperCase() }));
  c.save(); c.font = `800 62px ${D}`; c.textBaseline = 'middle';
  const wide = words.map((w) => c.measureText(w.text).width), all = wide.reduce((a, b) => a + b, 0) + 15 * (words.length - 1), s = Math.min(1, 860 / all) * (0.96 + 0.04 * enter);
  c.translate(530, 1650 + (1 - enter) * 14); c.scale(s, s); c.globalAlpha = enter;
  c.fillStyle = INK; c.beginPath(); c.roundRect(-all / 2 - 28, -49, all + 56, 98, 26); c.fill();
  let x = -all / 2;
  words.forEach((w, i) => { const on = ms >= w.startMs && (i === words.length - 1 || ms < words[i + 1].startMs); c.fillStyle = on ? P.sun : FOAM; c.fillText(w.text, x, on ? 1 : 3); x += wide[i] + 15; });
  c.restore();
}

export async function setup() {
  const rand = seeded(3), root = el(document.body, `left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;background:linear-gradient(180deg, ${P.lagoon}, ${P.reef} 48%, ${P.deep})`);
  const tl = gsap.timeline({ paused: true });
  const A = 10; // everything sits ten seconds later, so loops that started earlier already run at 0

  /* the channel's water: light rays, bubbles, a seabed in three layers; it gets deeper with the film */
  const deeper = el(root, `left:0;top:0;width:${W}px;height:${H}px;background:linear-gradient(180deg, ${P.reef}, ${P.deep} 55%, ${P.abyss});opacity:0`);
  tl.to(deeper, { opacity: 0.85, duration: 17, ease: soft }, A);
  for (let i = 0; i < 4; i++) {
    const ray = el(root, `left:${60 + i * 290}px;top:-60px;width:200px;height:1700px;transform-origin:50% 0;clip-path:polygon(0 0,55% 0,100% 100%,20% 100%);background:linear-gradient(180deg, ${FOAM}, transparent);opacity:${i % 2 ? 0.1 : 0.17}`);
    tl.fromTo(ray, { rotation: -9, scaleX: 1.5 }, { rotation: -3.5, scaleX: 1.8, duration: 4.2 + i * 0.6, ease: soft, yoyo: true, repeat: 7 }, 0);
  }
  [[1600, 0.5, 60], [1700, 0.7, 130], [1800, 0.92, 240]].forEach(([y, dark, way]) => {
    let d = `M0 420 L0 ${60 + rand() * 60}`, last = 80;
    for (let i = 1; i <= 11; i++) { const n = rand() * 95; d += ` C${i * 180 - 90} ${last}, ${i * 180 - 90} ${n}, ${i * 180} ${n}`; last = n; }
    const bed = el(root, `left:-20px;top:${y - 95}px;width:1980px;height:420px`, `<svg width="1980" height="420"><path d="${d} L1980 420 Z" fill="${shade(P.deep, dark * 100)}"/></svg>`);
    bed.querySelector('path').style.fill = shade(P.deep, dark * 100);
    tl.to(bed, { x: -way * 3, duration: 29, ease: 'none' }, 0);
  });
  const bubbles = Array.from({ length: 20 }, () => ({ r: 5 + rand() * 17, x: rand() * W, y: rand(), v: 90 + rand() * 160, p: rand() * 7 }));
  bubbles.forEach((b) => { b.dom = el(root, `width:${b.r * 2}px;height:${b.r * 2}px;box-sizing:border-box;border-radius:50%;left:0;top:0;background:${FOAM}1a;border:3px solid ${FOAM}6b`); });
  const float = (t) => bubbles.forEach((b) => { const y = H + 60 - ((b.y * (H + 120) + t * b.v) % (H + 120)); b.dom.style.transform = `translate(${b.x + 14 * Math.sin(t * 1.9 + b.p)}px, ${y}px)`; });

  const eye = el(root, `left:0;top:0;width:${W}px;height:${H}px;perspective:2100px;perspective-origin:540px 960px`);
  const world = el(eye, 'left:530px;top:1020px;width:0;height:0;transform-style:preserve-3d');
  const at = (t) => A + t;

  /* the two terminals */
  const card = (name, color, text, second) => `<div style="position:absolute;inset:0 0 auto 0;height:108px;background:${color}"></div><div style="position:absolute;left:46px;top:12px;font:800 72px ${DISPLAY};color:${INK}">${name}</div>
    <div class="one" style="position:absolute;left:46px;top:166px;font:700 47px/1.4 ${MONO};color:${INK}">${text}</div><div class="two" style="position:absolute;left:46px;top:166px;font:700 47px/1.4 ${MONO};color:${INK};opacity:0">${second}</div>`;
  const opus = box(world, 850, 360, 46, FOAM, { radius: 38, side: OPUS, front: card('Opus 5.6', OPUS, '&gt; Three build jobs for you.', '&gt; Reviewing...') });
  const deep = box(world, 850, 360, 46, FOAM, { radius: 38, side: DEEP, front: card('DeepSeek', DEEP, '&gt; Waiting for the boss', '&gt; All three jobs are built.<br>&nbsp; Unsure: fractional cents') });
  gsap.set(opus, { x: 0, y: -215, z: 40 }); gsap.set(deep, { x: 0, y: 235, z: -10 });

  /* camera: the world itself turns; every move overlaps the next one */
  gsap.set(world, { rotationX: 13, rotationY: -27, rotationZ: 0, z: -110, y: 0 });
  tl.to(world, { rotationX: 0, rotationY: 0, z: 0, duration: 2.7, ease: 'power2.inOut' }, at(0))
    .to(world, { rotationX: 57, rotationZ: -36, z: -330, duration: 1.75, ease: glide }, at(3.05))
    .to(world, { rotationZ: 24, rotationX: 62, z: -400, y: 110, duration: 4.4, ease: 'sine.inOut' }, at(4.8))
    .to(world, { rotationX: 0, rotationZ: 0, z: 0, y: 0, duration: 1.7, ease: glide }, at(9.15))
    .to(world, { rotationY: 17, rotationX: 5, duration: 2.0, ease: soft }, at(11.2))
    .to(world, { rotationY: -15, duration: 1.6, ease: soft }, at(13.2))
    .to(world, { rotationX: -17, rotationY: -33, z: -230, duration: 1.7, ease: glide }, at(14.55))
    .to(world, { rotationY: 24, duration: 1.7, ease: soft }, at(15.7))
    .to(world, { rotationX: 0, rotationY: 0, z: 0, duration: 1.3, ease: 'power3.inOut' }, at(16.9))
    .to(world, { z: 26, duration: 0.7, ease: soft }, at(18.0));

  /* order: the layers lift apart, the job falls through */
  tl.to(opus, { x: 40, y: 40, z: 330, scale: 0.8, duration: 1.7, ease: glide }, at(3.1)).to(deep, { x: 0, y: 0, z: -170, scale: 0.9, duration: 1.7, ease: glide }, at(3.1));
  const orb = (color, from, to, t) => {
    for (let i = 0; i < 16; i++) {
      const s = 74 * (1 - i / 18), b = box(world, s, s, s, color, {});
      gsap.set(b, { x: 0, y: 0, z: from, scale: 0 });
      tl.to(b, { scale: 1, duration: 0.3, ease: 'power2.out' }, at(t + i * 0.022)).to(b, { z: to, rotationZ: 200, rotationX: 90, duration: 1.05, ease: 'power2.inOut' }, at(t + 0.1 + i * 0.022)).to(b, { scale: 0, duration: 0.22, ease: 'power2.in' }, at(t + 1.05 + i * 0.022));
    }
    for (let i = 0; i < 3; i++) {
      const ring = el(world, `width:300px;height:300px;left:-150px;top:-150px;border-radius:50%;border:7px solid ${color};box-sizing:border-box`);
      gsap.set(ring, { z: to, scale: 0, opacity: 0 }); tl.set(ring, { opacity: 0.9 }, at(t + 1.1 + i * 0.13)).to(ring, { scale: 4, opacity: 0, duration: 1.5, ease: 'power3.out' }, at(t + 1.1 + i * 0.13));
    }
  };
  orb(OPUS, 300, -140, 3.95);
  /* DeepSeek builds: blocks rise out of its layer */
  const SIZE = 104, towers = [];
  for (let k = 0; k < 3; k++) for (let f = 0; f < 5; f++) for (let q = 0; q < 2; q++) {
    const b = box(world, SIZE - 8, SIZE - 8, 74, f % 2 ? P.orange : DEEP), x = (k - 1) * 255 + (q - 0.5) * SIZE;
    towers.push(b); gsap.set(b, { x, y: -92, z: -200, scale: 0 });
    const t = 5.85 + f * 0.27 + k * 0.1 + q * 0.06;
    tl.to(b, { scale: 1, duration: 0.45, ease: 'power2.out' }, at(t)).to(b, { z: -105 + f * 80, duration: 0.95, ease: glide }, at(t));
  }
  tl.to(opus, { z: 410, x: 0, y: 0, duration: 2, ease: glide }, at(5.5));
  const swap = (g, t) => tl.to(g.querySelector('.one'), { opacity: 0, x: -30, duration: 0.3 }, at(t)).fromTo(g.querySelector('.two'), { x: 40 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' }, at(t + 0.2));
  swap(opus, 8.6); swap(deep, 7.2);
  orb(DEEP, -140, 370, 7.6);

  /* checks: the layers slide away, two boards sweep in and turn their tiles */
  tl.to(opus, { x: -1500, rotationY: -70, z: 200, duration: 1.15, ease: 'power3.in' }, at(8.95)).to(deep, { x: 1500, rotationY: 70, z: 0, duration: 1.15, ease: 'power3.in' }, at(9.05));
  towers.forEach((b, i) => tl.to(b, { z: 900, x: `+=${(rand() - 0.5) * 900}`, y: `+=${(rand() - 0.5) * 900}`, rotationX: 200, rotationY: 160, scale: 0, duration: 1.05, ease: 'power2.in' }, at(9.05 + (i % 7) * 0.035)));
  const board = (name, color, y, side, from, dur) => {
    const hinge = el(world, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'), slab = box(hinge, 900, 410, 34, FOAM, { radius: 38, side: color, front: `<div style="position:absolute;inset:0 0 auto 0;height:112px;background:${color}"></div>` });
    gsap.set(hinge, { y, x: side * 1500, rotationY: side * -80, z: -300, visibility: 'hidden' }); tl.set(hinge, { visibility: 'visible' }, at(9.3));
    tl.to(hinge, { x: 0, rotationY: 0, z: 0, duration: 1.45, ease: glide }, at(9.32 + (side > 0 ? 0.16 : 0)));
    el(slab, `left:-410px;top:-188px;transform:translateZ(22px);font:800 62px ${DISPLAY};color:${INK};white-space:nowrap`, name);
    const count = el(slab, `left:110px;width:300px;text-align:right;top:-198px;transform:translateZ(22px);font:800 78px ${DISPLAY};color:${INK};white-space:nowrap`, '0/51');
    const n = { v: 0 }; tl.to(n, { v: 51, duration: dur + 0.2, ease: 'none', onUpdate: () => { count.textContent = `${Math.round(n.v)}/51`; } }, at(from));
    n.show = () => { count.textContent = `${Math.round(n.v)}/51`; };
    for (let i = 0; i < 51; i++) {
      const c = i % 17, r = Math.floor(i / 17), tile = el(slab, `width:40px;height:62px;left:${-412 + c * 49}px;top:${-68 + r * 80}px;transform-style:preserve-3d`);
      const side2 = 'left:0;top:0;width:100%;height:100%;box-sizing:border-box;border-radius:10px;backface-visibility:hidden;';
      el(tile, `${side2}background:color-mix(in srgb, ${P.reef} 26%, ${FOAM})`);
      el(tile, `${side2}background:${P.kelp};transform:rotateY(180deg)`, `<svg viewBox="0 0 40 62" style="display:block"><path d="M10 32 L18 41 L31 22" fill="none" stroke="${FOAM}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
      gsap.set(tile, { z: 24 });
      const t = from + ((c + r * 1.6) / 20) * dur;
      tl.to(tile, { rotationY: 180, duration: 0.62, ease: 'power2.inOut' }, at(t)).to(tile, { z: 130, duration: 0.31, ease: 'sine.out' }, at(t)).to(tile, { z: 24, duration: 0.42, ease: 'sine.inOut' }, at(t + 0.31));
    }
    return { hinge, n };
  };
  const one = board('Opus alone', OPUS, -205, -1, 11.4, 1.45), two = board('DeepSeek', DEEP, 255, 1, 13.15, 0.95);

  /* price: both boards fold down like pages and the bars grow out of them, 8.4 px per cent */
  const FLOOR = 490, PX = 8.4;
  tl.to(one.hinge, { rotationX: 90, y: FLOOR + 12, x: -225, z: 0, scaleX: 0.44, scaleY: 0.8, duration: 1.15, ease: glide }, at(14.15)).to(two.hinge, { rotationX: 90, y: FLOOR + 12, x: 235, z: 0, scaleX: 0.44, scaleY: 0.8, duration: 1.15, ease: glide }, at(14.2));
  const grid = el(world, `width:2600px;height:2600px;left:-1300px;top:-1300px;background:repeating-linear-gradient(0deg, ${FOAM}38 0 3px, transparent 3px 130px),repeating-linear-gradient(90deg, ${FOAM}38 0 3px, transparent 3px 130px);-webkit-mask:radial-gradient(closest-side,#000 10%,transparent 85%);mask:radial-gradient(closest-side,#000 10%,transparent 85%);opacity:0`);
  gsap.set(grid, { rotationX: 90, y: FLOOR + 40 }); tl.to(grid, { opacity: 1, duration: 0.9 }, at(14.8));
  const bar = (name, color, cents, x, from, dur) => {
    const foot = el(world, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'), h = cents * PX; gsap.set(foot, { x, y: FLOOR - 16 }); // just above the ticks, or the bar pops through the board
    const grow = el(foot, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'), body = box(grow, 270, h, 270, color, { lines: `repeating-linear-gradient(0deg, ${INK}30 0 2px, transparent 2px ${PX}px), ` }); gsap.set(body, { y: -h / 2 });
    gsap.set(grow, { scaleY: 0.004, scaleX: 0, scaleZ: 0 });
    const tag = el(foot, 'width:420px;left:-210px;top:-245px;text-align:center;opacity:0', `<div class="v" style="font:800 124px/1 ${DISPLAY};color:${FOAM}">$0.00</div><div style="font:700 40px/1.3 ${MONO};color:${color}">${name}</div>`), v = tag.querySelector('.v'), n = { v: 0 };
    n.show = () => { v.textContent = `$0.${String(Math.round(n.v)).padStart(2, '0')}`; };
    tl.to(grow, { scaleX: 1, scaleZ: 1, duration: 0.6, ease: 'power2.inOut' }, at(from - 0.1)).to(grow, { scaleY: 1, duration: dur, ease: 'power3.inOut' }, at(from)).to(tag, { y: -h, duration: dur, ease: 'power3.inOut' }, at(from)).to(n, { v: cents, duration: dur, ease: 'power3.inOut' }, at(from)).to(tag, { opacity: 1, duration: 0.35 }, at(from));
    return n;
  };
  const counters = [one.n, two.n, bar('Opus alone', OPUS, 81, -225, 15.32, 1.2), bar('DeepSeek', DEEP, 11, 235, 16.75, 0.95)];
  tl.set({}, {}, at(END + 1));

  const order = deep.querySelector('.one');
  const words = document.createElement('canvas'); words.width = W; words.height = H; root.append(words); const c = words.getContext('2d');
  return { draw(t) { tl.seek(at(t), false); float(t); order.textContent = t < 5.15 ? '> Waiting for the boss' : '> Reading BRIEF.md'.slice(0, 2 + Math.floor(clamp((t - 5.15) / 0.5) * 16)); counters.forEach((n) => n.show()); c.clearRect(0, 0, W, H); headlines(c, t); captions(c, t); } };
}
