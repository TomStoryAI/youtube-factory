/**
 * Film 014 "One Comment. Four Programs.": YAGNI, told with our own design of 2026-12-29. Draft for G1: only the opening (line 1),
 * the growing plan (3, 4) and the two questions (6, 9) are drawn. Sources: episodes/014-one-comment-four-programs/script.md.
 */
import plan from '../../episodes/014-one-comment-four-programs/work/plan.json';
import { el, FONTS, gsap, P, remark, slab, soft, stage, TAU, text } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';
const NAMES = ['Collector', 'Writer', 'Dashboard', 'Poster'];

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[4] + 1.4 });
  const { s, L, cue, group, go, put, robot, human, rings } = f;
  const inside = (box, x, y, z = 34) => {
    const node = el(box, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    gsap.set(node, { x, y, z });
    return node;
  };
  /** One program of the plan: a heavy block with a turning wheel. */
  const machine = (box, name, x, y, w = 480, h = 250, color: string = P.orange) => {
    const node = inside(box, x, y, 40);
    slab(node, w, h, 90, color, {
      radius: 34,
      side: P.rust,
      front: text(0, h - (h < 230 ? 84 : 100), h < 230 ? 60 : 66, name, { css: middle }),
    });
    const wheel = el(
      node,
      'left:-60px;top:-60px;width:120px;height:120px',
      `<svg viewBox="-60 -60 120 120" width="120" height="120"><g fill="${P.abyss}">${[0, 45, 90, 135].map((a) => `<rect x="-58" y="-13" width="116" height="26" rx="6" transform="rotate(${a})"/>`).join('')}<circle r="40"/></g><circle r="17" fill="${P.sun}"/></svg>`,
    );
    f.extras.push((t) => {
      wheel.style.transform = `translate3d(0,${-h / 2 + (h < 230 ? 64 : 88)}px,50px) scale(${h < 230 ? 0.72 : 1}) rotate(${((t / L) * TAU * 16 * 57.3).toFixed(1)}deg)`;
    });
    return node;
  };

  /* 1: one small comment, and four machines come down on it. The last line ends in this first picture. */
  const HOOK: [number, number][] = [
    [-1, s[1] + 0.5],
    [s[9] - 0.5, L + 1],
  ];
  const big = group(...HOOK);
  const spots = [
    [-262, -350],
    [262, -350],
    [-262, -75],
    [262, -75],
  ];
  const all = NAMES.map((name, i) => machine(big, name, spots[i][0], spots[i][1]));
  const four = cue(0, 'four');
  all.forEach((node, i) => {
    put(node, 0, { y: spots[i][1] - (i < 2 ? 0 : 40), rotationZ: i % 2 ? 2 : -2 });
    go(node, 0.02 + i * 0.12, { y: spots[i][1], rotationZ: 0 }, 0.35, 'power3.in');
    go(node, four + i * 0.11, { z: 130 }, 0.12, 'power2.out');
    go(node, four + i * 0.11 + 0.13, { z: 40 }, 0.3, soft);
  });
  rings(0.75, { y: -60, z: 120, size: 6 });
  const one = group(...HOOK);
  slab(one, 700, 184, 36, P.foam, {
    radius: 60,
    side: P.shallow,
    front: remark('@viewer', 'How long did it take?', P.kelp).replace(
      '84px;font:800 58px',
      '84px;font:800 50px',
    ),
  });
  gsap.set(one, { x: 20, y: 175, z: 150 });
  const me = human(
    {
      x: 360,
      y: 450,
      z: 220,
      scale: 0.95,
      tilt: 6,
      armFront: 140,
      armBack: 140,
      kick: 0.4,
      flip: true,
      mood: 'strain',
    },
    HOOK,
  );
  const bot = robot(
    { x: -340, y: 430, z: 220, scale: 1.05, armFront: 120, armBack: 120, kick: 0.3, mood: 'happy' },
    HOOK,
  );
  for (const thing of [big, one]) {
    go(thing, s[1] - 0.4, { x: -1600 }, 0.45, 'power2.in');
    go(thing, s[9] - 0.4, { x: thing === one ? 20 : 0 }, 0.4, 'power3.out');
  }
  go(me, s[1] - 0.4, { x: 1500 }, 0.45, 'power2.in');
  go(bot, s[1] - 0.4, { x: -1500 }, 0.45, 'power2.in');
  go(me, s[9] - 0.4, { x: 360 }, 0.4, 'power3.out');
  go(bot, s[9] - 0.4, { x: -340 }, 0.4, 'power3.out');

  /* 3 and 4: database, timer, and a container around everything */
  const PLAN: [number, number] = [s[2] - 0.4, s[5] + 0.4];
  const pile = group(PLAN);
  gsap.set(pile, { x: 1600, y: -60, z: 0 });
  go(pile, s[2] - 0.3, { x: 0 }, 0.5);
  NAMES.forEach((name, i) => {
    machine(pile, name, i % 2 ? 225 : -225, i < 2 ? -300 : -80, 420, 200);
  });
  const more = [
    machine(pile, 'Database', -225, 140, 420, 200, P.sun),
    machine(pile, 'Timer', 225, 140, 420, 200, P.sun),
  ];
  [cue(2, 'database'), cue(2, 'timer')].forEach((at, i) => {
    gsap.set(more[i], { y: 1500 });
    go(more[i], at - 0.2, { y: 140 }, 0.4, 'power3.out');
    rings(at + 0.15, { x: i ? 225 : -225, y: 80, z: 120, size: 4 });
  });
  const docker = inside(pile, 0, -80, 130);
  el(
    docker,
    `left:-490px;top:-360px;width:980px;height:760px;box-sizing:border-box;border:26px solid ${P.foam};border-radius:50px;background:repeating-linear-gradient(90deg, ${P.shallow}66 0 34px, ${P.shallow}26 34px 68px)`,
  );
  const tag = inside(docker, 0, 385, 30);
  slab(tag, 420, 130, 40, P.foam, {
    radius: 40,
    side: P.shallow,
    front: text(0, 18, 80, 'Docker', { css: middle }),
  });
  const yes = cue(3, 'yes');
  gsap.set(docker, { y: -1900 });
  go(docker, yes - 0.35, { y: -80 }, 0.4, 'power3.in');
  rings(yes + 0.05, { y: 200, z: 160, size: 7, color: P.foam });
  const proud = robot(
    {
      x: -400,
      y: 1500,
      z: 300,
      scale: 0.95,
      armFront: 120,
      armBack: 120,
      kick: 0.2,
      mood: 'happy',
    },
    [PLAN],
  );
  go(proud, s[2], { y: 440 }, 0.5);
  const tiny = group(PLAN);
  slab(tiny, 300, 110, 30, P.foam, {
    radius: 40,
    side: P.shallow,
    front: text(0, 24, 46, '1 comment', { css: middle }),
  });
  gsap.set(tiny, { x: 320, y: 1500, z: 300 });
  go(tiny, s[2] + 0.1, { y: 470 }, 0.5);
  go(pile, s[5] - 0.4, { x: -1700 }, 0.45, 'power2.in');
  go(tiny, s[5] - 0.4, { x: -1700 }, 0.45, 'power2.in');
  go(proud, s[5] - 0.4, { y: 1600 }, 0.45, 'power2.in');

  /* 6 and 9: the two questions, large enough for a screenshot */
  const card = (from, to, first, second) => {
    const box = group([from - 0.4, to + 0.4]);
    gsap.set(box, { y: -20 });
    const ask = (n, y, h, lines, at) => {
      const node = inside(box, 0, y, 40);
      slab(node, 1040, h, 50, P.foam, {
        side: P.shallow,
        front: `<div style="position:absolute;left:36px;top:${h / 2 - 62}px;width:124px;height:124px;border-radius:50%;background:${P.sun}"></div>${text(36, h / 2 - 54, 88, n, { css: 'width:124px;text-align:center' })}${lines.map((line, i) => text(200, (h - lines.length * 100) / 2 + i * 100, 80, line)).join('')}`,
      });
      gsap.set(node, { x: 1600 });
      go(node, at, { x: 0 }, 0.5, 'power3.out');
      go(node, to - 0.4, { x: -1600 }, 0.45, 'power2.in');
    };
    ask('1', -230, 330, ['What do we', 'already have?'], first);
    ask('2', 170, 410, ['What is the easiest', 'version that is', 'still safe?'], second);
  };
  card(s[5], s[6], cue(5, 'What do') - 0.2, cue(5, 'And what') - 0.1);
  card(s[8], s[9], s[8] - 0.1, s[8] + 0.15);
  return f.pose;
}
