/**
 * Film 014 "One Comment. Four Programs.": YAGNI, told with our own design of 2026-12-29.
 * Sources: episodes/014-one-comment-four-programs/script.md.
 */
import captions from '../../episodes/014-one-comment-four-programs/work/captions.json';
import plan from '../../episodes/014-one-comment-four-programs/work/plan.json';
import {
  address,
  el,
  FONTS,
  gsap,
  head,
  inside,
  P,
  REPO,
  remark,
  slab,
  soft,
  stage,
  TAU,
  text,
} from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';
const NAMES = ['Collector', 'Writer', 'Dashboard', 'Poster'];

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { captions, opening: 1.55, shift: (s) => s[4] + 1.4 });
  const { s, L, cue, group, go, put, robot, human, rings } = f;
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

  /* 1: a diver with one small comment, and four machines come down on him. The last line ends in the picture just before that. */
  const HOOK: [number, number][] = [
    [-1, s[1] + 0.5],
    [s[9] - 0.5, L + 1],
  ];
  /* Everything hangs in one rig, so the picture can start close and pull back while the pile grows. */
  const rig = group(...HOOK);
  const CLOSE = { x: 0, y: -40, scale: 1.3 };
  const FAR = { x: 0, y: 112, scale: 0.8 };
  gsap.set(rig, CLOSE);
  const HIGH = [380, 175, -30, -235];
  const LANDS = [0.24, 0.56, 0.86, 1.14];
  const START = [-250, -900, -1250, -1600];
  const all = NAMES.map((name, i) => machine(rig, name, 0, START[i], 900, 200));
  const one = inside(rig, 0, 0, 190);
  slab(one, 250, 150, 30, P.foam, {
    radius: 50,
    side: P.shallow,
    front: `<svg viewBox="0 0 250 150" width="250" height="150"><path d="M125 122 C60 82 62 34 96 32 C112 31 122 42 125 52 C128 42 138 31 154 32 C188 34 190 82 125 122 Z" fill="${P.coral}"/></svg>`,
  });
  const HOLD = { x: 205, y: 150, z: 190, rotationZ: 6, scale: 1, scaleY: 1 };
  gsap.set(one, HOLD);
  const STAND = { x: -60, y: 130, z: 120, scale: 1, tilt: 0, armFront: 100, armBack: 30 };
  const me = human({ ...STAND, kick: 0.2, mood: 'happy' }, HOOK, { parent: rig });
  const bot = robot(
    { x: 0, y: -2100, z: 60, scale: 0.95, armFront: 150, armBack: 150, kick: 0.3, mood: 'happy' },
    HOOK,
    { parent: rig },
  );
  /* The first one flattens him; only the helmet and a hand look out from under the pile. */
  put(me, LANDS[0] - 0.06, { mood: 'strain' });
  go(
    me,
    LANDS[0] - 0.06,
    { x: 515, y: 400, z: -40, tilt: 84, scale: 1, armFront: 150, armBack: 20, kick: 0.9 },
    0.12,
    'power3.out',
  );
  go(
    one,
    LANDS[0] - 0.04,
    { x: -500, y: 425, z: -40, rotationZ: -24, scale: 0.9 },
    0.3,
    'power3.out',
  );
  all.forEach((node, i) => {
    const at = LANDS[i];
    const drop = i ? 0.26 : at;
    put(node, 0, { rotationZ: i % 2 ? 5 : -5 });
    go(node, at - drop, { y: HIGH[i], rotationZ: i % 2 ? 1.6 : -1.6 }, drop, 'power2.in');
    f.quake(at, i ? 24 : 44);
    for (const below of all.slice(0, i + 1)) {
      go(below, at, { scaleY: 0.86 }, 0.05, 'power2.out');
      go(below, at + 0.05, { scaleY: 1 }, 0.16, 'back.out(3)');
    }
    for (const armFront of [165, 125])
      go(me, at + (armFront > 150 ? 0 : 0.12), { armFront }, 0.12, soft);
  });
  go(rig, LANDS[0] + 0.05, FAR, LANDS[3] - LANDS[0] + 0.15, 'power2.out');
  rings(LANDS[0], { y: 420, z: 200, size: 7 });
  go(bot, 1.2, { y: -590 }, 0.28, 'power2.in');
  go(bot, 1.48, { y: -560 }, 0.06, 'power2.out');
  go(bot, 1.54, { y: -580 }, 0.2, soft);
  const four = cue(0, 'four');
  all.forEach((node, i) => {
    go(node, four + i * 0.13, { z: 130 }, 0.12, 'power2.out');
    go(node, four + i * 0.13 + 0.14, { z: 40 }, 0.3, soft);
  });
  go(rig, s[1] - 0.4, { x: -1700 }, 0.45, 'power2.in');
  /* Back to the quiet moment before the first one lands. */
  const back = s[9] - 0.5;
  put(rig, back, { ...CLOSE, x: 2000 });
  all.forEach((node, i) => {
    put(node, back, { y: START[i], rotationZ: i % 2 ? 5 : -5 });
  });
  put(one, back, HOLD);
  put(me, back, { ...STAND, kick: 0.2, mood: 'happy' });
  put(bot, back, { y: -2100 });
  go(rig, back + 0.05, { x: 0 }, 0.42, 'power3.out');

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
  card(s[5], s[6], cue(5, 'What do') - 0.1, cue(5, 'And what') - 0.1);
  card(s[8], s[9], s[8] - 0.1, s[8] + 0.15);

  /* 2: what we wanted: one comment, one empty reply */
  const WISH: [number, number] = [s[1] - 0.4, s[2] + 0.4];
  const card2 = (y, front, color, late, h = 230) => {
    const box = group(WISH);
    slab(box, 960, h, 44, color, { radius: 60, side: P.shallow, front });
    gsap.set(box, { x: 1600, y, z: 60 });
    go(box, s[1] - 0.2 + late, { x: 0 }, 0.5, 'power3.out');
    go(box, s[2] - 0.4, { x: -1600 }, 0.45, 'power2.in');
    return box;
  };
  card2(-270, remark('@viewer', 'How long did it take?', P.kelp), P.foam, 0);
  const field = card2(20, text(60, 72, 66, 'Your reply', { css: 'opacity:.45' }), P.shallow, 0.12);
  const cursor = el(field, `left:-430px;top:-52px;width:10px;height:104px;background:${P.abyss}`);
  gsap.set(cursor, { z: 30 });
  f.extras.push((t) => {
    cursor.style.opacity = t % 0.9 < 0.5 ? '1' : '0';
  });
  const asking = human(
    {
      x: 1500,
      y: 400,
      z: 160,
      scale: 1,
      armFront: 60,
      armBack: 40,
      kick: 0.4,
      flip: true,
      mood: 'calm',
    },
    [WISH],
  );
  go(asking, s[1] - 0.1, { x: 300 }, 0.5, 'power3.out');
  const help = cue(1, 'help');
  go(asking, help, { armFront: 150 }, 0.35, 'power2.out');
  put(asking, help, { mood: 'happy' });
  go(asking, s[2] - 0.4, { x: 1500 }, 0.45, 'power2.in');

  /* 5: the one comment next to all of that */
  go(tiny, cue(4, "that's") - 0.1, { scale: 1.5, x: 230, y: 465 }, 0.35, 'back.out(1.8)');
  rings(cue(4, "that's"), { x: 230, y: 465, z: 290, size: 4 });

  /* 6: somebody says stop before the two questions come */
  const first = cue(5, 'What do') - 0.2;
  const STOP: [number, number] = [s[5] - 0.4, first + 0.5];
  const wait = group(STOP);
  slab(wait, 640, 300, 50, P.sun, {
    radius: 70,
    side: P.rust,
    front: text(0, 40, 170, 'Wait.', { css: middle }),
  });
  gsap.set(wait, { x: -120, y: -190, z: 90, scale: 0, rotationZ: -8 });
  go(wait, s[5] + 0.05, { scale: 1, rotationZ: -4 }, 0.35, 'back.out(1.7)');
  rings(s[5] + 0.15, { x: -120, y: -190, z: 80, size: 6 });
  const stops = human(
    {
      x: 1500,
      y: 260,
      z: 160,
      scale: 1.5,
      armFront: 150,
      armBack: 40,
      kick: 0.4,
      flip: true,
      mood: 'calm',
    },
    [STOP],
  );
  go(stops, s[5] - 0.25, { x: 180 }, 0.45, 'power3.out');
  const other = cue(5, 'two other');
  go(stops, other, { armFront: 95 }, 0.3, soft);
  go(wait, first - 0.05, { x: -1700 }, 0.4, 'power2.in');
  go(stops, first - 0.05, { x: 1600 }, 0.4, 'power2.in');

  /* 7: the plan sinks, the page we already had stays and gets repaired */
  const GONE: [number, number] = [s[6] - 0.4, s[6] + 2.4];
  const old = group(GONE);
  gsap.set(old, { x: 1600, y: 40, z: 0 });
  [...NAMES, 'Database', 'Timer'].forEach(
    (name, i) =>
      void machine(
        old,
        name,
        i % 2 ? 225 : -225,
        -300 + Math.floor(i / 2) * 220,
        420,
        200,
        i > 3 ? P.sun : P.orange,
      ),
  );
  go(old, s[6] - 0.25, { x: 0 }, 0.4, 'power3.out');
  const gone = cue(6, 'gone');
  go(old, gone - 0.1, { y: 1900, rotationZ: 14 }, 0.8, 'power2.in');
  const PAGE: [number, number] = [gone, s[7] + 0.4];
  const page = group(PAGE);
  slab(page, 960, 820, 50, P.foam, {
    side: P.shallow,
    front: `${head(P.abyss, 120, '')}${text(44, 24, 58, 'Our dashboard', { color: P.foam })}<div style="position:absolute;left:0;top:130px;width:960px;height:200px">${remark('@viewer', 'How long did it take?', P.kelp)}</div><div style="position:absolute;left:40px;right:40px;top:350px;height:190px;border-radius:40px;background:${P.shallow}66"></div>${text(84, 402, 64, 'About nine hours.')}`,
  });
  gsap.set(page, { y: -1700, z: 40 });
  go(page, gone + 0.35, { y: 60 }, 0.6, 'power3.out');
  const broken = inside(page, 210, 285, 50);
  slab(broken, 440, 170, 50, P.shallow, {
    radius: 85,
    side: P.deep,
    front: text(0, 28, 92, 'Send', { css: `${middle};opacity:.5` }),
  });
  gsap.set(broken, { rotationZ: 11 });
  const fixed = inside(page, 210, 285, 54);
  slab(fixed, 440, 170, 56, P.sun, {
    radius: 85,
    side: P.rust,
    front: text(0, 28, 92, 'Send', { css: middle }),
  });
  gsap.set(fixed, { scale: 0 });
  const repair = cue(6, 'repaired');
  go(broken, repair, { rotationZ: 0 }, 0.3, 'back.out(2)');
  go(fixed, repair + 0.25, { scale: 1 }, 0.3, 'back.out(1.8)');
  rings(repair + 0.35, { x: 210, y: 345, z: 150, size: 6 });
  const smith = robot(
    { x: -1500, y: 420, z: 240, scale: 0.95, armFront: 60, armBack: 40, kick: 0.3, mood: 'calm' },
    [PAGE],
  );
  go(smith, repair - 1, { x: -330 }, 0.5, 'power3.out');
  go(smith, repair, { armFront: 5 }, 0.25, 'power2.out');
  put(smith, repair + 0.4, { mood: 'happy' });
  go(page, s[7] - 0.4, { x: -1600 }, 0.45, 'power2.in');
  go(smith, s[7] - 0.4, { x: -2000 }, 0.45, 'power2.in');

  /* 8: five letters, five words */
  const NAME: [number, number] = [s[7] - 0.4, s[8] + 0.4];
  ['You', "aren't", 'gonna', 'need', 'it.'].forEach((word, i) => {
    const row = group(NAME);
    const y = -340 + i * 185;
    slab(row, 800, 160, 44, P.foam, {
      radius: 44,
      side: P.shallow,
      front: `<div style="position:absolute;left:0;top:0;width:170px;height:160px;background:${P.sun}"></div>${text(0, 8, 118, word[0].toUpperCase(), { css: 'width:170px;text-align:center' })}${text(215, 18, 100, word)}`,
    });
    gsap.set(row, { x: i % 2 ? 1600 : -1600, y, z: 40 });
    go(row, s[7] - 0.15 + i * 0.09, { x: -60 }, 0.5, 'power3.out');
    const said = cue(7, 'you aren') + i * 0.2;
    go(row, said, { x: -30, z: 120 }, 0.12, 'power2.out');
    go(row, said + 0.14, { x: -60, z: 40 }, 0.35, soft);
    go(row, s[8] - 0.4, { x: -1700 }, 0.45, 'power2.in');
  });
  address(f, s[8], s[9], REPO);
  return f.pose;
}
