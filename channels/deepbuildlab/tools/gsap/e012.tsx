/**
 * Film 012 "This Button Posts In Your Name.": a bad website slips a note to the little helper on your own computer, and the helper takes it for yours.
 * Tried on 2026-12-31 from a public page in a normal Chrome against our own unfixed bot, with a fake account. Nobody was attacked.
 */
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import captions from '../../episodes/012-win-a-prize/work/captions.json';
import plan from '../../episodes/012-win-a-prize/work/plan.json';
import { DISPLAY, el, FONTS, gsap, MONO, P, slab, soft, stage, text } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';
const SITE = 'win.example';

/** The deputy's hat and star; they hang on the robot's own pose and breathing. */
const Deputy = ({ p }) => {
  const bob = Math.sin(useCurrentFrame() / 11) * 7;
  const star = Array.from({ length: 10 }, (_, i) => {
    const far = i % 2 ? 21 : 48;
    return `${(Math.sin((i * Math.PI) / 5) * far).toFixed(1)},${(-Math.cos((i * Math.PI) / 5) * far).toFixed(1)}`;
  }).join(' ');
  return (
    <g transform={`translate(0 ${bob}) scale(${p.scale}) rotate(${p.tilt})`}>
      <g
        transform={`translate(0 ${-52 - (1 - p.hat) * 160}) rotate(-5)`}
        opacity={Math.min(1, p.hat * 2)}
      >
        <path
          d="M -84 -14 Q -90 -66 -46 -66 Q -18 -66 0 -56 Q 18 -66 46 -66 Q 90 -66 84 -14 Z"
          fill={P.rust}
          stroke={P.abyss}
          strokeWidth={9}
          strokeLinejoin="round"
        />
        <rect x={-86} y={-36} width={172} height={22} fill={P.abyss} />
        <path
          d="M -188 -26 Q -176 14 0 14 Q 176 14 188 -26 Q 130 -6 0 -6 Q -130 -6 -188 -26 Z"
          fill={P.rust}
          stroke={P.abyss}
          strokeWidth={9}
          strokeLinejoin="round"
        />
      </g>
      <g transform={`translate(-92 158) scale(${Math.max(0.001, p.badge)})`}>
        <polygon
          points={star}
          fill={P.sun}
          stroke={P.abyss}
          strokeWidth={8}
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
};

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { captions, shift: (s) => s[4] + 1.4 });
  const { s, L, cue, group, go, put, robot, human, rings } = f;
  const inside = (box, x, y, z = 34) => {
    const node = el(box, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    gsap.set(node, { x, y, z });
    return node;
  };
  const label = (box, x, y, w, h, words, color, size, ink: string = P.foam, z = 34) => {
    const node = inside(box, x, y, z);
    slab(node, w, h, 28, color, {
      radius: h / 2.6,
      front: text(0, h / 2 - size * 0.62, size, words, { color: ink, css: middle }),
    });
    return node;
  };
  const insultCard = (spans: [number, number][], who) => {
    const box = group(...spans);
    slab(box, 940, 300, 50, P.coral, {
      front: `${text(46, 26, 42, who, { color: P.foam, css: 'opacity:.9' })}${text(46, 92, 90, 'Your video', { color: P.foam })}${text(46, 182, 90, 'is terrible.', { color: P.foam })}`,
    });
    return box;
  };

  /* 1: one press, and the insult carries your name. The last line ends in this first picture. */
  const HOOK: [number, number][] = [
    [-1, s[1] + 0.5],
    [s[10] - 0.5, L + 1],
  ];
  const START = {
    x: 330,
    y: 330,
    z: 260,
    scale: 1.05,
    tilt: -8,
    armFront: 125,
    armBack: 40,
    kick: 0.5,
  };
  const shop = group(...HOOK);
  slab(shop, 980, 600, 50, P.foam, {
    side: P.shallow,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:100px;background:${P.abyss}"></div>${[
      P.coral,
      P.sun,
      P.kelp,
    ]
      .map(
        (color, i) =>
          `<div style="position:absolute;left:${34 + i * 42}px;top:36px;width:28px;height:28px;border-radius:50%;background:${color}"></div>`,
      )
      .join(
        '',
      )}<div style="position:absolute;left:176px;right:30px;top:20px;height:60px;border-radius:30px;background:${P.deep};padding:0 28px;font:700 36px/58px ${MONO};color:${P.foam}">${SITE}</div>`,
  });
  gsap.set(shop, { y: -130, z: 40 });
  const button = inside(shop, 0, 45, 70);
  slab(button, 800, 270, 80, P.sun, {
    radius: 135,
    side: P.rust,
    front: text(0, 58, 122, 'Win a prize', { css: middle }),
  });
  const me = human({ ...START, flip: true, mood: 'happy' }, HOOK);
  const press = 1.05;
  go(me, 0, { x: 300, y: 270, armFront: 140 }, press - 0.2, soft);
  go(me, press - 0.2, { y: 215, armFront: 100 }, 0.2, 'power2.in');
  go(button, press, { z: 14 }, 0.07, 'power1.in');
  go(button, press + 0.1, { z: 70 }, 0.3, 'back.out(3)');
  rings(press, { y: -80, z: 170, size: 6 });
  const insult = insultCard([[press, s[1] + 0.5]], 'Posted by: YOU');
  gsap.set(insult, { y: -80, z: 100, scale: 0, rotationZ: -14 });
  const lands = Math.min(cue(0, 'But') + 0.1, press + 1.4);
  go(insult, press + 0.1, { scale: 0.4, y: -430 }, 0.4, 'power2.out');
  go(insult, lands - 0.1, { scale: 1, y: 345, z: 230, rotationZ: -2 }, 0.36, 'power3.in');
  rings(lands + 0.26, { y: 345, z: 200, size: 6, color: P.coral });
  go(me, lands + 0.1, { x: 350, y: 290, armFront: 150, armBack: 150 }, 0.4, 'power3.out');
  put(me, lands + 0.25, { mood: 'strain' });
  const name = cue(0, 'insult');
  go(insult, name, { scale: 1.07, rotationZ: 1 }, 0.14, 'power2.out');
  go(insult, name + 0.16, { scale: 1, rotationZ: -2 }, 0.45, soft);
  for (const thing of [shop, insult]) go(thing, s[1] - 0.4, { x: -1500 }, 0.45, 'power2.in');
  go(me, s[1] - 0.4, { x: 1500 }, 0.45, 'power2.in');

  /* 2: the helper on your computer writes a friendly comment */
  const HOME: [number, number][] = [[s[1] - 0.4, s[5] + 0.3]];
  const desk = group(...HOME);
  gsap.set(desk, { x: 1500, y: 180, z: 0 });
  go(desk, s[1] - 0.15, { x: 0 }, 0.7);
  const floor = inside(desk, 0, 340, 0);
  slab(floor, 980, 90, 260, P.abyss, {
    radius: 30,
    front: text(0, 14, 50, 'your computer', { color: P.sun, css: middle }),
  });
  const bot = robot(
    { x: 0, y: 40, z: 20, scale: 1.2, armFront: 70, armBack: 40, kick: 0, mood: 'happy' },
    HOME,
    { parent: desk },
  );
  const nice = inside(desk, 0, 60, 60);
  slab(nice, 700, 190, 34, P.kelp, {
    radius: 34,
    front: `${text(40, 22, 36, 'Your helper writes', { color: P.foam, css: 'opacity:.85' })}${text(40, 82, 62, 'Great video, thanks!', { color: P.foam })}`,
  });
  gsap.set(nice, { scale: 0 });
  const writes = cue(1, 'that writes') - 0.15;
  go(nice, writes, { scale: 1, y: -285 }, 0.45, 'back.out(1.6)');
  go(bot, writes, { armFront: 150 }, 0.25, 'power2.out');
  go(bot, writes + 0.5, { armFront: 70 }, 0.5, soft);
  go(bot, s[2] - 0.4, { scale: 0.95, y: 90 }, 0.4, soft);
  go(nice, s[2] - 0.4, { y: -1700 }, 0.4, 'power2.in');

  /* 3: the dome slams down; what comes from outside bounces off */
  const dome = inside(desk, 0, -1600, 120);
  el(
    dome,
    `left:-440px;top:-380px;width:880px;height:690px;box-sizing:border-box;border-radius:440px 440px 30px 30px;border:16px solid ${P.foam};background:linear-gradient(115deg, ${P.foam}55 0 12%, ${P.foam}18 12% 24%, ${P.foam}44 24% 30%, ${P.foam}12 30%)`,
  );
  const down = s[2] + 0.3;
  go(dome, down - 0.35, { y: 0 }, 0.35, 'power3.in');
  rings(down, { y: 480, z: 150, size: 6, color: P.foam });
  go(bot, down, { y: 105 }, 0.07);
  go(bot, down + 0.08, { y: 90 }, 0.35, 'back.out(3)');
  const outside = cue(2, 'Strangers');
  for (const [i, from, to] of [
    [0, -900, -395],
    [1, 900, 395],
    [2, -900, -405],
  ] as const) {
    const t = outside + 0.1 + i * 0.4;
    const stone = group([t - 0.5, t + 0.9]);
    slab(stone, 260, 110, 30, P.coral, {
      radius: 24,
      front: text(0, 26, 46, 'stranger', { color: P.foam, css: middle }),
    });
    gsap.set(stone, { x: from, y: -260, z: 130 });
    go(stone, t - 0.4, { x: to * 1.25, y: 40 + i * 40 }, 0.4, 'power2.in');
    go(stone, t, { x: from * 1.2, y: 620, rotationZ: from > 0 ? 200 : -200 }, 0.7, 'power1.out');
    go(dome, t, { x: from > 0 ? -12 : 12 }, 0.05);
    go(dome, t + 0.06, { x: 0 }, 0.35, 'elastic.out(1,0.35)');
    rings(t, { x: to, y: 180 + i * 30, z: 170, size: 2, count: 2, color: P.foam });
  }

  /* 4: the browser is on the same side of the glass, with the prize website in it */
  const window = inside(desk, 185, 800, 60);
  slab(window, 380, 400, 40, P.foam, {
    side: P.shallow,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:76px;background:${P.abyss}"></div>${text(26, 14, 40, 'your browser', { color: P.foam })}<div class="site" style="position:absolute;left:30px;right:30px;top:150px;height:110px;border-radius:55px;background:${P.sun};opacity:0">${text(0, 27, 50, 'Win a prize', { css: middle })}</div>`,
  });
  gsap.set(window, { opacity: 0 });
  put(window, s[3] - 0.2, { opacity: 1 });
  go(bot, s[3] - 0.15, { x: -215, scale: 0.8, y: 110 }, 0.5);
  go(window, s[3] - 0.05, { y: 60 }, 0.55, 'back.out(1.3)');
  put(bot, s[3] + 0.2, { mood: 'calm' });
  const site = window.querySelector('.site');
  const there = cue(3, 'in there');
  go(site, there, { opacity: 1 }, 0.25, soft);
  go(window, there, { z: 130 }, 0.16, 'power2.out');
  go(window, there + 0.18, { z: 60 }, 0.4, soft);

  /* 5: the website slips the helper a note */
  const note = inside(desk, 185, 130, 110);
  slab(note, 400, 200, 30, P.coral, {
    radius: 24,
    front: `${text(28, 22, 44, 'Post this:', { color: P.foam, css: 'opacity:.9' })}${text(28, 80, 46, 'Your video', { color: P.foam })}${text(28, 130, 46, 'is terrible.', { color: P.foam })}`,
  });
  gsap.set(note, { scale: 0 });
  const slips = cue(4, 'slip');
  go(note, slips - 0.3, { scale: 1, y: 110 }, 0.35, 'back.out(1.8)');
  go(note, slips + 0.4, { x: -215, y: -140, z: 150 }, 0.65);
  go(bot, slips + 0.7, { armFront: 100 }, 0.3);
  rings(slips + 1.05, { x: -215, y: 50, z: 200, size: 3 });
  const thinks = cue(4, 'the helper thinks');
  const thought = group([thinks - 0.1, s[5] + 0.3]);
  slab(thought, 560, 150, 34, P.kelp, {
    radius: 75,
    front: text(0, 38, 60, 'From you? Sure!', { color: P.foam, css: middle }),
  });
  gsap.set(thought, { x: 200, y: -235, z: 260, scale: 0 });
  put(bot, thinks, { mood: 'happy' });
  go(thought, thinks + 0.1, { scale: 1 }, 0.4, 'back.out(1.8)');
  go(bot, thinks + 0.1, { armFront: 160, tilt: -6 }, 0.3, 'power2.out');
  for (const thing of [desk, thought]) go(thing, s[5] - 0.4, { x: -1600 }, 0.45, 'power2.in');

  /* 6: our own test: the robot really brought it */
  const TEST: [number, number] = [s[5] - 0.4, s[6] + 0.4];
  const ours = robot(
    { x: 0, y: 1600, z: 60, scale: 1.25, armFront: 60, armBack: 60, kick: 0, mood: 'happy' },
    [TEST],
  );
  go(ours, s[5] - 0.1, { y: -90 }, 0.6);
  const click = label(
    group(TEST),
    0,
    0,
    560,
    170,
    'Win a prize',
    P.sun,
    82,
    P.abyss,
    0,
  ).parentElement;
  gsap.set(click, { y: 1500, z: 200 });
  go(click, s[5], { y: 330 }, 0.55);
  const clicked = cue(5, 'One click') + 0.15;
  go(click, clicked, { z: 130, scale: 0.94 }, 0.08);
  go(click, clicked + 0.1, { y: 1500 }, 0.45, 'power2.in');
  rings(clicked, { y: 330, z: 220, size: 5 });
  put(ours, clicked + 0.1, { mood: 'tricked' });
  const posted = Math.min(cue(5, 'posted'), clicked + 0.65);
  const real = insultCard([[posted - 0.4, s[6] + 0.4]], 'Posted by our bot');
  gsap.set(real, { y: 1500, z: 200 });
  go(real, posted - 0.3, { y: 330 }, 0.35, 'power3.out');
  go(ours, posted, { armFront: 150, armBack: 150 }, 0.3, 'power2.out');
  rings(posted + 0.05, { y: 330, z: 180, size: 6, color: P.coral });
  go(real, s[6] - 0.35, { y: 1600 }, 0.4, 'power2.in');
  go(ours, s[6] - 0.35, { y: -1700 }, 0.4, 'power2.in');

  /* 7: the concept: a deputy with your badge, and somebody else holds the strings */
  const NAMED: [number, number] = [s[6] - 0.4, s[7] + 0.4];
  const named = group(NAMED);
  gsap.set(named, { y: 1700, z: 0 });
  go(named, s[6] - 0.15, { y: 0 }, 0.6);
  const deputy = robot(
    {
      x: 0,
      y: -90,
      z: 60,
      scale: 1.35,
      armFront: 60,
      armBack: 60,
      kick: 0,
      mood: 'calm',
      badge: 0,
      hat: 0,
    },
    [NAMED],
    { parent: named, extra: (p) => <Deputy p={p} /> },
  );
  const title = cue(6, 'the confused');
  const attack = inside(named, 0, 375, 130);
  slab(attack, 960, 230, 40, P.foam, {
    radius: 34,
    front: `${text(0, 20, 124, 'CSRF', { css: middle })}${text(0, 162, 42, 'cross-site request forgery', { css: `${middle};opacity:.75` })}`,
  });
  gsap.set(attack, { scale: 0 });
  go(attack, cue(6, 'CSRF') - 0.15, { scale: 1 }, 0.4, 'back.out(1.7)');
  go(attack, title - 0.1, { scale: 0 }, 0.25, 'power2.in');
  go(deputy, title, { hat: 1 }, 0.4, 'back.out(2)');
  put(deputy, title + 0.3, { mood: 'tricked' });
  rings(title + 0.1, { y: -120, z: 40, size: 6 });
  const side = (x, words, small, color, ink, t) => {
    const box = inside(named, x, 375, 130);
    slab(box, 460, 230, 40, color, {
      radius: 34,
      front: `${text(0, 34, 36, small, { color: ink, css: `${middle};opacity:.8` })}${text(0, 92, 78, words, { color: ink, css: middle })}`,
    });
    gsap.set(box, { scale: 0 });
    go(box, t, { scale: 1 }, 0.4, 'back.out(1.7)');
    return box;
  };
  const power = cue(6, 'Your power');
  const orders = Math.min(cue(6, 'somebody'), power + 0.5);
  side(-245, 'You', 'Its power comes from', P.sun, P.abyss, power - 0.1);
  const badge = power + 0.1;
  go(deputy, badge, { badge: 1 }, 0.35, 'back.out(3)');
  const boss = side(245, 'A stranger', 'Its orders come from', P.coral, P.foam, orders - 0.1);
  for (let i = 0; i < 4; i++) {
    go(
      deputy,
      orders + 0.35 + i * 0.4,
      { tilt: i % 2 ? -9 : 9, armFront: i % 2 ? 60 : 150, armBack: i % 2 ? 150 : 60 },
      0.38,
      soft,
    );
    go(boss, orders + 0.35 + i * 0.4, { rotationZ: i % 2 ? -3 : 3 }, 0.38, soft);
  }
  go(named, s[7] - 0.35, { y: 1700 }, 0.4, 'power2.in');

  /* 8: the helper looks at the sender, which the browser has written */
  const ASKS: [number, number] = [s[7] - 0.4, s[9] + 0.3];
  const guard = robot(
    { x: -300, y: -1600, z: 90, scale: 0.85, armFront: 50, armBack: 30, kick: 0, mood: 'calm' },
    [ASKS],
  );
  go(guard, s[7] - 0.1, { y: -245 }, 0.6);
  const letter = group(ASKS);
  slab(letter, 960, 480, 40, P.paper, {
    side: P.paperDeep,
    front: `<svg width="960" height="480" style="position:absolute;left:0;top:0"><path d="M0 0 L480 190 L960 0" fill="none" stroke="${P.paperDeep}" stroke-width="12"/></svg>${text(50, 184, 52, 'Post this: "Your video is terrible."')}${text(50, 408, 38, 'The sender is written by your browser.', { css: 'opacity:.7' })}`,
  });
  gsap.set(letter, { x: 1600, y: 225, z: 60, rotationZ: 6 });
  go(letter, s[7] - 0.1, { x: 0, rotationZ: 0 }, 0.65);
  const who = label(
    group(ASKS),
    0,
    0,
    560,
    150,
    'Who sent this?',
    P.foam,
    72,
    P.abyss,
    0,
  ).parentElement;
  gsap.set(who, { x: 200, y: -235, z: 160, scale: 0 });
  const asks = cue(7, 'the helper asks');
  go(who, asks, { scale: 1 }, 0.4, 'back.out(1.7)');
  go(guard, asks, { armFront: 110 }, 0.3, 'power2.out');
  const sender = inside(letter, 0, 90, 600);
  slab(sender, 860, 124, 26, P.abyss, {
    radius: 24,
    front: text(34, 28, 60, `From: ${SITE}`, { color: P.sun }),
  });
  gsap.set(sender, { opacity: 0 });
  const seen = cue(7, 'who sent') + 0.25;
  put(sender, seen, { opacity: 1 });
  go(sender, seen, { z: 36 }, 0.25, 'power3.in');
  rings(seen + 0.25, { y: 315, z: 170, size: 5 });

  /* 9: no */
  const stop = inside(letter, 0, -10, 900);
  slab(stop, 620, 290, 40, P.coral, {
    radius: 44,
    front: text(0, 26, 190, 'No.', { color: P.foam, css: middle }),
  });
  gsap.set(stop, { opacity: 0, rotationZ: -8 });
  const no = cue(8, 'Then');
  put(stop, no - 0.12, { opacity: 1 });
  go(stop, no - 0.12, { z: 70 }, 0.2, 'power3.in');
  rings(no + 0.08, { y: 215, z: 220, size: 6, color: P.coral });
  go(letter, no + 0.08, { rotationZ: -3 }, 0.1, 'power2.out');
  put(guard, no, { mood: 'happy' });
  go(guard, no, { armFront: 160, armBack: 160 }, 0.25, 'power2.out');
  go(who, s[8] - 0.1, { scale: 0 }, 0.25, 'power2.in');
  go(letter, s[9] - 0.35, { x: -1600, rotationZ: -30 }, 0.45, 'power2.in');
  go(guard, s[9] - 0.35, { y: -1700 }, 0.4, 'power2.in');

  /* 10: the rule, large and still, for a screenshot */
  const rule = group([s[9] - 0.4, s[10] + 0.2]);
  const RULE = ["Don't trust", 'the place.', 'Check who', 'is asking.'];
  slab(rule, 960, 640, 60, P.foam, {
    side: P.shallow,
    front: RULE.map((words, i) =>
      i < 2
        ? text(64, 44 + i * 138, 124, words)
        : `<div style="position:absolute;left:44px;top:${50 + i * 138}px;height:134px;border-radius:18px;background:${P.sun};padding:0 20px;font:800 124px/126px ${DISPLAY};color:${P.abyss};white-space:nowrap">${words}</div>`,
    ).join(''),
  });
  gsap.set(rule, { y: 1700, z: 60, rotationX: 40 });
  go(rule, s[9] - 0.15, { y: 105, rotationX: 0 }, 0.7);
  go(rule, s[10] - 0.45, { y: 1700 }, 0.4, 'power2.in');
  const proud = robot({ x: 300, y: 1300, z: 70, scale: 0.7, armFront: 60, armBack: 40, kick: 0 }, [
    [s[9] - 0.3, s[10] + 0.1],
  ]);
  go(proud, s[9] - 0.05, { y: -430 }, 0.75);
  put(proud, cue(9, 'Check'), { mood: 'happy' });
  go(proud, cue(9, 'Check'), { armFront: 165, armBack: 165 }, 0.35, 'power2.out');
  go(proud, s[10] - 0.45, { y: -1700 }, 0.4, 'power2.in');
  const link = group([s[9] - 0.1, s[10]]);
  slab(link, 960, 84, 30, P.abyss, {
    radius: 42,
    front: text(0, 18, 38, 'github.com/TomStoryAI/comment-agent', {
      font: MONO,
      color: P.sun,
      css: middle,
    }),
  });
  gsap.set(link, { y: 1300, z: 60 });
  go(link, s[9] + 0.15, { y: 517 }, 0.6);
  go(link, s[10] - 0.5, { y: 1300 }, 0.45, 'power2.in');

  /* 11: back to the first picture */
  const again = s[10] - 0.4;
  put(shop, again, { x: 0, y: -1700 });
  put(me, again, { ...START, x: 1500, mood: 'happy' });
  go(shop, again, { y: -130 }, 0.8, 'power3.out');
  go(me, again + 0.1, { x: START.x }, 0.8, 'power3.out');
  return f.pose;
}
