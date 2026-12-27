/**
 * Film 006 "We fixed our clunky animation": old look, prototypes, human review, the winner, and a long
 * look at the result. Old = the channel's Remotion scenes at their 30 pictures per second, new = the
 * GSAP film e005, both drawn live. The prototypes are clips: make them with tools/gsap/footage-006.mjs.
 */
import { setClock } from '@youtube-factory/pipeline/animation/gsap/clock';
import { gsap } from 'gsap';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { footage } from '../../build/006/footage';
import episode005 from '../../episodes/005-i-made-opus-deepseek-s-boss/work/episode.json';
import { GatesAct } from '../../src/render/scenes/story/BuildActs';
import { CoinsAct } from '../../src/render/scenes/story/CompareActs';
import { Ocean } from '../../src/render/scenes/story/ocean';
import { TerminalsAct } from '../../src/render/scenes/story/WorkActs';
import { PALETTE as P } from '../../src/render/theme';
import { film as film005 } from './e005';
import { clamp, DISPLAY, el, FONTS, glide, H, headlines, slab, smooth, soft, W } from './kit';

export const fonts = FONTS;
export const seconds = 39.9;

/** Clip pictures as image elements: Chrome only unpacks the one that is being drawn. */
const clips = Object.fromEntries(
  await Promise.all(
    Object.entries(footage).map(async ([name, list]) => [
      name,
      await Promise.all(
        list.map(
          (src) =>
            new Promise((done, fail) => {
              const image = new Image();
              image.onload = () => done(image);
              image.onerror = () => fail(new Error(`clip ${name} is broken`));
              image.src = src;
            }),
        ),
      ),
    ]),
  ),
);

/** The scenes were built on planned times; this table moves their starts to the recorded words. */
const RECORDED = [
  [0, 0],
  [3.3, 3.74],
  [4.8, 5.39],
  [7.9, 8.1],
  [9.05, 9.21],
  [9.95, 10.45],
  [11.1, 11.74],
  [15.1, 15.63],
  [16.95, 17.46],
  [24.75, 24.39],
  [26.75, 26.96],
  [27.35, 27.78],
  [29.3, 28.81],
  [30.35, 29.83],
  [33.3, 32.78],
  [34.65, 34.39],
  [38.55, 38.58],
  [39.9, 39.9],
];
const at = (planned) => {
  const next = RECORDED.findIndex(([p], n) => n > 0 && planned <= p);
  if (next < 0) return planned;
  const [p0, r0] = RECORDED[next - 1];
  const [p1, r1] = RECORDED[next];
  return r0 + ((planned - p0) / (p1 - p0)) * (r1 - r0);
};

const CLUNKY = ['My old animation', 'was clunky'];
const HEADS = [
  { from: -2, to: at(3.05), lines: CLUNKY },
  { from: at(3.6), to: at(7.35), second: at(4.8), lines: ['Same scene,', 'as prototypes'] },
  { from: at(7.9), to: at(10.65), lines: ['Different JS', 'frameworks'] },
  { from: at(11.15), to: at(14.7), lines: ['Human', 'review'] },
  { from: at(15.15), to: at(16.6), second: at(15.6), lines: ['We settled', 'on GSAP'] },
  { from: at(17.1), to: at(19.0), lines: ['The new', 'animation'] },
  { from: at(24.7), to: at(26.35), second: at(25.4), lines: ['Is beautiful', 'expensive?'] },
  {
    from: at(26.75),
    to: at(28.95),
    second: at(27.4),
    lines: ['Render time:', 'only 16% more'],
    source: 'Milliseconds per picture, same PC',
  },
  {
    from: at(29.35),
    to: at(32.95),
    second: at(30.4),
    lines: ['Animation code:', '8 times more'],
    source: 'New code for episode 005',
  },
  { from: at(33.3), to: at(36.3), second: at(34.65), lines: ['Test small,', 'then a fresh chat'] },
  { from: seconds - 1.1, to: seconds + 9, lines: CLUNKY },
];
/** Measured on episode 005, old and new: work/evidence/render-time.mjs and style-change.json. */
const MEASURED = { render: [96.5, 112], code: [98, 798] };

/** Excerpts of the old film: from when, which shot of episode 005, where it starts, how deep the sea is. */
const OLD = [
  [0, 2, 1.4, 0.35, TerminalsAct],
  [1.15, 4, 0.5, 0.7, CoinsAct],
  [2.15, 7, 0.9, 0.5, GatesAct],
];

export function film(root) {
  root.style.background = P.deep;
  const tl = gsap.timeline({ paused: true });
  const full = `left:0;top:0;width:${W}px;height:${H}px;`;

  const sea = createRoot(el(root, full));
  const eye = el(root, `${full}perspective:2100px;perspective-origin:540px 1000px`);
  const towers = el(eye, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  const old = el(eye, `${full}overflow:hidden;transform-origin:540px 1060px`);
  const oldInner = el(old, full);
  const oldLook = createRoot(oldInner);

  /* the new look sits on a screen of its own, which can shrink, turn and grow again */
  const screen = el(eye, `${full}overflow:hidden;transform-origin:540px 1060px`);
  const inner = el(screen, full);
  const newLook = film005(inner, { episode: episode005, seconds: episode005.shots.at(-1).end });
  const ownHeads = inner.querySelector(':scope > canvas');
  const border = (parent) =>
    el(
      parent,
      `${full}box-sizing:border-box;border:16px solid ${P.foam};border-radius:inherit;opacity:0`,
    );
  const oldFrame = border(old);
  const frame = border(screen);
  gsap.set(frame, { opacity: 1 });
  gsap.set(ownHeads, { opacity: 0 });
  tl.to(oldFrame, { opacity: 1, duration: 0.3 }, at(3.3))
    .to(frame, { opacity: 0, duration: 0.6 }, at(17.1))
    .to(ownHeads, { opacity: 1, duration: 0.4 }, at(19.5))
    .to(ownHeads, { opacity: 0, duration: 0.3 }, at(24.2))
    .to(ownHeads, { opacity: 1, duration: 0.4 }, at(36.75))
    .to(ownHeads, { opacity: 0, duration: 0.4 }, seconds - 1.75);

  /* at the end a line wipes the old look back over the new one */
  const wipe = { x: -280 };
  tl.to(wipe, { x: 1300, duration: 1.2, ease: soft }, seconds - 1.25);
  const line = el(root, `left:-7px;top:0;width:14px;height:${H}px;background:${P.foam}`);
  const tag = (css, color, text) =>
    el(
      line,
      `top:1440px;${css};padding:14px 30px;border-radius:999px;background:${color};color:${P.abyss};font:800 52px/1.1 ${DISPLAY}`,
      text,
    );
  tag('right:34px', P.foam, 'OLD');
  tag('left:34px', P.sun, 'NEW');

  const world = el(eye, 'left:540px;top:1040px;width:0;height:0;transform-style:preserve-3d');

  /* the old look shrinks and leaves; the winner's back becomes the new look */
  const SMALL = 540 / W;
  gsap.set(screen, { visibility: 'hidden', rotationY: -90, scale: SMALL, borderRadius: 76 });
  tl.to(
    old,
    { scale: SMALL, borderRadius: 76, rotationY: 14, duration: 0.85, ease: glide },
    at(3.3),
  )
    .to(old, { rotationY: -8, duration: 0.8, ease: soft }, at(4.0))
    .to(old, { y: -1700, rotationX: 50, duration: 0.8, ease: 'power2.in' }, at(4.65))
    .set(old, { y: 0, scale: 1, rotationX: 0, rotationY: 0, borderRadius: 0 }, at(6))
    .set(oldFrame, { opacity: 0 }, at(6))
    .set(screen, { visibility: 'visible' }, at(16.45))
    .to(screen, { rotationY: 0, duration: 0.6, ease: 'power2.out' }, at(16.45))
    .to(screen, { scale: 1, borderRadius: 0, duration: 1.0, ease: glide }, at(16.8));

  /* the learning: both films stand on towers, which grow to the measured values */
  const FLOOR = 1500;
  const TALL = 430;
  const MINI = 0.27;
  const level = { old: 0, neu: 0, show: 0, name: 0, time: 0, code: 0 };
  const share = ([a, b]) => [(a / Math.max(a, b)) * TALL, (b / Math.max(a, b)) * TALL];
  const [renderOld, renderNew] = share(MEASURED.render);
  const [codeOld, codeNew] = share(MEASURED.code);
  tl.to(level, { show: 1, duration: 0.9, ease: glide }, at(24.55))
    .to(level, { name: 1, duration: 0.3 }, at(25.0))
    .to(level, { name: 0, duration: 0.25 }, at(27.05))
    .to(level, { old: renderOld, neu: renderNew, duration: 1.0, ease: glide }, at(26.75))
    .to(level, { time: 1, duration: 0.3 }, at(27.35))
    .to(level, { time: 0, duration: 0.25 }, at(29.2))
    .to(level, { old: codeOld, neu: codeNew, duration: 1.3, ease: glide }, at(29.75))
    .to(level, { code: 1, duration: 0.3 }, at(30.4))
    .to(level, { code: 0, duration: 0.25 }, at(33.0))
    .to(level, { old: 0, neu: 0, duration: 0.9, ease: glide }, at(33.1))
    .to(level, { show: 0, duration: 0.8, ease: 'power2.in' }, at(33.9));
  const tower = (x, color, dark, light) => {
    const WIDE = 330;
    const DEEP = 210;
    const box = el(
      towers,
      `left:${x}px;top:${FLOOR}px;width:0;height:0;transform-style:preserve-3d`,
    );
    const wall = (paint, css) => el(box, `background:${paint};${css}`);
    const left = wall(
      dark,
      `left:${-WIDE / 2}px;width:${DEEP}px;transform-origin:0 0;transform:rotateY(90deg)`,
    );
    const right = wall(
      dark,
      `left:${WIDE / 2}px;width:${DEEP}px;transform-origin:0 0;transform:rotateY(90deg)`,
    );
    const top = wall(
      light,
      `left:${-WIDE / 2}px;width:${WIDE}px;height:${DEEP}px;transform-origin:0 0`,
    );
    const front = wall(color, `left:${-WIDE / 2}px;width:${WIDE}px`);
    const label = (html) =>
      el(
        box,
        `left:-260px;width:520px;top:14px;text-align:center;font:800 62px/1.1 ${DISPLAY};color:${P.foam}`,
        html,
      );
    return { box, left, right, top, front, label };
  };
  const towerOld = tower(280, P.foam, '#8fb9b6', P.foam);
  const towerNew = tower(800, P.sun, P.orange, '#ffdf8a');
  const labels = [
    [towerOld.label('Old'), 'name'],
    [towerNew.label('New'), 'name'],
    [towerOld.label('Old: 97 ms'), 'time'],
    [towerNew.label('New: 112 ms'), 'time'],
    [towerOld.label('Old: 98 lines'), 'code'],
    [towerNew.label('New: 798 lines'), 'code'],
  ];
  const showLearning = (t) => {
    const seen = t > at(24.5) && t < at(35);
    towers.style.visibility = seen ? 'visible' : 'hidden';
    if (!seen) return;
    eye.style.perspectiveOrigin = `${540 + 150 * Math.sin((t - at(24.5)) * 0.6)}px 1000px`;
    for (const [part, high] of [
      [towerOld, level.old],
      [towerNew, level.neu],
    ]) {
      const h = 26 + high;
      for (const face of [part.left, part.right, part.front]) {
        face.style.height = `${h}px`;
        face.style.top = `${-h}px`;
      }
      part.top.style.top = `${-h}px`;
      part.top.style.transform = 'rotateX(-90deg)';
      part.box.style.transform = `translateY(${(1 - level.show) * 700}px)`;
    }
    for (const [node, what] of labels) node.style.opacity = String(level[what]);
    // Both films ride on their towers; the point they shrink towards lies at 540, 1060.
    const ride = (high) => FLOOR - 26 - high - 860 * MINI - 1060;
    gsap.set(old, {
      x: -260 - (1 - level.show) * 700,
      y: ride(level.old),
      scale: MINI,
      borderRadius: 76,
    });
    const grow = level.show;
    gsap.set(screen, {
      x: 260 * grow,
      y: ride(level.neu) * grow,
      scale: 1 + (MINI - 1) * grow,
      borderRadius: 76 * Math.min(1, grow * 3),
    });
    frame.style.opacity = oldFrame.style.opacity = String(Math.min(1, grow * 4));
  };

  /* the prototypes: a row, one at a time while they are named, and a row again for the review */
  const shelf = { at: 1, in: 0, out: 0, turn: 0, row: 1, names: 0 };
  tl.to(shelf, { in: 1, duration: 1.2, ease: glide }, at(4.55))
    .to(shelf, { row: 0, at: 0, duration: 0.95, ease: glide }, at(7.45))
    .to(shelf, { names: 1, duration: 0.3 }, at(7.8))
    .to(shelf, { at: 1, duration: 0.85, ease: glide }, at(8.75))
    .to(shelf, { at: 2, duration: 0.85, ease: glide }, at(9.65))
    .to(shelf, { row: 1, duration: 0.9, ease: glide }, at(10.75))
    .to(shelf, { out: 1, duration: 0.7, ease: 'power2.in' }, at(15.45))
    .to(shelf, { row: 0, duration: 0.65, ease: glide }, at(15.45))
    .to(shelf, { turn: 1, duration: 0.45, ease: 'power2.in' }, at(16.0));

  /* the reviewer's pointer: over each one in turn, then the click */
  const hover = [0, 0, 0];
  const stops = [
    [11.45, 0],
    [12.55, 1],
    [13.65, 2],
  ];
  const pointer = { x: 1250, y: 1650, press: 0 };
  stops.forEach(([planned, i], n) => {
    const start = at(planned);
    tl.to(pointer, { x: 250 + i * 340, y: 1140, duration: 0.6, ease: glide }, start);
    tl.to(hover, { [i]: 1, duration: 0.45, ease: soft }, start + 0.2);
    if (n < 2) tl.to(hover, { [i]: 0, duration: 0.45, ease: soft }, start + 1.2);
  });
  tl.to(pointer, { press: 1, duration: 0.12, ease: 'power2.in' }, at(15.15))
    .to(pointer, { press: 0, duration: 0.25, ease: 'power2.out' }, at(15.27))
    .to(pointer, { x: 1300, y: 1750, duration: 0.6, ease: 'power2.in' }, at(15.5));
  const looks = [
    ['three', 'Three.js'],
    ['p5', 'p5.js'],
    ['gsap', 'GSAP'],
  ].map(([id, name], i) => {
    const holder = el(world, 'left:0;top:20px;width:0;height:0;transform-style:preserve-3d');
    const body = slab(holder, 556, 976, 34, P.foam, { radius: 44 });
    const canvas = document.createElement('canvas');
    canvas.width = 540;
    canvas.height = 960;
    canvas.style.cssText = 'position:absolute;left:8px;top:8px;border-radius:36px';
    body.lastElementChild.append(canvas);
    const label = el(
      holder,
      `left:-200px;width:400px;top:430px;text-align:center;transform:translateZ(60px)`,
      `<span style="display:inline-block;padding:10px 34px;border-radius:999px;background:${P.sun};color:${P.abyss};font:800 60px/1.15 ${DISPLAY}">${name}</span>`,
    );
    const c = canvas.getContext('2d');
    return (t) => {
      const seen = t > at(4.5) && t < at(16.5);
      holder.style.visibility = seen ? 'visible' : 'hidden';
      if (!seen) return;
      const list = clips[id];
      c.drawImage(list[Math.floor(clamp((t - at(4.5)) * 30, 0, list.length - 1))], 0, 0);
      const p = i - shelf.at;
      const last = i === 2;
      const away = last ? 0 : shelf.out;
      const row = shelf.row;
      const mix = (one, many) => one + (many - one) * row;
      gsap.set(holder, {
        x: mix(p * 455, (i - 1) * 340) - away * (row > 0.5 ? 300 : 900),
        y: (1 - shelf.in) * (1500 + i * 160) + away * 1500,
        z: mix(-Math.min(2, Math.abs(p)) * 380, 0) - (1 - shelf.in) * 900 + hover[i] * 40 * row,
        scale: mix(1, 0.58 + hover[i] * 0.07),
        rotationX: (1 - shelf.in) * -70,
        rotationY: mix(clamp(-p, -1.4, 1.4) * 38, 0) + (last ? shelf.turn * 90 : 0),
        rotationZ: away * (i ? 14 : -14),
      });
      const near = smooth(0.55, 0.95, Math.max(0, 1 - Math.abs(p)));
      label.style.opacity = String(mix(near, 1) * shelf.names * (1 - shelf.turn));
    };
  });

  const ring = el(
    root,
    `left:-90px;top:-90px;width:180px;height:180px;box-sizing:border-box;border:14px solid ${P.sun};border-radius:50%`,
  );
  gsap.set(ring, { x: 930, y: 1140, scale: 0, opacity: 0 });
  tl.set(ring, { opacity: 1 }, at(15.25)).to(
    ring,
    { scale: 3, opacity: 0, duration: 0.7, ease: 'power2.out' },
    at(15.25),
  );
  const hand = el(
    root,
    'left:0;top:0;width:130px;height:160px;transform-origin:0 0',
    `<svg viewBox="0 0 26 32" width="130" height="160"><path d="M2 2v23l6-5.4 4.2 9.4 4.4-2-4.2-9.2 8.4-.5z" fill="${P.foam}" stroke="${P.abyss}" stroke-width="2" stroke-linejoin="round"/></svg>`,
  );

  const words = document.createElement('canvas');
  words.width = W;
  words.height = H;
  words.style.cssText = 'position:absolute;left:0;top:0';
  root.append(words);
  const c = words.getContext('2d');

  /** The old look moves only 30 times per second, as it did when it was made. */
  const showOld = (t) => {
    const [from, i, starts, depth, Act] = OLD.findLast(([start]) => t >= at(start)) ?? OLD[0];
    const { start, end, scene } = episode005.shots[i];
    setClock(Math.floor((starts + t - at(from)) * 30 + 1e-6) / 30);
    flushSync(() =>
      oldLook.render(
        <>
          <Ocean depth={depth} />
          <Act props={scene.props} durationInFrames={(end - start) * 30} />
        </>,
      ),
    );
  };

  return (t) => {
    tl.seek(t, false);
    const back = t > seconds - 1.3;
    const learning = t > at(24.5) && t < at(35);
    const oldSeen = t < at(5.5) || back || learning;
    if (t >= at(35)) {
      gsap.set(old, { x: 0, y: 0, scale: 1, borderRadius: 0 });
      gsap.set(screen, { x: 0, y: 0, scale: 1, borderRadius: 0 });
      frame.style.opacity = oldFrame.style.opacity = '0';
    }
    showLearning(t);
    old.style.visibility = oldSeen ? 'visible' : 'hidden';
    line.style.visibility = back ? 'visible' : 'hidden';
    line.style.transform = `translateX(${wipe.x}px)`;
    screen.style.clipPath = back ? `inset(0 0 0 ${clamp(wipe.x, 0, W)}px)` : 'none';
    if (oldSeen) showOld(back ? t - seconds : learning ? (t - at(24.5)) % 3.6 : t);
    if (t > at(16.4)) newLook(4.85 + t - at(16.4) + 3.6 * smooth(at(24.9), at(34.4), t)); // a little faster while small, so it comes back to a full picture
    if ((t > at(3.2) && t < at(18)) || learning) {
      setClock(t);
      flushSync(() => sea.render(<Ocean depth={0.55} scroll={t * 30} />));
    }
    for (const look of looks) look(t);
    hand.style.visibility = t > at(11.4) && t < at(16.2) ? 'visible' : 'hidden';
    hand.style.transform = `translate(${pointer.x}px,${pointer.y}px) scale(${1 - pointer.press * 0.2})`;
    c.clearRect(0, 0, W, H);
    headlines(c, t, HEADS);
  };
}
