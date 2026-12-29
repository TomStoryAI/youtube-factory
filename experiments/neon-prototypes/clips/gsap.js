// GSAP + CSS 3D, "Folding slides": flat cards that tilt, lift apart into layers, fold down and grow bars.
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { DEEP, DISPLAY as D, END, FOAM, H, INK, MONO as M, OPUS, W, drawCaptions, drawHeadlines, seeded } from './shared.js';

const DISPLAY = D.replaceAll('"', "'"), MONO = M.replaceAll('"', "'"); // they sit inside style=""

gsap.registerPlugin(CustomEase);
gsap.defaults({ lazy: false, overwrite: false });
const glide = CustomEase.create('glide', 'M0,0 C0.55,0 0.1,1 1,1'); // slow, fast, very long landing
const soft = 'sine.inOut';

const el = (parent, css, html = '') => { const d = document.createElement('div'); d.style.cssText = `position:absolute;${css}`; d.innerHTML = html; parent.append(d); return d; };
/** A box out of six CSS faces; its middle lies on the origin of the parent. */
function box(parent, w, h, d, color, { front = '', radius = 0, fill = 0.2, glow = 1 } = {}) {
  const g = el(parent, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  const tone = (k) => `color-mix(in srgb, ${color} ${k * 100}%, ${INK})`;
  const face = (fw, fh, move, k, html = '', r = 0) => el(g, `width:${fw}px;height:${fh}px;left:${-fw / 2}px;top:${-fh / 2}px;transform:${move};box-sizing:border-box;border:3px solid ${color};border-radius:${r}px;background:${tone(k)};`, html);
  face(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, fill * 0.6, '', radius);
  const i = radius * 0.6;
  face(d, h - i * 2, `rotateY(90deg) translateZ(${w / 2}px)`, fill * 1.5); face(d, h - i * 2, `rotateY(-90deg) translateZ(${w / 2}px)`, fill * 0.8);
  face(w - i * 2, d, `rotateX(90deg) translateZ(${h / 2}px)`, fill * 2.2); face(w - i * 2, d, `rotateX(-90deg) translateZ(${h / 2}px)`, fill * 0.6);
  const f = face(w, h, `translateZ(${d / 2}px)`, fill, front, radius);
  f.style.boxShadow = `0 0 ${46 * glow}px color-mix(in srgb, ${color} 55%, transparent), inset 0 0 ${60 * glow}px color-mix(in srgb, ${color} 30%, transparent)`;
  f.style.background = `linear-gradient(150deg, ${tone(fill * 1.7)}, ${tone(fill * 0.7)})`;
  return g;
}

export async function setup() {
  const rand = seeded(3), root = el(document.body, `left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;background:${INK}`);
  const tl = gsap.timeline({ paused: true });
  const A = 10; // everything sits ten seconds later, so loops that started earlier already run at 0

  /* night with drifting colour */
  const blob = (color, size, x, y) => el(root, `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px;background:radial-gradient(closest-side, ${color}, transparent)`);
  const blobs = [blob('rgba(150,40,190,.42)', 1700, 150, 260), blob('rgba(20,130,190,.42)', 1800, 1000, 1150), blob('rgba(255,60,140,.24)', 1400, 300, 1650)];
  blobs.forEach((b, i) => tl.to(b, { x: i % 2 ? -260 : 300, y: i % 2 ? 180 : -140, scale: 1.2, duration: 5 + i, ease: soft, yoyo: true, repeat: 7 }, 0));
  for (let i = 0; i < 70; i++) { const s = 2 + rand() * 5, d = el(root, `width:${s}px;height:${s}px;border-radius:9px;left:${rand() * W}px;top:${rand() * H}px;background:${[FOAM, OPUS, DEEP][i % 3]};opacity:.4`); tl.to(d, { y: -120 - rand() * 160, x: (rand() - 0.5) * 120, duration: 29, ease: 'none' }, 0); }

  const eye = el(root, `left:0;top:0;width:${W}px;height:${H}px;perspective:2100px;perspective-origin:540px 960px`);
  const world = el(eye, 'left:530px;top:1020px;width:0;height:0;transform-style:preserve-3d');
  const at = (t) => A + t;

  /* the two terminals */
  const card = (name, color, text, second) => `<div style="position:absolute;left:46px;top:34px;font:800 74px ${DISPLAY};color:${color};display:flex;align-items:center;gap:22px"><i style="width:30px;height:30px;border-radius:50%;background:${color}"></i>${name}</div>
    <div style="position:absolute;left:46px;right:46px;top:140px;height:3px;background:${color};opacity:.45"></div><div class="one" style="position:absolute;left:46px;top:178px;font:700 47px/1.35 ${MONO};color:${FOAM}">${text}</div><div class="two" style="position:absolute;left:46px;top:178px;font:700 47px/1.35 ${MONO};color:${FOAM};opacity:0">${second}</div>`;
  const opus = box(world, 850, 360, 46, OPUS, { radius: 46, fill: 0.3, glow: 1.5, front: card('Opus 5.6', OPUS, '&gt; Three build jobs for you.', '&gt; Reviewing...') });
  const deep = box(world, 850, 360, 46, DEEP, { radius: 46, fill: 0.3, glow: 1.5, front: card('DeepSeek', DEEP, '&gt; Waiting for the boss', '&gt; All three jobs are built.<br>&nbsp; Unsure: fractional cents') });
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
      const s = 74 * (1 - i / 18), b = box(world, s, s, s, color, { fill: 0.95 - i * 0.03, glow: 1.3 });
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
    const b = box(world, SIZE - 8, SIZE - 8, 74, f % 2 ? '#7af7ff' : DEEP, { fill: 0.3, glow: 0.35 }), x = (k - 1) * 255 + (q - 0.5) * SIZE;
    towers.push(b); gsap.set(b, { x, y: 75, z: -200, scale: 0 });
    const t = 5.85 + f * 0.27 + k * 0.1 + q * 0.06;
    tl.to(b, { scale: 1, duration: 0.45, ease: 'power2.out' }, at(t)).to(b, { z: -105 + f * 80, duration: 0.95, ease: glide }, at(t));
  }
  tl.to(opus, { z: 560, x: 0, y: 0, duration: 2, ease: glide }, at(5.5));
  const swap = (g, t) => tl.to(g.querySelector('.one'), { opacity: 0, x: -30, duration: 0.3 }, at(t)).fromTo(g.querySelector('.two'), { x: 40 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' }, at(t + 0.2));
  swap(opus, 5.4); swap(deep, 7.2);
  orb(DEEP, -140, 520, 7.6);

  /* checks: the layers slide away, two boards sweep in and turn their tiles */
  tl.to(opus, { x: -1500, rotationY: -70, z: 200, duration: 1.15, ease: 'power3.in' }, at(8.95)).to(deep, { x: 1500, rotationY: 70, z: 0, duration: 1.15, ease: 'power3.in' }, at(9.05));
  towers.forEach((b, i) => tl.to(b, { z: 900, x: `+=${(rand() - 0.5) * 900}`, y: `+=${(rand() - 0.5) * 900}`, rotationX: 200, rotationY: 160, scale: 0, duration: 1.05, ease: 'power2.in' }, at(9.05 + (i % 7) * 0.035)));
  const board = (name, color, y, side, from, dur) => {
    const hinge = el(world, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'), slab = box(hinge, 900, 410, 34, color, { radius: 40, fill: 0.2, glow: 1.3 });
    gsap.set(hinge, { y, x: side * 1500, rotationY: side * -80, z: -300, visibility: 'hidden' }); tl.set(hinge, { visibility: 'visible' }, at(9.3));
    tl.to(hinge, { x: 0, rotationY: 0, z: 0, duration: 1.45, ease: glide }, at(9.32 + (side > 0 ? 0.16 : 0)));
    el(slab, `left:-410px;top:-182px;transform:translateZ(22px);font:800 62px ${DISPLAY};color:${color};white-space:nowrap`, name);
    const count = el(slab, `left:110px;width:300px;text-align:right;top:-190px;transform:translateZ(22px);font:800 78px ${DISPLAY};color:${FOAM};white-space:nowrap`, '0/51');
    const n = { v: 0 }; tl.to(n, { v: 51, duration: dur + 0.2, ease: 'none', onUpdate: () => { count.textContent = `${Math.round(n.v)}/51`; } }, at(from));
    n.show = () => { count.textContent = `${Math.round(n.v)}/51`; };
    for (let i = 0; i < 51; i++) {
      const c = i % 17, r = Math.floor(i / 17), tile = el(slab, `width:40px;height:62px;left:${-412 + c * 49}px;top:${-68 + r * 80}px;transform-style:preserve-3d`);
      const side2 = 'left:0;top:0;width:100%;height:100%;box-sizing:border-box;border-radius:10px;backface-visibility:hidden;';
      el(tile, `${side2}border:3px solid ${color};opacity:.42`);
      el(tile, `${side2}background:${color};box-shadow:0 0 22px ${color};transform:rotateY(180deg)`, `<svg viewBox="0 0 40 62" style="display:block"><path d="M10 32 L18 41 L31 22" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
      gsap.set(tile, { z: 24 });
      const t = from + ((c + r * 1.6) / 20) * dur;
      tl.to(tile, { rotationY: 180, duration: 0.62, ease: 'power2.inOut' }, at(t)).to(tile, { z: 130, duration: 0.31, ease: 'sine.out' }, at(t)).to(tile, { z: 24, duration: 0.42, ease: 'sine.inOut' }, at(t + 0.31));
    }
    return { hinge, n };
  };
  const one = board('Opus alone', OPUS, -205, -1, 11.4, 1.45), two = board('DeepSeek', DEEP, 255, 1, 13.15, 0.95);

  /* price: both boards fold down like pages and the bars grow out of them, 8.4 px per cent */
  const FLOOR = 490, PX = 8.4;
  tl.to(one.hinge, { rotationX: 90, y: FLOOR + 12, x: -225, z: 0, scaleX: 0.44, scaleY: 0.8, duration: 1.35, ease: glide }, at(14.35)).to(two.hinge, { rotationX: 90, y: FLOOR + 12, x: 235, z: 0, scaleX: 0.44, scaleY: 0.8, duration: 1.35, ease: glide }, at(14.4));
  const grid = el(world, `width:2600px;height:2600px;left:-1300px;top:-1300px;background:repeating-linear-gradient(0deg, rgba(110,140,255,.38) 0 3px, transparent 3px 130px),repeating-linear-gradient(90deg, rgba(110,140,255,.38) 0 3px, transparent 3px 130px);-webkit-mask:radial-gradient(closest-side,#000 10%,transparent 85%);mask:radial-gradient(closest-side,#000 10%,transparent 85%);opacity:0`);
  gsap.set(grid, { rotationX: 90, y: FLOOR + 40 }); tl.to(grid, { opacity: 1, duration: 0.9 }, at(14.8));
  const bar = (name, color, cents, x, from, dur) => {
    const foot = el(world, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'), h = cents * PX; gsap.set(foot, { x, y: FLOOR });
    const grow = el(foot, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'), body = box(grow, 270, h, 270, color, { fill: 0.42, glow: 1.1 }); gsap.set(body, { y: -h / 2 });
    // one line per cent
    [...body.children].filter((f) => parseFloat(f.style.height) === h).forEach((f) => { f.style.backgroundImage = `repeating-linear-gradient(0deg, ${INK}66 0 2px, transparent 2px ${PX}px), ${f.style.backgroundImage && f.style.backgroundImage !== 'initial' ? f.style.backgroundImage : 'none'}`; });
    gsap.set(grow, { scaleY: 0.0001, scaleX: 0, scaleZ: 0 });
    const tag = el(foot, 'width:420px;left:-210px;top:-245px;text-align:center;opacity:0', `<div class="v" style="font:800 124px/1 ${DISPLAY};color:${FOAM};text-shadow:0 0 34px ${color}">$0.00</div><div style="font:700 40px/1.3 ${MONO};color:${color}">${name}</div>`), v = tag.querySelector('.v'), n = { v: 0 };
    n.show = () => { v.textContent = `$0.${String(Math.round(n.v)).padStart(2, '0')}`; };
    tl.to(grow, { scaleX: 1, scaleZ: 1, duration: 0.6, ease: 'power3.out' }, at(from - 0.25)).to(grow, { scaleY: 1, duration: dur, ease: 'power3.inOut' }, at(from)).to(tag, { y: -h, duration: dur, ease: 'power3.inOut' }, at(from)).to(n, { v: cents, duration: dur, ease: 'power3.inOut' }, at(from)).to(tag, { opacity: 1, duration: 0.35 }, at(from));
    return n;
  };
  const counters = [one.n, two.n, bar('Opus alone', OPUS, 81, -225, 15.05, 1.45), bar('DeepSeek', DEEP, 11, 235, 16.75, 0.95)];
  tl.set({}, {}, at(END + 1));

  const words = document.createElement('canvas'); words.width = W; words.height = H; root.append(words); const c = words.getContext('2d');
  return { draw(t) { tl.seek(at(t), false); counters.forEach((n) => n.show()); c.clearRect(0, 0, W, H); drawHeadlines(c, t); drawCaptions(c, t); } };
}
