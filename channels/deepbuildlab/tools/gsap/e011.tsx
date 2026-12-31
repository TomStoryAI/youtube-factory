/**
 * Film 011 "Our AI Was Boring. So We Made It A Cat.": the same comment, two answers, and the only difference is a short text that says who the
 * bot is. Every answer in the picture comes from work/persona-test.json.
 */
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import captions from '../../episodes/011-one-bot-three-personas/work/captions.json';
import plan from '../../episodes/011-one-bot-three-personas/work/plan.json';
import { DISPLAY, el, FONTS, gsap, P, slab, soft, stage, text } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

/** What the robot wears. It hangs on the same pose and the same breathing as the robot itself; every part has its own size from 0 to 1. */
const Outfit = ({ p }) => {
  const bob = Math.sin(useCurrentFrame() / 11) * 7;
  const { scale, tilt, flip } = p;
  const grown = (k, x, y) =>
    `translate(${x} ${y}) scale(${Math.max(0.001, k ?? 0)}) translate(${-x} ${-y})`;
  const line = { fill: 'none', stroke: P.abyss, strokeWidth: 10, strokeLinecap: 'round' } as const;
  return (
    <g transform={`translate(0 ${bob}) scale(${flip ? -scale : scale} ${scale}) rotate(${tilt})`}>
      <g transform={grown(p.ears, 0, -30)} opacity={p.ears > 0.02 ? 1 : 0}>
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path
              d="M 48 -52 L 128 -168 Q 140 -178 143 -160 L 146 0 Q 110 -50 48 -52 Z"
              fill={P.orange}
              stroke={P.rust}
              strokeWidth={8}
              strokeLinejoin="round"
            />
            <path d="M 88 -58 L 122 -124 L 125 -36 Z" fill={P.coral} />
            <path
              d="M 122 74 L 196 60 M 122 98 L 198 104"
              {...line}
              stroke={P.foam}
              strokeWidth={9}
            />
          </g>
        ))}
      </g>
      <g transform={grown(p.glasses, 13, 46)} opacity={p.glasses > 0.02 ? 1 : 0}>
        {[-28, 54].map((x) => (
          <circle key={x} cx={x} cy={46} r={38} {...line} stroke={P.sun} />
        ))}
        <path d="M 8 42 Q 13 34 18 42" {...line} stroke={P.sun} />
      </g>
    </g>
  );
};
const dressed = { extra: (p) => <Outfit p={p} /> };

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { captions, shift: (s) => s[4] + 1.2 });
  const { s, L, cue, group, go, put, robot, rings, extras } = f;
  /** A card that belongs to somebody. */
  const card = (
    spans: [number, number][],
    who,
    words: string[],
    color: string,
    { w = 960, h = 230, size = 62 } = {},
  ) => {
    const box = group(...spans);
    slab(box, w, h, 46, color, {
      side: color === P.foam ? P.shallow : color,
      front: `${text(44, 24, 36, who, { css: 'opacity:.7' })}${text(44, 78, size, words.join('<br>'))}`,
    });
    return box;
  };
  const GREY = '#B9CBCB';
  const plain = { ears: 0, glasses: 0 };

  /* 1: a bored bot with its polite answer; then the ears come out. The last line ends in this first picture. */
  const HOOK: [number, number][] = [
    [-1, s[1] + 0.5],
    [s[8] - 0.5, L + 1],
  ];
  const START = { x: 0, y: 20, z: 60, scale: 1.8, tilt: 0, armFront: 15, armBack: 10, kick: 0 };
  const hero = robot({ ...START, ...plain, mood: 'calm' }, HOOK, dressed);
  const polite = card(HOOK, 'Our AI answers', ['Thank you, really glad', 'you enjoyed it!'], GREY, {
    h: 270,
    size: 74,
  });
  gsap.set(polite, { y: 385, z: 210 });
  const cat = cue(0, 'we made');
  // its other polite answers from the test, shortened, pile up until the cat has enough
  const PILE: [string[], number, number, number][] = [
    [['Thank you for', 'sharing that!'], 0.35, 4, -40],
    [['Thanks for', 'the feedback!'], cue(0, 'comments'), -5, 30],
    [['Thanks for', 'watching!'], cue(0, 'boring'), 3, -10],
  ];
  PILE.forEach(([words, t, turn, x], i) => {
    const more = card([[t - 0.3, s[1] + 0.3]], 'Our AI answers', words, GREY, { h: 270, size: 74 });
    gsap.set(more, { x: x + (i % 2 ? -900 : 900), y: 1200, z: 270 + i * 60, rotationZ: turn * 5 });
    go(more, t - 0.25, { x, y: 385 - (i + 1) * 14, rotationZ: turn }, 0.27, 'power3.in');
    go(hero, t + 0.02, { y: START.y + 16, tilt: turn * 2 }, 0.08, 'power2.out');
    go(hero, t + 0.1, { y: START.y }, 0.25, soft);
    go(
      more,
      cat,
      { x: i % 2 ? -1300 : 1300, y: 300 - i * 500, rotationZ: turn * 14 },
      0.5,
      'power2.in',
    );
  });
  go(hero, cat - 0.25, { y: 60, scale: 1.65, tilt: 0 }, 0.23, 'power2.in');
  go(hero, cat, { ears: 1, y: 40, scale: 1.8 }, 0.4, 'back.out(2.5)');
  put(hero, cat, { mood: 'happy' });
  go(hero, cat, { armFront: 160, armBack: 120 }, 0.3, 'power3.out');
  rings(cat, { y: -20, z: 40, size: 7 });
  go(polite, cat, { x: 900, y: 1300, rotationZ: 50 }, 0.6, 'power2.in');
  go(hero, s[1] - 0.35, { y: 1700 }, 0.45, 'power2.in');

  /* 2 to 4: one comment, the answer before and the answer now stay below each other */
  const ASK = ['Finally something good', 'on my feed'];
  const first: [number, number] = [s[1] - 0.4, s[4] + 0.4];
  const ask = card([first], 'A viewer writes', ASK, P.foam, { h: 260, size: 74 });
  gsap.set(ask, { y: -1500, z: 80 });
  go(ask, s[1] - 0.2, { y: -200 }, 0.6);
  go(ask, cue(1, 'finally'), { z: 170 }, 0.15, 'power2.out');
  go(ask, cue(1, 'finally') + 0.17, { z: 80 }, 0.4, soft);
  go(ask, s[2] - 0.35, { y: -265 }, 0.5);
  const listens = robot(
    {
      x: 0,
      y: 1700,
      z: 60,
      scale: 1.15,
      armFront: 25,
      armBack: 15,
      kick: 0,
      mood: 'calm',
      ...plain,
    },
    [[s[1] - 0.3, s[2] + 0.3]],
    dressed,
  );
  go(listens, s[1], { y: 330 }, 0.6);
  go(listens, s[2] - 0.35, { y: 1700 }, 0.35, 'power2.in');
  const answer = (at, y, who, words, color, wear, mood, high) => {
    const box = card([[at - 0.4, s[4] + 0.4]], who, words, color, { w: 720, h: high, size: 60 });
    gsap.set(box, { x: 1300, y, z: 80 });
    go(box, at, { x: 120 }, 0.5);
    go(box, s[4] - 0.35, { x: 1400 }, 0.4, 'power2.in');
    const who2 = robot(
      {
        x: -1300,
        y: y - 15,
        z: 130,
        scale: 0.62,
        armFront: 85,
        armBack: 20,
        kick: 0,
        mood,
        ...plain,
        ...wear,
      },
      [[at - 0.4, s[4] + 0.4]],
      dressed,
    );
    go(who2, at - 0.05, { x: -385 }, 0.5);
    go(who2, s[4] - 0.35, { x: -1400 }, 0.4, 'power2.in');
    return { box, who: who2 };
  };
  answer(
    s[2] - 0.05,
    25,
    'Before',
    ['Thank you, really', 'glad you enjoyed it!'],
    GREY,
    {},
    'calm',
    240,
  );
  const now = answer(
    s[3] - 0.05,
    350,
    'Now',
    ['Obviously, the feed', 'was waiting for', 'me to arrive.'],
    P.sun,
    { ears: 1 },
    'happy',
    300,
  );
  const wow = cue(3, 'obviously');
  rings(wow, { x: 120, y: 350, z: 60, size: 6 });
  go(now.box, wow, { z: 180 }, 0.15, 'power2.out');
  go(now.box, wow + 0.17, { z: 80 }, 0.4, soft);
  go(now.who, wow, { armFront: 155, tilt: -7 }, 0.25, 'power2.out');
  go(now.who, wow + 0.6, { armFront: 85, tilt: 0 }, 0.5, soft);
  go(ask, s[4] - 0.35, { y: -1500 }, 0.4, 'power2.in');

  /* 5: the paper, written before our eyes */
  const SHEET = 'The cat is the boss\nand takes itself far\ntoo seriously.';
  const sheet = group([s[4] - 0.4, s[5] + 0.4]);
  slab(sheet, 940, 520, 36, P.foam, {
    side: P.shallow,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:110px;background:${P.abyss}"></div>${text(44, 26, 48, 'Who it is', { color: P.sun })}<div class="type" style="position:absolute;left:44px;top:156px;font:800 84px/1.22 ${DISPLAY};color:${P.abyss};white-space:pre"></div>`,
  });
  gsap.set(sheet, { y: 1600, z: 60, rotationX: 40 });
  go(sheet, s[4] - 0.2, { y: 190, rotationX: 0 }, 0.6);
  const typed = sheet.querySelector('.type');
  const from = s[4] + 0.25;
  const until = s[5] - 0.75;
  extras.push((t) => {
    typed.textContent = SHEET.slice(
      0,
      Math.round(SHEET.length * Math.min(1, Math.max(0, (t - from) / (until - from)))),
    );
  });
  const model = robot(
    {
      x: 250,
      y: -1500,
      z: 60,
      scale: 0.85,
      armFront: 60,
      armBack: 40,
      kick: 0,
      mood: 'happy',
      ...plain,
      ears: 1,
    },
    [[s[4] - 0.4, s[5] + 0.3]],
    dressed,
  );
  go(model, s[4] - 0.1, { y: -290 }, 0.6);
  go(model, s[5] - 0.35, { y: -1600 }, 0.4, 'power2.in');
  go(sheet, s[5] - 0.35, { y: 1600 }, 0.4, 'power2.in');

  /* 6: paper and comment go in, an answer comes out */
  const IN: [number, number] = [s[5] - 0.3, s[6] + 0.4];
  const reader = robot(
    {
      x: 0,
      y: 1500,
      z: 60,
      scale: 1.25,
      armFront: 60,
      armBack: 60,
      kick: 0,
      mood: 'calm',
      ...plain,
      ears: 1,
    },
    [IN],
    dressed,
  );
  go(reader, s[5] - 0.1, { y: 150 }, 0.6);
  const note = group(IN);
  slab(note, 420, 250, 30, P.foam, {
    side: P.shallow,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:76px;background:${P.abyss}"></div>${text(28, 16, 38, 'The persona', { color: P.sun })}${text(28, 100, 48, 'The cat is<br>the boss.')}`,
  });
  gsap.set(note, { x: -1200, y: -250, z: 200 });
  const viewer = card(
    [IN],
    'A viewer writes',
    ['Watching this at', 'work, my boss is', 'behind me'],
    P.shallow,
    { w: 480, h: 280, size: 50 },
  );
  gsap.set(viewer, { x: 1200, y: -250, z: 200 });
  go(note, s[5] + 0.1, { x: -270 }, 0.5);
  go(viewer, cue(5, 'The AI') - 0.5, { x: 250 }, 0.5);
  const eats = cue(5, 'reads') + 0.1;
  go(note, eats, { x: 0, y: 150, scale: 0.05, rotationZ: 30 }, 0.45, 'power2.in');
  go(viewer, eats + 0.25, { x: 0, y: 150, scale: 0.05, rotationZ: -30 }, 0.45, 'power2.in');
  put(note, eats + 0.45, { opacity: 0 });
  put(viewer, eats + 0.7, { opacity: 0 });
  put(reader, eats + 0.7, { mood: 'happy' });
  go(reader, eats + 0.7, { scale: 1.4, y: -90 }, 0.14, 'power2.out');
  go(reader, eats + 0.86, { scale: 1.25 }, 0.4, soft);
  rings(eats + 0.7, { y: 0, z: 40, size: 5 });
  const tells = card(
    [[eats, s[6] + 0.4]],
    'The cat',
    ["Tell your boss it's research,", 'and the cat has officially', 'approved this break.'],
    P.sun,
    { h: 330, size: 66 },
  );
  gsap.set(tells, { y: 0, z: 100, scale: 0 });
  go(tells, eats + 0.75, { y: 335, z: 200, scale: 1 }, 0.45, 'back.out(1.5)');
  go(tells, s[6] - 0.35, { y: 1600 }, 0.4, 'power2.in');
  go(reader, s[6] - 0.35, { y: -1700 }, 0.4, 'power2.in');

  /* 7: the first comment again, another text, another character */
  const DEV: [number, number] = [s[6] - 0.4, s[7] + 0.4];
  const again2 = card([DEV], 'The first comment again', ASK, P.foam, { h: 240, size: 64 });
  gsap.set(again2, { y: -1500, z: 60 });
  go(again2, s[6] - 0.15, { y: -280 }, 0.55);
  const dev = robot(
    {
      x: -1300,
      y: 80,
      z: 130,
      scale: 1.0,
      armFront: 60,
      armBack: 30,
      kick: 0,
      mood: 'happy',
      ...plain,
      ears: 1,
    },
    [DEV],
    dressed,
  );
  go(dev, s[6] - 0.15, { x: -330 }, 0.55);
  const text2 = group([s[6] - 0.3, s[7] + 0.4]);
  slab(text2, 560, 260, 30, P.foam, {
    side: P.shallow,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:76px;background:${P.abyss}"></div>${text(28, 16, 38, 'Who it is', { color: P.sun })}${text(28, 104, 54, 'A developer.<br>Direct, calm.')}`,
  });
  gsap.set(text2, { x: 1300, y: 20, z: 90 });
  const turns = cue(6, 'developer');
  go(text2, turns - 0.45, { x: 205 }, 0.45);
  go(dev, turns - 0.12, { scale: 0.88 }, 0.12, 'power2.in');
  put(dev, turns, { ears: 0, glasses: 1, mood: 'calm' });
  go(dev, turns, { scale: 1 }, 0.4, 'back.out(3)');
  rings(turns, { x: -330, y: 130, z: 60, size: 4 });
  const calm = card(
    [[turns, s[7] + 0.4]],
    'The developer',
    ['Thanks, glad it was', 'worth your time.'],
    P.shallow,
    { h: 250, size: 64 },
  );
  gsap.set(calm, { y: 1500, z: 180 });
  go(calm, cue(6, 'Change') - 0.45, { y: 375 }, 0.5);
  go(dev, cue(6, 'Change'), { armFront: 110 }, 0.3);
  for (const [thing, x] of [
    [again2, -1500],
    [dev, -1700],
    [text2, 1500],
    [calm, 1500],
  ] as const)
    go(thing, s[7] - 0.35, { x }, 0.4, 'power2.in');

  /* 8: the four things, large and still, for a screenshot */
  const list = group([s[7] - 0.4, s[8] + 0.2]);
  slab(list, 960, 800, 60, P.foam, { side: P.shallow });
  gsap.set(list, { y: 1700, z: 40, rotationX: 40 });
  go(list, s[7] - 0.2, { y: 85, rotationX: 0 }, 0.65);
  go(list, s[8] - 0.45, { y: 1700 }, 0.4, 'power2.in');
  const THINGS = [
    ['Who it is', 'The cat is the boss.', cue(7, 'who it')],
    ['How it talks', 'Funny. One short sentence.', cue(7, 'how it')],
    ['What it knows', 'Our films are made with AI.', cue(7, 'what it')],
    ['When to stay quiet', 'Not sure? A human answers.', cue(7, 'when to')],
  ] as const;
  THINGS.forEach(([what, like, t], i) => {
    const y = -288 + i * 192;
    const row = el(list, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    slab(row, 900, 178, 24, P.sun, {
      radius: 28,
      front: `<div style="position:absolute;left:30px;top:29px;width:120px;height:120px;border-radius:50%;background:${P.abyss}"></div>${text(30, 38, 80, String(i + 1), { color: P.sun, css: 'width:120px;text-align:center' })}${text(180, 22, 74, what)}${text(180, 112, 44, like, { css: 'opacity:.75' })}`,
    });
    gsap.set(row, { x: 1400, y, z: 44 });
    go(row, s[7] + 0.3 + i * 0.3, { x: 0 }, 0.45);
    go(row, t, { z: 130 }, 0.14, 'power2.out');
    go(row, t + 0.4, { z: 44 }, 0.35, soft);
  });
  const back = s[8] - 0.4;
  put(hero, back, { ...START, ...plain, y: -1600, mood: 'calm' });
  go(hero, back + 0.1, { y: START.y }, 0.85, 'power3.out');
  put(polite, back, { x: 0, y: 1600, rotationZ: 0 });
  go(polite, back + 0.15, { y: 385 }, 0.85, 'power3.out');
  return f.pose;
}
