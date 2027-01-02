/**
 * The stage of the factory stories (films 007 to 011): water, divers, a turning world of solid slabs, headlines.
 * All moments hang on the starts of the spoken lines. Before the voice exists they come from the plan, afterwards
 * from episode.json, so a film follows the recording without any change.
 */
import { setClock } from '@youtube-factory/pipeline/animation/gsap/clock';
import { gsap } from 'gsap';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Diver } from '../../src/render/scenes/story/Diver';
import { Robot } from '../../src/render/scenes/story/Robot';
import { PALETTE as P } from '../../src/render/theme';
import {
  DISPLAY,
  draftCaption,
  el,
  FONTS,
  glide,
  H,
  headlines,
  MONO,
  slab,
  smooth,
  soft,
  W,
} from './kit';

export { DISPLAY, el, FONTS, glide, gsap, H, MONO, P, slab, smooth, soft, W };
export const TAU = Math.PI * 2;
/** The timeline starts earlier than the film, so everything stands ready at 0. */
const PRE = 10;
export const REPO = 'github.com/TomStoryAI/youtube-factory';

/** The same row of random numbers in every run. */
export const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const img = (src, css = '') =>
  `<img src="${src}" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;${css}">`;
export const text = (x, y, size, words, { color = P.abyss, font = DISPLAY, css = '' } = {}) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;font:${font === MONO ? 700 : 800} ${size}px/1.2 ${font};color:${color};white-space:nowrap;${css}">${words}</div>`;
export const head = (color, high, words, right = '') =>
  `<div style="position:absolute;inset:0 0 auto 0;height:${high}px;background:${color}"></div>${text(44, high / 2 - 38, 60, words)}${text(0, high / 2 - 26, 40, right, { font: MONO, css: 'left:auto;right:44px' })}`;
export const tick = (size, color = P.foam) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="display:block"><path d="M5 12.5l4.6 4.7L19 7.4" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** A viewer's comment as on YouTube, invented on purpose: no real viewer is ever shown. */
export const remark = (name, words, color: string = P.lagoon) =>
  `<div style="position:absolute;left:40px;top:40px;width:104px;height:104px;border-radius:50%;background:${color}"></div>${text(40, 60, 54, name[1].toUpperCase(), { color: P.foam, css: 'width:104px;text-align:center' })}${text(176, 34, 36, name, { css: 'opacity:.6' })}${text(176, 84, 58, words)}`;

export function stage(
  root,
  plan,
  episode,
  {
    shift,
    second = undefined,
    captions = undefined,
    opening = undefined,
    bare = [],
  }: {
    shift: (s: number[]) => number;
    second?: (cue) => Record<number, number>;
    /** The recorded words; without them a cue is a guess. */
    captions?: { tokens: { startMs: number }[] }[];
    /** The film starts with an event: the first headline waits until this moment, and the last line has none. */
    opening?: number;
    /** Lines without a headline, because the picture itself carries the words. */
    bare?: number[];
  },
) {
  const L = plan.targetDuration;
  const spoken = plan.shots;
  const s = episode
    ? episode.shots.filter((x) => !x.loopBack).map((x) => x.start)
    : spoken.map((_, i) => spoken.slice(0, i).reduce((sum, x) => sum + x.durationHint, 0));
  const end = (i) => s[i + 1] ?? L;
  const heard = captions?.flatMap((page) => page.tokens);
  const count = (words: string) => words.split(' ').length;
  const before = (i) => spoken.slice(0, i).reduce((sum, x) => sum + count(x.scriptLine), 0);
  /** The moment a word of line i is spoken, else guessed from its place in the line. */
  const cue = (i, word) => {
    const line = spoken[i].scriptLine;
    const place = line.indexOf(word);
    if (place < 0) throw new Error(`"${word}" is not in line ${i + 1}`);
    if (heard) return heard[before(i) + count(line.slice(0, place)) - 1].startMs / 1000;
    return s[i] + (place / line.length) * (end(i) - s[i]);
  };

  root.style.background = `linear-gradient(180deg, ${P.lagoon}, ${P.reef} 48%, ${P.deep})`;
  const rand = seeded(3);
  const tl = gsap.timeline({ paused: true });
  const full = `left:0;top:0;width:${W}px;height:${H}px;`;
  const deeper = el(
    root,
    `${full}background:linear-gradient(180deg, ${P.reef}, ${P.deep} 55%, ${P.abyss});opacity:0`,
  );
  const drift = [];
  for (let i = 0; i < 4; i++) {
    const ray = el(
      root,
      `left:${60 + i * 290}px;top:-60px;width:200px;height:1700px;transform-origin:50% 0;clip-path:polygon(0 0,55% 0,100% 100%,20% 100%);background:linear-gradient(180deg, ${P.foam}, transparent);opacity:${i % 2 ? 0.1 : 0.17}`,
    );
    drift.push((t) => {
      const k = Math.sin((t / L) * TAU * 4 + i * 1.3);
      ray.style.transform = `rotate(${-6.2 + k * 2.7}deg) scaleX(${1.65 + k * 0.15})`;
    });
  }
  for (const [y, dark, way] of [
    [1600, 50, 60],
    [1700, 70, 130],
    [1800, 92, 240],
  ]) {
    let d = `M0 420 L0 ${60 + rand() * 60}`;
    let last = 80;
    for (let i = 1; i <= 11; i++) {
      const n = rand() * 95;
      d += ` C${i * 180 - 90} ${last}, ${i * 180 - 90} ${n}, ${i * 180} ${n}`;
      last = n;
    }
    const bed = el(
      root,
      `left:-20px;top:${y - 95}px;width:1980px;height:420px`,
      `<svg width="1980" height="420"><path d="${d} L1980 420 Z" style="fill:color-mix(in srgb, ${P.deep} ${100 - dark}%, ${P.abyss})"/></svg>`,
    );
    drift.push((t) => {
      bed.style.transform = `translateX(${-way * 1.5 * (1 - Math.cos((t / L) * TAU))}px)`;
    });
  }
  for (let i = 0; i < 20; i++) {
    const r = 5 + rand() * 17;
    const x = rand() * W;
    const y0 = rand();
    const v = (Math.round(1.6 + rand() * 3) * (H + 120)) / L;
    const w = (TAU * Math.round(7 + rand() * 5)) / L;
    const dom = el(
      root,
      `width:${r * 2}px;height:${r * 2}px;box-sizing:border-box;border-radius:50%;left:0;top:0;background:${P.foam}1a;border:3px solid ${P.foam}6b`,
    );
    drift.push((t) => {
      const y = H + 60 - ((y0 * (H + 120) + t * v) % (H + 120));
      dom.style.transform = `translate(${x + 14 * Math.sin(t * w + i)}px, ${y}px)`;
    });
  }

  const behind = el(root, full);
  const eye = el(root, `${full}perspective:2100px;perspective-origin:540px 960px`);
  const before3d = el(root, full);
  // Below pixel 1560 and at the right edge the apps lay their own text and buttons over the film.
  const sway = el(eye, 'left:540px;top:960px;width:0;height:0;transform-style:preserve-3d');
  const world = el(sway, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  drift.push((t) => {
    sway.style.transform = `rotateY(${4.5 * Math.sin((t / L) * TAU * 5)}deg) rotateX(${2 * Math.sin((t / L) * TAU * 3)}deg) scale3d(0.85, 0.85, 0.85)`;
  });
  tl.to(deeper, { opacity: 0.8, duration: L * 0.45, ease: soft }, PRE).to(
    deeper,
    { opacity: 0, duration: L * 0.35, ease: soft },
    PRE + L * 0.65,
  );

  const windows = [];
  /** Outside its windows (pairs of moments) a thing is not drawn at all. */
  const seen = (node, ...spans) => {
    windows.push([node, spans]);
    return node;
  };
  /** An empty place in the world for a slab. */
  const group = (...spans) =>
    seen(el(world, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d'), ...spans);
  /** Soft move of one thing at the moment t. */
  const go = (what, t, to, duration = 1, ease: gsap.EaseString | gsap.EaseFunction = glide) =>
    tl.to(what, { duration, ease, ...to }, PRE + t);
  const put = (what, t, to) => tl.set(what, to, PRE + t);

  const divers = [];
  /** A diver lives flat in the world; its pose is a plain object that the timeline moves. */
  const diver = (
    pose,
    spans,
    { suit = P.orange, extra = undefined, parent = world, figure: Figure = Diver } = {},
  ) => {
    const box = seen(
      el(parent, 'left:-400px;top:-400px;width:800px;height:800px;pointer-events:none'),
      ...spans,
    );
    const page = createRoot(box);
    const p = {
      ...{ x: 0, y: 0, z: 80, scale: 0.8, tilt: 0, armFront: 40, armBack: 20, kick: 0.4 },
      ...{ mood: 'calm', flip: false },
      ...pose,
    };
    divers.push(() => {
      if (box.style.visibility === 'hidden') return;
      box.style.transform = `translate3d(${p.x}px,${p.y}px,${p.z}px)`;
      const { scale, tilt, armFront, armBack, kick, mood, flip } = p;
      flushSync(() =>
        page.render(
          <svg viewBox="-400 -400 800 800" width="800" height="800" overflow="visible" aria-hidden>
            <Figure {...{ scale, tilt, armFront, armBack, kick, mood, flip, suit }} x={0} y={0} />
            {extra?.(p)}
          </svg>,
        ),
      );
    });
    return p;
  };
  /** Since film 010: the robot is the agent, the diver in white is the human. */
  const robot = (pose, spans, more = {}) => diver(pose, spans, { figure: Robot, ...more });
  const human = (pose, spans, more = {}) => diver(pose, spans, { suit: P.foam, ...more });
  /** Rings that run outwards, for a landing or a sound. */
  const rings = (t, { x = 0, y = 0, z = 60, color = P.sun, count = 3, size = 4 } = {}) => {
    for (let i = 0; i < count; i++) {
      const ring = seen(
        el(
          world,
          `width:300px;height:300px;left:-150px;top:-150px;border-radius:50%;border:8px solid ${color};box-sizing:border-box`,
        ),
        [t, t + 2.2],
      );
      gsap.set(ring, { x, y, z, scale: 0.2, opacity: 0 });
      put(ring, t + i * 0.13, { opacity: 0.9 });
      go(ring, t + i * 0.13, { scale: size, opacity: 0 }, 1.4, 'power3.out');
    }
  };

  /** A flat picture over the whole screen, behind the world or in front of it. */
  const layer = (spans, html, css = '', front = true) =>
    seen(el(front ? before3d : behind, `${full}${css}`, html), ...spans);
  /** The whole world jumps for a moment: something heavy has landed. */
  const quake = (t, by = 26) => {
    for (const [late, y, long] of [
      [0, by, 0.04],
      [0.04, -by * 0.55, 0.07],
      [0.11, by * 0.25, 0.07],
      [0.18, 0, 0.1],
    ])
      go(world, t + late, { y }, long, 'sine.inOut');
  };

  const words = document.createElement('canvas');
  words.width = W;
  words.height = H;
  words.style.cssText = 'position:absolute;left:0;top:0';
  root.append(words);
  const c = words.getContext('2d');
  const late = second?.(cue) ?? {};
  // The last headline has to stand still before the film starts over.
  const last = Math.min(s[spoken.length - 1] + 0.02, L - 0.85);
  const titled = opening === undefined ? spoken : spoken.slice(0, -1);
  const all = titled.map((x, i) => ({
    from: i === 0 ? (opening ?? -3) : i === spoken.length - 1 ? last : s[i] + 0.02,
    to: i === spoken.length - 1 ? L + 9 : Math.min(end(i), last) - 0.42,
    lines: x.scene.props.lines,
    source: x.scene.props.source,
    second: late[i],
  }));
  const heads = all.filter((_, i) => !bare.includes(i));
  /** Caption pages of at most 22 characters, only while there is no voice. */
  const pages = episode
    ? []
    : spoken.flatMap((x, i) => {
        const list = [];
        let from = 0;
        let page = '';
        const all = x.scriptLine.split(' ');
        const done = all.join(' ').length;
        let at = 0;
        const close = () => {
          const span = end(i) - s[i];
          list.push({
            text: page,
            from: s[i] + (from / done) * span,
            to: s[i] + (at / done) * span,
          });
          from = at;
          page = '';
        };
        for (const word of all) {
          if (page && `${page} ${word}`.length > 22) close();
          page = page ? `${page} ${word}` : word;
          at += word.length + 1;
          if (/[.?:]$/.test(word)) close();
        }
        if (page) close();
        return list;
      });

  const extras = [];
  const pose = (t) => {
    for (const [node, spans] of windows) {
      const on = spans.some(([a, b]) => t >= a && t <= b);
      node.style.visibility = on ? 'visible' : 'hidden';
      node.style.display = on ? '' : 'none';
    }
    tl.seek(PRE + t, false);
    for (const move of drift) move(t);
    // Breathing and blinking run into the start of the film; the change happens while no diver is seen.
    setClock(t > shift(s) ? t - L : t);
    for (const draw of divers) draw();
    for (const extra of extras) extra(t);
    c.clearRect(0, 0, W, H);
    headlines(c, t, heads);
    const page = t > 0 && pages.find((x) => t >= x.from && t < x.to);
    if (page) draftCaption(c, page.text);
  };
  return {
    L,
    s,
    end,
    cue,
    tl,
    world,
    seen,
    group,
    go,
    put,
    diver,
    robot,
    human,
    rings,
    layer,
    quake,
    extras,
    pose,
  };
}

/** An empty place inside a slab or a group. */
export const inside = (box, x, y, z = 34) => {
  const node = el(box, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  gsap.set(node, { x, y, z });
  return node;
};
/** The address of the code, low in the picture. */
export function address({ group, go }, from, to, words) {
  const link = group([from - 0.1, to + 0.2]);
  slab(link, 960, 84, 30, P.abyss, {
    radius: 42,
    front: text(0, 18, 38, words, {
      font: MONO,
      color: P.sun,
      css: 'left:0;right:0;text-align:center',
    }),
  });
  gsap.set(link, { y: 1300, z: 60 });
  go(link, from + 0.15, { y: 517 }, 0.6);
  go(link, to - 0.5, { y: 1300 }, 0.45, 'power2.in');
}
/** The rule to copy, large and still for a screenshot; lines three and four stand on yellow. */
export function ruleCard(
  f,
  from,
  to,
  lines: string[],
  words,
  { size = 124, color = P.abyss as string } = {},
) {
  const { group, go, robot, put } = f;
  const card = group([from - 0.4, to + 0.2]);
  slab(card, 960, 640, 60, P.foam, {
    side: P.shallow,
    front: lines
      .map((line, i) =>
        i < 2
          ? text(64, 44 + i * 138, size, line)
          : `<div style="position:absolute;left:44px;top:${50 + i * 138}px;height:134px;border-radius:18px;background:${P.sun};padding:0 20px;font:800 ${size}px/126px ${DISPLAY};color:${i === 3 ? color : P.abyss};white-space:nowrap">${line}</div>`,
      )
      .join(''),
  });
  gsap.set(card, { y: 1700, z: 60, rotationX: 40 });
  go(card, from - 0.15, { y: 105, rotationX: 0 }, 0.7);
  go(card, to - 0.45, { y: 1700 }, 0.4, 'power2.in');
  const proud = robot({ x: 300, y: 1300, z: 70, scale: 0.7, armFront: 60, armBack: 40, kick: 0 }, [
    [from - 0.3, to + 0.1],
  ]);
  go(proud, from - 0.05, { y: -430 }, 0.75);
  put(proud, from + 1, { mood: 'happy' });
  go(proud, from + 1, { armFront: 165, armBack: 165 }, 0.35, 'power2.out');
  go(proud, to - 0.45, { y: -1700 }, 0.4, 'power2.in');
  address(f, from, to, words);
}
