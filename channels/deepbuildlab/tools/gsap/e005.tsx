/**
 * Film 005 "Folding slides": terminals, boards and bars as solid boxes in CSS 3D, in the colours of
 * content/bible/look.md. Every picture depends only on the time t; the last one leads into the first.
 * Captions, voice and sounds are added by episode:build.
 */
import { setClock } from '@youtube-factory/pipeline/animation/gsap/clock';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Diver } from '../../src/render/scenes/story/Diver';
import { PALETTE as P } from '../../src/render/theme';

export const fonts =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@800&family=JetBrains+Mono:wght@700&display=block';

const W = 1080,
  H = 1920,
  TAU = Math.PI * 2;
const DISPLAY = "'Bricolage Grotesque'",
  MONO = "'JetBrains Mono'",
  D = DISPLAY,
  M = MONO;
const OPUS = P.shallow,
  DEEP = P.sun,
  FOAM = P.foam,
  INK = P.abyss;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => {
  const s = clamp((x - a) / (b - a));
  return s * s * s * (s * (s * 6 - 15) + 10);
};
const outExpo = (a, b, x) => {
  const s = clamp((x - a) / (b - a));
  return 1 - (1 - s) ** 5;
};
/** The same row of random numbers in every run. */
const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clock = (sec) =>
  `${Math.floor(Math.round(sec) / 60)}:${String(Math.round(sec) % 60).padStart(2, '0')}`;
gsap.registerPlugin(CustomEase);
const glide = CustomEase.create('glide', 'M0,0 C0.55,0 0.1,1 1,1'); // slow, fast, very long landing
const soft = 'sine.inOut';

const el = (parent, css, html = '') => {
  const d = document.createElement('div');
  d.style.cssText = `position:absolute;${css}`;
  d.innerHTML = html;
  parent.append(d);
  return d;
};
const shade = (color, k) =>
  `color-mix(in srgb, ${color} ${100 - k}%, ${color === P.sun || color === P.orange ? P.rust : INK})`; // warm colours get a warm shadow
/** A solid box out of six CSS faces, lit from the top left; its middle lies on the origin of the parent. */
function box(parent, w, h, d, color, { front = '', radius = 0, side = color, lines = '' } = {}) {
  const g = el(parent, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  const face = (fw, fh, move, paint, html = '', r = 0) =>
    el(
      g,
      `width:${fw}px;height:${fh}px;left:${-fw / 2}px;top:${-fh / 2}px;transform:${move};border-radius:${r}px;overflow:hidden;background:${paint}`,
      html,
    );
  face(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, shade(side, 45), '', radius);
  // round slabs: a stack of thin layers instead of four flat sides
  if (radius)
    for (let z = -d / 2 + 4; z < d / 2; z += 4)
      face(w, h, `translateZ(${z}px)`, shade(side, 34), '', radius);
  else {
    face(d, h, `rotateY(90deg) translateZ(${w / 2}px)`, lines + shade(side, 36));
    face(d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, lines + shade(side, 22));
    face(w, d, `rotateX(90deg) translateZ(${h / 2}px)`, `color-mix(in srgb, ${side} 72%, ${FOAM})`);
    face(w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, shade(side, 40));
  }
  face(w, h, `translateZ(${d / 2}px)`, lines + color, front, radius);
  return g;
}

/** Headline and source as in the channel: capitals, one line on yellow. */
function headlines(c, t, list) {
  for (const h of list) {
    if (t < h.from - 0.05 || t > h.to + 0.5) continue;
    if (h.source) {
      c.globalAlpha = smooth(h.from + 0.15, h.from + 0.6, t) * (1 - smooth(h.to, h.to + 0.35, t));
      c.fillStyle = P.coral;
      c.beginPath();
      c.arc(85, 165, 9, 0, 7);
      c.fill();
      c.font = `700 29px ${M}`;
      c.fillStyle = FOAM;
      c.textBaseline = 'middle';
      c.fillText(h.source, 108, 167);
      c.globalAlpha = 1;
    }
    const lines = h.lines.map((l) => l.toUpperCase());
    c.font = `800 100px ${D}`;
    c.letterSpacing = '-2.5px';
    const size = Math.min(132, 86000 / Math.max(...lines.map((l) => c.measureText(l).width))),
      high = size * 1.16;
    lines.forEach((line, i) => {
      const start = i && h.second ? h.second : h.from + i * 0.1,
        come = outExpo(start, start + 0.7, t),
        go = smooth(h.to + i * 0.05, h.to + 0.4 + i * 0.05, t),
        y = 226 + i * high;
      if (come <= 0 || go >= 1) return;
      c.save();
      c.beginPath();
      c.rect(0, y, W, high);
      c.clip();
      c.translate(0, (1 - come - go) * high * 1.05);
      c.font = `800 ${size}px ${D}`;
      c.letterSpacing = `${-0.025 * size}px`;
      c.textBaseline = 'alphabetic';
      if (i) {
        c.fillStyle = P.sun;
        c.beginPath();
        c.roundRect(70, y, c.measureText(line).width + 36, size * 1.12, 16);
        c.fill();
      }
      c.fillStyle = i ? INK : FOAM;
      c.fillText(line, i ? 88 : 76, y + size * 0.91);
      c.restore();
    });
  }
}
const Message = ({ x, y, s, color }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-58} y={-40} width={116} height={80} rx={14} fill={FOAM} />
    <path d="M -58 -26 Q -58 -40 -44 -40 L 44 -40 Q 58 -40 58 -26 L 0 16 Z" fill={color} />
  </g>
);

export function film(root, { episode, seconds: L }) {
  const rand = seeded(3);
  root.style.background = `linear-gradient(180deg, ${P.lagoon}, ${P.reef} 48%, ${P.deep})`;
  // The first headline is already there when the film starts: it comes in while the end leads into the start.
  const shots = episode.shots.filter((x) => !x.loopBack);
  const intro = episode.shots.at(-1).start - L;
  const heads = shots.map((x, i) => ({
    from: i ? x.start : intro,
    to: x.end - 0.47,
    second: { '04': 13.3, '05': 15.4 }[x.id],
    lines: x.scene.props.lines,
    source: x.scene.props.source,
  }));
  const tl = gsap.timeline({ paused: true });
  const A = 10; // everything sits ten seconds later, so loops that started earlier already run at 0

  /* the channel's water: light rays, bubbles, a seabed in three layers; it gets deeper with the film */
  const deeper = el(
    root,
    `left:0;top:0;width:${W}px;height:${H}px;background:linear-gradient(180deg, ${P.reef}, ${P.deep} 55%, ${P.abyss});opacity:0`,
  );
  tl.to(deeper, { opacity: 0.85, duration: 17, ease: soft }, A).to(
    deeper,
    { opacity: 0, duration: 8.4, ease: soft },
    A + 27,
  );
  const waves = []; // whole swings only, so that the end fits the start
  for (let i = 0; i < 4; i++) {
    const ray = el(
      root,
      `left:${60 + i * 290}px;top:-60px;width:200px;height:1700px;transform-origin:50% 0;clip-path:polygon(0 0,55% 0,100% 100%,20% 100%);background:linear-gradient(180deg, ${FOAM}, transparent);opacity:${i % 2 ? 0.1 : 0.17}`,
    );
    waves.push((t) => {
      const k = Math.sin((t / L) * TAU * 4 + i * 1.3);
      ray.style.transform = `rotate(${-6.2 + k * 2.7}deg) scaleX(${1.65 + k * 0.15})`;
    });
  }
  [
    [1600, 0.5, 60],
    [1700, 0.7, 130],
    [1800, 0.92, 240],
  ].forEach(([y, dark, way]) => {
    let d = `M0 420 L0 ${60 + rand() * 60}`,
      last = 80;
    for (let i = 1; i <= 11; i++) {
      const n = rand() * 95;
      d += ` C${i * 180 - 90} ${last}, ${i * 180 - 90} ${n}, ${i * 180} ${n}`;
      last = n;
    }
    const bed = el(
      root,
      `left:-20px;top:${y - 95}px;width:1980px;height:420px`,
      `<svg width="1980" height="420"><path d="${d} L1980 420 Z" fill="${shade(P.deep, dark * 100)}"/></svg>`,
    );
    bed.querySelector('path').style.fill = shade(P.deep, dark * 100);
    waves.push((t) => {
      bed.style.transform = `translateX(${-way * 1.5 * (1 - Math.cos((t / L) * TAU))}px)`;
    });
  });
  const bubbles = Array.from({ length: 20 }, () => ({
    r: 5 + rand() * 17,
    x: rand() * W,
    y: rand(),
    v: (Math.round(1.6 + rand() * 3) * (H + 120)) / L,
    w: (TAU * Math.round(7 + rand() * 5)) / L,
    p: rand() * 7,
  }));
  bubbles.forEach((b) => {
    b.dom = el(
      root,
      `width:${b.r * 2}px;height:${b.r * 2}px;box-sizing:border-box;border-radius:50%;left:0;top:0;background:${FOAM}1a;border:3px solid ${FOAM}6b`,
    );
  });
  const float = (t) =>
    bubbles.forEach((b) => {
      const y = H + 60 - ((b.y * (H + 120) + t * b.v) % (H + 120));
      b.dom.style.transform = `translate(${b.x + 14 * Math.sin(t * b.w + b.p)}px, ${y}px)`;
    });

  const eye = el(
    root,
    `left:0;top:0;width:${W}px;height:${H}px;perspective:2100px;perspective-origin:540px 960px`,
  );
  const world = el(eye, 'left:530px;top:1020px;width:0;height:0;transform-style:preserve-3d');
  const at = (t) => A + t;

  /* the two terminals */
  const card = (
    name,
    color,
    text,
    second,
  ) => `<div style="position:absolute;inset:0 0 auto 0;height:108px;background:${color}"></div><div style="position:absolute;left:46px;top:12px;font:800 72px ${DISPLAY};color:${INK}">${name}</div>
    <div class="one" style="position:absolute;left:46px;top:166px;font:700 47px/1.4 ${MONO};color:${INK}">${text}</div><div class="two" style="position:absolute;left:46px;top:166px;font:700 47px/1.4 ${MONO};color:${INK};opacity:0">${second}</div>`;
  const opus = box(world, 850, 360, 46, FOAM, {
    radius: 38,
    side: OPUS,
    front: card('Opus 5.6', OPUS, '&gt; Three build jobs for you.', '&gt; Reviewing...'),
  });
  const deep = box(world, 850, 360, 46, FOAM, {
    radius: 38,
    side: DEEP,
    front: card(
      'DeepSeek',
      DEEP,
      '&gt; Waiting for the boss',
      '&gt; All three jobs are built.<br>&nbsp; Unsure: fractional cents',
    ),
  });
  gsap.set(opus, { x: 0, y: -215, z: 40 });
  gsap.set(deep, { x: 0, y: 235, z: -10 });

  /* camera: the world itself turns; every move overlaps the next one */
  gsap.set(world, { rotationX: 13, rotationY: -27, rotationZ: 0, z: -110, y: 0 });
  tl.to(world, { rotationX: 0, rotationY: 0, z: 0, duration: 2.7, ease: 'power2.inOut' }, at(0))
    .to(world, { rotationX: 57, rotationZ: -36, z: -330, duration: 1.75, ease: glide }, at(3.05))
    .to(
      world,
      { rotationZ: 24, rotationX: 62, z: -400, y: 110, duration: 4.4, ease: 'sine.inOut' },
      at(4.8),
    )
    .to(world, { rotationX: 0, rotationZ: 0, z: 0, y: 0, duration: 1.7, ease: glide }, at(9.15))
    .to(world, { rotationY: 17, rotationX: 5, duration: 2.0, ease: soft }, at(11.2))
    .to(world, { rotationY: -15, duration: 1.6, ease: soft }, at(13.2))
    .to(world, { rotationX: -17, rotationY: -33, z: -230, duration: 1.7, ease: glide }, at(14.55))
    .to(world, { rotationY: 24, duration: 1.7, ease: soft }, at(15.7))
    .to(world, { rotationX: 0, rotationY: 0, z: 0, duration: 1.3, ease: 'power3.inOut' }, at(16.9))
    .to(world, { z: 26, duration: 0.7, ease: soft }, at(18.0));

  /* order: the layers lift apart, the job falls through */
  tl.to(opus, { x: 40, y: 40, z: 330, scale: 0.8, duration: 1.7, ease: glide }, at(3.1)).to(
    deep,
    { x: 0, y: 0, z: -170, scale: 0.9, duration: 1.7, ease: glide },
    at(3.1),
  );
  const rings = (color, to, t) => {
    for (let i = 0; i < 3; i++) {
      const ring = el(
        world,
        `width:300px;height:300px;left:-150px;top:-150px;border-radius:50%;border:7px solid ${color};box-sizing:border-box`,
      );
      gsap.set(ring, { z: to, scale: 0, opacity: 0 });
      tl.set(ring, { opacity: 0.9 }, at(t + i * 0.13)).to(
        ring,
        { scale: 4, opacity: 0, duration: 1.5, ease: 'power3.out' },
        at(t + i * 0.13),
      );
    }
  };
  rings(OPUS, -140, 5.05);
  /* DeepSeek builds: blocks rise out of its layer */
  const SIZE = 104,
    towers = [];
  for (let k = 0; k < 3; k++)
    for (let f = 0; f < 5; f++)
      for (let q = 0; q < 2; q++) {
        const b = box(world, SIZE - 8, SIZE - 8, 74, f % 2 ? P.orange : DEEP),
          x = (k - 1) * 255 + (q - 0.5) * SIZE;
        towers.push(b);
        gsap.set(b, { x, y: -92, z: -200, scale: 0 });
        const t = 5.85 + f * 0.27 + k * 0.1 + q * 0.06;
        tl.to(b, { scale: 1, duration: 0.45, ease: 'power2.out' }, at(t)).to(
          b,
          { z: -105 + f * 80, duration: 0.95, ease: glide },
          at(t),
        );
      }
  tl.to(opus, { z: 410, x: 0, y: 0, duration: 2, ease: glide }, at(5.5));
  const swap = (g, t) =>
    tl
      .to(g.querySelector('.one'), { opacity: 0, x: -30, duration: 0.3 }, at(t))
      .fromTo(
        g.querySelector('.two'),
        { x: 40 },
        { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' },
        at(t + 0.2),
      );
  swap(opus, 8.6);
  swap(deep, 7.2);
  rings(DEEP, 440, 8.65);

  /* checks: the layers slide away, two boards sweep in and turn their tiles */
  tl.to(opus, { x: -1500, rotationY: -70, z: 200, duration: 1.15, ease: 'power3.in' }, at(8.95)).to(
    deep,
    { x: 1500, rotationY: 70, z: 0, duration: 1.15, ease: 'power3.in' },
    at(9.05),
  );
  towers.forEach((b, i) => {
    tl.to(
      b,
      {
        z: 900,
        x: `+=${(rand() - 0.5) * 900}`,
        y: `+=${(rand() - 0.5) * 900}`,
        rotationX: 200,
        rotationY: 160,
        scale: 0,
        duration: 1.05,
        ease: 'power2.in',
      },
      at(9.05 + (i % 7) * 0.035),
    );
  });
  const board = (name, color, y, side, from, dur) => {
    const hinge = el(world, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'),
      slab = box(hinge, 900, 410, 34, FOAM, {
        radius: 38,
        side: color,
        front: `<div style="position:absolute;inset:0 0 auto 0;height:112px;background:${color}"></div>`,
      });
    gsap.set(hinge, { y, x: side * 1500, rotationY: side * -80, z: -300, visibility: 'hidden' });
    tl.set(hinge, { visibility: 'visible' }, at(9.3));
    tl.to(
      hinge,
      { x: 0, rotationY: 0, z: 0, duration: 1.45, ease: glide },
      at(9.32 + (side > 0 ? 0.16 : 0)),
    );
    el(
      slab,
      `left:-410px;top:-188px;transform:translateZ(22px);font:800 62px ${DISPLAY};color:${INK};white-space:nowrap`,
      name,
    );
    const count = el(
      slab,
      `left:110px;width:300px;text-align:right;top:-198px;transform:translateZ(22px);font:800 78px ${DISPLAY};color:${INK};white-space:nowrap`,
      '0/51',
    );
    const n = { v: 0 };
    tl.to(
      n,
      {
        v: 51,
        duration: dur + 0.2,
        ease: 'none',
        onUpdate: () => {
          count.textContent = `${Math.round(n.v)}/51`;
        },
      },
      at(from),
    );
    n.show = () => {
      count.textContent = `${Math.round(n.v)}/51`;
    };
    for (let i = 0; i < 51; i++) {
      const c = i % 17,
        r = Math.floor(i / 17),
        tile = el(
          slab,
          `width:40px;height:62px;left:${-412 + c * 49}px;top:${-68 + r * 80}px;transform-style:preserve-3d`,
        );
      const side2 =
        'left:0;top:0;width:100%;height:100%;box-sizing:border-box;border-radius:10px;backface-visibility:hidden;';
      el(tile, `${side2}background:color-mix(in srgb, ${P.reef} 26%, ${FOAM})`);
      el(
        tile,
        `${side2}background:${P.kelp};transform:rotateY(180deg)`,
        `<svg viewBox="0 0 40 62" style="display:block"><path d="M10 32 L18 41 L31 22" fill="none" stroke="${FOAM}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      );
      gsap.set(tile, { z: 24 });
      const t = from + ((c + r * 1.6) / 20) * dur;
      tl.to(tile, { rotationY: 180, duration: 0.62, ease: 'power2.inOut' }, at(t))
        .to(tile, { z: 130, duration: 0.31, ease: 'sine.out' }, at(t))
        .to(tile, { z: 24, duration: 0.42, ease: 'sine.inOut' }, at(t + 0.31));
    }
    return { hinge, n };
  };
  const one = board('Opus alone', OPUS, -205, -1, 11.4, 1.45),
    two = board('DeepSeek', DEEP, 255, 1, 13.15, 0.95);

  /* price: both boards fold down like pages and the bars grow out of them, 8.4 px per cent */
  const FLOOR = 490,
    PX = 8.4;
  tl.to(
    one.hinge,
    {
      rotationX: 90,
      y: FLOOR + 12,
      x: -225,
      z: 0,
      scaleX: 0.44,
      scaleY: 0.8,
      duration: 1.15,
      ease: glide,
    },
    at(14.15),
  ).to(
    two.hinge,
    {
      rotationX: 90,
      y: FLOOR + 12,
      x: 235,
      z: 0,
      scaleX: 0.44,
      scaleY: 0.8,
      duration: 1.15,
      ease: glide,
    },
    at(14.2),
  );
  const grid = el(
    world,
    `width:2600px;height:2600px;left:-1300px;top:-1300px;background:repeating-linear-gradient(0deg, ${FOAM}38 0 3px, transparent 3px 130px),repeating-linear-gradient(90deg, ${FOAM}38 0 3px, transparent 3px 130px);-webkit-mask:radial-gradient(closest-side,#000 10%,transparent 85%);mask:radial-gradient(closest-side,#000 10%,transparent 85%);opacity:0`,
  );
  gsap.set(grid, { rotationX: 90, y: FLOOR + 40 });
  tl.to(grid, { opacity: 1, duration: 0.9 }, at(14.8));
  const bar = (name, color, cents, x, from, dur) => {
    const foot = el(world, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'),
      h = cents * PX;
    gsap.set(foot, { x, y: FLOOR - 16 }); // just above the ticks, or the bar pops through the board
    const grow = el(foot, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'),
      body = box(grow, 270, h, 270, color, {
        lines: `repeating-linear-gradient(0deg, ${INK}30 0 2px, transparent 2px ${PX}px), `,
      });
    gsap.set(body, { y: -h / 2 });
    gsap.set(grow, { scaleY: 0.004, scaleX: 0, scaleZ: 0 });
    const tag = el(
        foot,
        'width:420px;left:-210px;top:-245px;text-align:center;opacity:0',
        `<div class="v" style="font:800 124px/1 ${DISPLAY};color:${FOAM}">$0.00</div><div style="font:700 40px/1.3 ${MONO};color:${color}">${name}</div>`,
      ),
      v = tag.querySelector('.v'),
      n = { v: 0 };
    n.foot = foot;
    n.grow = grow;
    n.tag = tag;
    n.show = () => {
      v.textContent = `$0.${String(Math.round(n.v)).padStart(2, '0')}`;
    };
    tl.to(grow, { scaleX: 1, scaleZ: 1, duration: 0.6, ease: 'power2.inOut' }, at(from - 0.1))
      .to(grow, { scaleY: 1, duration: dur, ease: 'power3.inOut' }, at(from))
      .to(tag, { y: -h, duration: dur, ease: 'power3.inOut' }, at(from))
      .to(n, { v: cents, duration: dur, ease: 'power3.inOut' }, at(from))
      .to(tag, { opacity: 1, duration: 0.35 }, at(from));
    return n;
  };
  const alone = bar('Opus alone', OPUS, 81, -225, 15.32, 1.2),
    cheap = bar('DeepSeek', DEEP, 11, 235, 16.75, 0.95);
  const counters = [one.n, two.n, alone, cheap];

  /* 06: Opus' review lands on DeepSeek's price; a line marks half of what Opus costs alone */
  const R = 24 * PX,
    block = box(cheap.foot, 270, R, 270, OPUS, {
      lines: `repeating-linear-gradient(0deg, ${INK}30 0 2px, transparent 2px ${PX}px), `,
      front: `<div style="font:700 40px/${R}px ${MONO};text-align:center;color:${INK}">+ review</div>`,
    });
  gsap.set(block, { y: -640, visibility: 'hidden' });
  tl.set(block, { visibility: 'visible' }, at(18.3))
    .fromTo(
      block,
      { rotationY: 160, x: 1000 },
      { rotationY: 0, x: 0, duration: 1.15, ease: 'power2.out' },
      at(18.35),
    )
    .to(block, { y: -11 * PX - R / 2 - 1, duration: 1.15, ease: 'power2.inOut' }, at(18.35));
  tl.to(cheap.tag, { y: -35 * PX, duration: 0.7, ease: 'power2.inOut' }, at(18.5)).to(
    cheap,
    { v: 35, duration: 0.8, ease: 'power2.inOut' },
    at(19.5),
  );
  const both = cheap.tag.lastElementChild;
  both.style.display = 'grid';
  both.innerHTML =
    '<span style="grid-area:1/1">DeepSeek</span><span style="grid-area:1/1;opacity:0;white-space:nowrap;justify-self:center">with a boss</span>';
  tl.to(both.firstChild, { opacity: 0, duration: 0.25 }, at(18.8)).to(
    both.lastChild,
    { opacity: 1, duration: 0.35 },
    at(19.0),
  );
  const half = el(
    world,
    `width:900px;height:0;left:-450px;top:0;border-top:8px dashed ${P.coral};transform-origin:0 50%`,
  );
  const halfTag = el(
    half,
    `left:112px;top:16px;font:700 44px/1 ${MONO};color:${INK};white-space:nowrap;opacity:0`,
    'half',
  );
  gsap.set(half, { y: FLOOR - 16 - 40.5 * PX, z: 150, scaleX: 0 });
  tl.to(half, { scaleX: 1, duration: 0.8, ease: glide }, at(21.05)).to(
    halfTag,
    { opacity: 1, duration: 0.3 },
    at(21.45),
  );
  tl.to(world, { rotationY: -22, rotationX: -9, z: -90, duration: 1.7, ease: soft }, at(18.7)).to(
    world,
    { rotationY: 10, rotationX: -5, z: -20, duration: 1.8, ease: soft },
    at(20.4),
  );

  /* 07: the bars sink into their boards, two tracks run at the same speed; 2.1 px per second of work */
  tl.to(half, { scaleX: 0, duration: 0.4, ease: 'power2.in' }, at(22.2)).to(
    halfTag,
    { opacity: 0, duration: 0.2 },
    at(22.2),
  );
  for (const [i, b] of [alone, cheap].entries()) {
    tl.to(b.tag, { opacity: 0, duration: 0.3 }, at(22.2 + i * 0.08))
      .to(b.foot, { scaleY: 0.004, duration: 0.7, ease: 'power3.inOut' }, at(22.2 + i * 0.08))
      .to(b.foot, { scaleX: 0, scaleZ: 0, duration: 0.3 }, at(22.75 + i * 0.08))
      .set(b.foot, { visibility: 'hidden' }, at(23.2));
    tl.to(
      [one.hinge, two.hinge][i],
      { x: i ? 1700 : -1700, duration: 1, ease: 'power3.in' },
      at(22.55 + i * 0.08),
    ).set([one.hinge, two.hinge][i], { visibility: 'hidden' }, at(23.8));
  }
  tl.to(grid, { opacity: 0, duration: 0.8 }, at(22.5));
  tl.to(world, { rotationX: 24, rotationY: -20, z: -60, duration: 1.5, ease: glide }, at(22.3)).to(
    world,
    { rotationX: 6, rotationY: 9, z: 0, duration: 2, ease: soft },
    at(23.7),
  );
  const SEC = 2.1,
    race = { v: 0 },
    LEFT = -415;
  tl.to(race, { v: 396, duration: 1.6, ease: 'sine.inOut' }, at(23.35));
  const track = (name, y, dir, parts) => {
    const lane = el(world, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'),
      end = parts.at(-1)[2];
    gsap.set(lane, { y, x: dir * 1500, rotationY: dir * 70, visibility: 'hidden' });
    tl.set(lane, { visibility: 'visible' }, at(22.4)).to(
      lane,
      { x: 0, rotationY: 0, duration: 1.05, ease: glide },
      at(22.5 + (dir > 0 ? 0.14 : 0)),
    );
    gsap.set(box(lane, 890, 330, 34, FOAM, { radius: 38, side: parts[0][0] }), { z: -110 });
    el(
      lane,
      `left:${LEFT}px;top:-146px;transform:translateZ(-88px);font:800 62px ${DISPLAY};color:${INK};white-space:nowrap`,
      name,
    );
    const time = el(
      lane,
      `left:15px;width:400px;text-align:right;top:-160px;transform:translateZ(-88px);font:800 84px ${DISPLAY};color:${INK}`,
    );
    el(
      lane,
      `left:${LEFT}px;top:20px;width:${396 * SEC}px;height:84px;border-radius:14px;transform:translateZ(-90px);background:repeating-linear-gradient(90deg, transparent 0 ${60 * SEC - 4}px, ${P.reef}66 ${60 * SEC - 4}px ${60 * SEC}px),color-mix(in srgb, ${P.reef} 20%, ${FOAM})`,
    );
    const runs = parts.map(([color, from, to]) => {
      const foot = el(lane, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'),
        long = (to - from) * SEC,
        body = box(foot, long, 76, 90, color);
      gsap.set(foot, { x: LEFT + from * SEC, y: 62, z: -40 });
      gsap.set(body, { x: long / 2 });
      return { foot, from, to };
    });
    tl.to(
      lane,
      { x: -dir * 1600, rotationY: -dir * 70, duration: 0.95, ease: 'power3.in' },
      at(25.0 + (dir > 0 ? 0.1 : 0)),
    ).set(lane, { visibility: 'hidden' }, at(26.15));
    return {
      show() {
        time.textContent = clock(Math.min(end, race.v));
        for (const r of runs) {
          const k = clamp((race.v - r.from) / (r.to - r.from));
          r.foot.style.visibility = k > 0 ? 'inherit' : 'hidden';
          gsap.set(r.foot, { scaleX: Math.max(0.001, k) });
        }
      },
    };
  };
  counters.push(
    track('Opus alone', -190, -1, [[OPUS, 0, 168]]),
    track('With a boss', 210, 1, [
      [DEEP, 0, 355],
      [OPUS, 355, 396],
    ]),
  );

  /* 08: three steps, one after the other; the last one is the diver's button */
  tl.to(world, { rotationX: 10, rotationY: -20, z: -120, duration: 1.4, ease: glide }, at(25.1))
    .to(world, { rotationX: 3, rotationY: 13, z: -20, duration: 2.1, ease: soft }, at(26.5))
    .to(world, { rotationX: 0, rotationY: -5, z: 20, duration: 1.4, ease: soft }, at(28.4));
  const step = (name, what, color, y, dir, from, i) => {
    const slab = box(world, 860, 226, 50, FOAM, {
      radius: 36,
      side: color,
      front: `<div style="position:absolute;left:0;top:0;bottom:0;width:150px;background:${color};font:800 120px/226px ${DISPLAY};text-align:center;color:${INK}">${i + 1}</div><div style="position:absolute;left:186px;top:32px;font:800 78px/1 ${DISPLAY};color:${INK};white-space:nowrap">${name}</div><div style="position:absolute;left:188px;top:132px;font:700 41px/1.2 ${MONO};color:${P.deep};white-space:nowrap">${what}</div>`,
    });
    gsap.set(slab, { x: dir * 1500, y, z: -200, rotationY: dir * 80, visibility: 'hidden' });
    tl.set(slab, { visibility: 'visible' }, at(from - 0.3))
      .to(slab, { x: 0, z: 0, rotationY: 0, duration: 1.05, ease: glide }, at(from - 0.3))
      .to(slab, { z: 90, duration: 0.35, ease: soft }, at(from + 0.75))
      .to(slab, { z: 0, duration: 0.45, ease: soft }, at(from + 1.1));
    tl.to(
      slab,
      { x: -dir * 1600, rotationY: -dir * 80, duration: 0.95, ease: 'power2.in' },
      at(29.45 + (2 - i) * 0.08),
    ).set(slab, { visibility: 'hidden' }, at(30.6));
    return slab;
  };
  step('DeepSeek builds', 'tests, and asks', DEEP, -270, -1, 25.95, 0);
  step('Opus checks', 'plans, briefs, reviews', OPUS, 0, 1, 26.95, 1);
  const last = step('You decide', 'the last call', P.orange, 270, -1, 27.95, 2);
  const button = el(last, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  gsap.set(button, { x: 325, z: 25 });
  for (let i = 0; i < 10; i++)
    gsap.set(
      el(
        button,
        `width:136px;height:136px;left:-68px;top:-68px;border-radius:50%;background:${i === 9 ? P.coral : shade(P.orange, 30)}`,
      ),
      { z: i * 5 },
    );
  tl.to(button, { scaleZ: 0.3, duration: 0.16, ease: 'power2.in' }, at(29.2)).to(
    button,
    { scaleZ: 1, duration: 0.4, ease: 'power2.out' },
    at(29.4),
  );
  const press = el(
    last,
    `width:150px;height:150px;left:250px;top:-75px;border-radius:50%;border:9px solid ${P.coral};box-sizing:border-box`,
  );
  gsap.set(press, { z: 30, opacity: 0 });
  tl.set(press, { opacity: 0.9 }, at(29.34)).to(
    press,
    { scale: 3.4, opacity: 0, duration: 0.8, ease: 'power3.out' },
    at(29.34),
  );

  /* 09: the repository opens like a lid, the command types itself */
  const repo = box(world, 890, 640, 50, FOAM, {
    radius: 40,
    side: P.lagoon,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:118px;background:${P.lagoon};font:800 66px/112px ${DISPLAY};color:${FOAM};padding-left:48px">Free on GitHub</div>
    <div style="position:absolute;left:48px;top:160px;font:700 44px/1.3 ${MONO};color:${P.reef}">TomStoryAI/</div><div style="position:absolute;left:46px;top:212px;font:800 116px/1 ${DISPLAY};color:${INK};white-space:nowrap">agent-tools</div>
    <div style="position:absolute;left:48px;right:48px;top:392px;height:180px;border-radius:26px;background:color-mix(in srgb, ${P.reef} 20%, ${FOAM})"></div><div class="cmd" style="position:absolute;left:86px;top:434px;font:700 72px/1.3 ${MONO};color:${INK};white-space:pre"></div>`,
  });
  gsap.set(repo, { y: 1100, z: -700, rotationX: -100, visibility: 'hidden' });
  tl.set(repo, { visibility: 'visible' }, at(29.6))
    .to(repo, { y: 10, z: 0, rotationX: 0, duration: 1.15, ease: glide }, at(29.6))
    .to(repo, { x: 1500, rotationY: 80, duration: 1, ease: 'power3.in' }, at(31.95))
    .set(repo, { visibility: 'hidden' }, at(33.1));
  tl.to(world, { rotationY: 15, rotationX: 4, z: 0, duration: 1.6, ease: soft }, at(30.2));
  const cmd = repo.querySelector('.cmd');

  /* 10: the terminals come home; the camera ends where the film starts */
  tl.set(
    [opus.querySelector('.one'), deep.querySelector('.one')],
    { opacity: 1, x: 0 },
    at(12),
  ).set([opus.querySelector('.two'), deep.querySelector('.two')], { opacity: 0 }, at(12));
  tl.to(
    opus,
    { x: 0, y: -215, z: 40, rotationY: 0, scale: 1, duration: 1.4, ease: glide },
    at(32.2),
  ).to(
    deep,
    { x: 0, y: 235, z: -10, rotationY: 0, scale: 1, duration: 1.4, ease: glide },
    at(32.36),
  );
  tl.to(
    world,
    { rotationX: 13, rotationY: -27, z: -110, duration: L - 32.0, ease: soft },
    at(32.0),
  );

  /* the diver, the channel's figure: he carries the messages and makes the last call */
  const you = {
    x: 215,
    y: 1500,
    s: 0.42,
    tilt: 64,
    turn: 1,
    arm: 70,
    kick: 0.6,
    mail: 0,
    mx: 0,
    my: 0,
    held: 1,
  };
  const go = (to, t, dur, ease = soft) => tl.to(you, { ...to, duration: dur, ease }, at(t));
  go({ x: 905 }, 2.3, 1.7);
  go({ y: 700, s: 0.46 }, 2.5, 1.55);
  go({ tilt: 8 }, 3.2, 0.8);
  go({ turn: -1 }, 3.4, 0.5);
  go({ arm: 95, kick: 0.35 }, 3.4, 0.6);
  go({ mail: 1 }, 3.85, 0.3, 'power2.out');
  go({ y: 1210 }, 4.05, 1.0);
  go({ x: 925 }, 4.05, 0.5);
  go({ mail: 0 }, 5.0, 0.3, 'power2.in');
  go({ mail: 1 }, 7.45, 0.3, 'power2.out');
  go({ y: 660, x: 900 }, 7.65, 1.0);
  go({ mail: 0 }, 8.55, 0.3, 'power2.in');
  go({ turn: 1 }, 8.85, 0.35);
  go({ tilt: 60, kick: 1 }, 8.85, 0.5);
  go({ x: 1400, y: 560 }, 8.95, 1.0, 'power2.in');
  tl.set(you, { x: 1350, y: 1080, s: 0.5, tilt: 20, turn: -1, arm: 60, kick: 0.8 }, at(20));
  go({ x: 1000, y: 1150, tilt: 0 }, 27.95, 1.0);
  go({ arm: 135 }, 28.6, 0.45);
  go({ arm: 62, y: 1185, x: 975 }, 29.08, 0.17, 'power2.in');
  go({ arm: 100, y: 1150, x: 1000 }, 29.4, 0.4);
  go({ x: 880, y: 1475, s: 0.42, arm: 120 }, 29.7, 1.1);
  go({ tilt: 64, arm: 70 }, 31.7, 0.8);
  go({ x: -230, y: 1520 }, 32.1, 1.5, 'power1.in');
  tl.set(you, { turn: 1, tilt: 64, x: -230, y: 1500 }, at(33.8));
  go({ x: 215 }, 33.8, L - 33.8, 'power2.out');
  tl.set({}, {}, at(L + 1));
  const stage = createRoot(el(root, `left:0;top:0;width:${W}px;height:${H}px`));
  const diver = (t) => {
    // Out of sight he changes to the time that runs into the start, so that blinking and kicking go on.
    const own = t > 20 ? t - L : t,
      seen = you.x > -220 && you.x < 1300;
    const far = (you.arm * Math.PI) / 180,
      bob = Math.sin((own * 30) / 11) * 7;
    setClock(own);
    flushSync(() =>
      stage.render(
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          {seen ? (
            <g transform={`translate(${you.x} ${you.y}) scale(${you.turn * you.s} ${you.s})`}>
              <Diver
                x={0}
                y={0}
                tilt={you.tilt}
                armFront={you.arm}
                armBack={20}
                kick={you.kick}
                mood={t > 29.3 && t < 32.2 ? 'happy' : 'calm'}
              />
              {you.mail > 0.001 ? (
                <g transform={`translate(0 ${bob}) rotate(${you.tilt})`}>
                  <Message
                    x={38 + Math.sin(far) * 98 + 30}
                    y={112 + Math.cos(far) * 98 - 20}
                    s={you.mail * 1.5}
                    color={t < 6 ? OPUS : DEEP}
                  />
                </g>
              ) : null}
            </g>
          ) : null}
        </svg>,
      ),
    );
  };

  const order = deep.querySelector('.one');
  const words = document.createElement('canvas');
  words.width = W;
  words.height = H;
  words.style.cssText = 'position:absolute;left:0;top:0';
  root.append(words);
  const c = words.getContext('2d');
  return (t) => {
    tl.seek(at(t), false);
    float(t);
    for (const wave of waves) wave(t);
    order.textContent =
      t < 5.15 || t > 10
        ? '> Waiting for the boss'
        : '> Reading BRIEF.md'.slice(0, 2 + Math.floor(clamp((t - 5.15) / 0.5) * 16));
    cmd.textContent = `> ${'deepseek'.slice(0, Math.floor(clamp((t - 30.45) / 0.75) * 8.01))}${t < 31.3 ? '_' : ''}`;
    for (const n of counters) n.show();
    c.clearRect(0, 0, W, H);
    headlines(c, t, heads);
    headlines(c, t - L, heads.slice(0, 1));
    diver(t);
  };
}
