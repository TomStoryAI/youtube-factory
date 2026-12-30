/**
 * Film 010 "Our AI Bot Answers Comments. It Can't Press Send.": first the button the robot must not reach, then one machine from top to bottom that never stops. Comments fall from
 * three platforms through four stations and go back up as replies. The camera flies into each station while it is explained.
 */
import plan from '../../episodes/010-2000-comments-for-less-than-a-dollar/work/plan.json';
import { el, FONTS, gsap, MONO, P, REPO, slab, soft, stage, text, tick } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';
const PLACES = [
  ['YouTube', -300, P.coral],
  ['TikTok', 0, P.abyss],
  ['Instagram', 300, P.orange],
] as const;
const TOP = -385;
const STATIONS = [
  ['Collect', 'code', -170, P.shallow],
  ['Write', 'AI', 20, P.sun],
  ['Check', 'code', 210, P.shallow],
  ['Send', 'human', 400, P.foam],
] as const;
/** Invented comments; the answer is the start of what the bot wrote for this question on 2026-12-30. */
const ASKED = ['How did you make this?', 'Which AI is this?', 'Love the little diver'];
const ANSWER = 'The animation is code\nwritten with Claude Code.';
const cross = (size) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="display:block"><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="${P.foam}" stroke-width="4" stroke-linecap="round"/></svg>`;
const mix = (a, b, k) => a + (b - a) * k;

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[3] + 1.6 });
  const { s, L, cue, group, go, put, robot, human, rings, extras } = f;
  const always: [number, number] = [-1, L + 1];

  /* the machine */
  const machine = group([s[1] - 0.9, s[7] + 0.2]);
  const HOME = { x: 0, y: 0, scale: 1, rotationY: 0 };
  const back = 440;
  const pipe = (d) =>
    `<path d="${d}" fill="none" stroke="${P.abyss}" stroke-width="64" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${P.reef}" stroke-width="44" stroke-linejoin="round"/>`;
  const routes = [
    ...PLACES.map(([, x]) => `M ${540 + x} ${600 + TOP} V 325 H 480 V 420`),
    'M 480 400 V 1000 H 980 V 128 H 240 V 200',
    'M 540 128 V 200',
    'M 840 128 V 200',
  ];
  el(
    machine,
    'left:-540px;top:-600px;width:1080px;height:1200px;transform:translateZ(-60px)',
    `<svg width="1080" height="1200">${routes.map(pipe).join('')}</svg>`,
  );
  const tiles = PLACES.map(([name, x, color]) => {
    const tile = el(machine, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    slab(tile, 280, 110, 44, color, {
      radius: 30,
      front: text(0, 29, 44, name, { color: P.foam, css: middle }),
    });
    gsap.set(tile, { x, y: TOP, z: 10 });
    return tile;
  });
  const stations = STATIONS.map(([name, kind, y, color], i) => {
    const place = el(machine, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    slab(place, 640, 130, 60, color, {
      radius: 34,
      side: color === P.foam ? P.shallow : color,
      front: `<div style="position:absolute;left:24px;top:21px;width:88px;height:88px;border-radius:50%;background:${P.abyss}"></div>${text(24, 31, 56, String(i + 1), { color: P.foam, css: 'width:88px;text-align:center' })}${text(140, 25, 66, name)}<div style="position:absolute;right:${kind === 'code' ? 34 : 170}px;top:35px;height:60px;border-radius:30px;background:${P.abyss};padding:0 24px;font:700 34px/60px ${MONO};color:${kind === 'AI' ? P.sun : P.foam}">${kind}</div>`,
    });
    gsap.set(place, { x: -60, y, z: 20 });
    return place;
  });
  const inside = { parent: machine };
  const writer = robot(
    { x: 180, y: STATIONS[1][2] - 14, z: 90, scale: 0.36, armFront: 110, kick: 0 },
    [always],
    inside,
  );
  const sender = human(
    { x: 180, y: STATIONS[3][2] - 34, z: 90, scale: 0.34, armFront: 80, kick: 0 },
    [always],
    inside,
  );

  /* comments on their way: white, then a yellow draft, then a green reply; every fifth draft is blocked */
  const N = 25;
  const ROUNDS = 5;
  const travel = Array.from({ length: N }, (_, i) => ({
    at: i / N,
    from: PLACES[i % 3][1],
    to: PLACES[(i * 2) % 3][1],
    bad: i % 5 === 2,
    y: 0,
    node: el(
      machine,
      `left:-31px;top:-20px;width:62px;height:40px;border-radius:14px 14px 14px 4px;box-sizing:border-box`,
      `<div style="position:absolute;left:12px;right:12px;top:11px;height:6px;border-radius:3px;background:${P.abyss};opacity:.45"></div><div style="position:absolute;left:12px;right:24px;top:23px;height:6px;border-radius:3px;background:${P.abyss};opacity:.45"></div>`,
    ),
  }));
  const along = (points: [number, number][]) => {
    const long = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    const all = long.reduce((a, b) => a + b, 0);
    return (k) => {
      let way = k * all;
      let i = 0;
      while (i < long.length - 1 && way > long[i]) {
        way -= long[i];
        i++;
      }
      const part = Math.min(1, way / long[i]);
      return [
        mix(points[i][0], points[i + 1][0], part),
        mix(points[i][1], points[i + 1][1], part),
        k * all,
      ];
    };
  };
  const paths = travel.map(({ from, to }) =>
    along([
      [from, TOP],
      [from, -275],
      [-60, -275],
      [-60, 400],
      [back, 400],
      [back, -472],
      [to, -472],
      [to, TOP],
    ]),
  );
  const downAt = travel.map(({ from }) => 110 + Math.abs(from + 60) + 275);
  extras.push((t) => {
    travel.forEach((one, i) => {
      const { at, bad, node } = one;
      const k = (((at + (t * ROUNDS) / L) % 1) + 1) % 1;
      const [x, y, way] = paths[i](k);
      one.y = y;
      const deep = way - downAt[i];
      const written = deep > STATIONS[1][2];
      const checked = deep > STATIONS[2][2];
      const fall = bad && checked ? (deep - STATIONS[2][2]) / 260 : 0;
      node.style.background =
        bad && checked ? P.coral : checked ? P.kelp : written ? P.sun : P.foam;
      node.style.opacity = String(Math.max(0, 1 - Math.max(0, fall - 0.6) * 2.5));
      node.style.transform =
        bad && checked
          ? `translate3d(${-60 - Math.min(1, fall * 2.2) * 400}px, ${STATIONS[2][2] + fall * fall * 420}px, ${fall < 0.2 ? -20 : 40}px) rotate(${-fall * 160}deg)`
          : `translate3d(${x}px, ${y}px, -20px)`;
    });
  });

  /* the camera */
  const fly = (t, to, duration = 1) => go(machine, t, to, duration);
  const near = (i) => ({ x: 82, y: -335 - STATIONS[i][2] * 1.36, scale: 1.36, rotationY: 0 });
  /** The panel below a station that shows what happens inside it. */
  const panel = (i, high = 520, color: string = P.foam) => {
    const box = group([s[i + 1] - 0.8, s[i + 2] + 0.7]);
    slab(box, 960, high, 50, color, {
      side: STATIONS[i][3] === P.foam ? P.shallow : STATIONS[i][3],
    });
    gsap.set(box, { y: 1500, z: 130, rotationX: 40 });
    go(box, s[i + 1] - (i ? 0.1 : 0.6), { y: 80 + high / 4, rotationX: 2 }, 0.75);
    go(box, s[i + 2] - 0.3, { y: 1500, rotationX: -30 }, 0.65, 'power2.in');
    return box;
  };
  const layer = (box, x, y, z = 34) => {
    const node = el(box, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    gsap.set(node, { x, y, z });
    return node;
  };

  /* 1: the robot jumps at the big button, the glass is faster. The last line ends in the first picture. */
  const HOOK: [number, number][] = [
    [-1, s[1] + 0.5],
    [s[7] - 0.6, L + 1],
  ];
  const place = (x, y, z) => {
    const node = group(...HOOK);
    gsap.set(node, { x, y, z });
    return node;
  };
  const BIG = { x: 200, y: 130 };
  const big = place(BIG.x, BIG.y, 20);
  const foot = place(BIG.x, BIG.y, -40);
  slab(foot, 660, 660, 60, P.abyss, { radius: 330 });
  slab(big, 560, 560, 120, P.coral, {
    radius: 280,
    front: text(0, 196, 146, 'SEND', { color: P.foam, css: middle }),
  });
  const UP = -1500;
  const glass = place(BIG.x, UP, 130);
  el(
    glass,
    `left:-355px;top:-380px;width:710px;height:740px;box-sizing:border-box;border-radius:355px 355px 50px 50px;border:16px solid ${P.foam};background:linear-gradient(115deg, ${P.foam}88 0 16%, ${P.foam}30 16% 30%, ${P.foam}66 30% 37%, ${P.foam}26 37%)`,
  );
  const START = { x: -300, y: -80, tilt: 13, armFront: 82, armBack: 60, scale: 1.6 };
  const jumper = robot({ ...START, z: 170, mood: 'happy', kick: 1 }, HOOK);
  const slam = 0.62;
  go(jumper, 0, { x: -235, y: -50, tilt: 19, armFront: 72 }, slam - 0.04, 'power2.in');
  go(glass, slam - 0.3, { y: BIG.y }, 0.3, 'power3.in');
  go(big, slam, { z: -10 }, 0.06);
  go(big, slam + 0.08, { z: 20 }, 0.4, 'back.out(3)');
  rings(slam, { x: BIG.x, y: BIG.y, z: 160, size: 5, color: P.foam });
  put(jumper, slam, { mood: 'strain' });
  go(jumper, slam, { x: -345, y: -90, tilt: -17, armFront: 150, armBack: 150 }, 0.3, 'power3.out');
  go(jumper, slam + 0.4, { x: -320, y: -45, tilt: 0, armFront: 80, armBack: 30 }, 0.5, soft);
  put(jumper, slam + 0.8, { mood: 'calm' });
  // It tries again and again: each push shakes the glass.
  const tries = [slam + 1.15, cue(0, "can't"), cue(0, 'press') + 0.2];
  for (const t of tries) {
    go(jumper, t - 0.16, { x: -255, tilt: 15, armFront: 92 }, 0.16, 'power2.in');
    go(jumper, t, { x: -330, tilt: -7, armFront: 105 }, 0.24, 'power2.out');
    go(glass, t, { x: BIG.x + 16, rotationZ: 2 }, 0.05);
    go(glass, t + 0.06, { x: BIG.x, rotationZ: 0 }, 0.3, 'elastic.out(1,0.35)');
  }
  put(jumper, tries[1], { mood: 'strain' });
  for (const thing of [big, foot, glass]) go(thing, s[1] - 0.45, { x: -1400 }, 0.45, 'power2.in');
  go(jumper, s[1] - 0.45, { x: -1500 }, 0.4, 'power2.in');
  const again = s[7] - 0.35;
  put(jumper, again, { ...START, x: -1500, mood: 'happy' });
  put(glass, again, { x: BIG.x, y: UP, rotationZ: 0 });
  go(jumper, again, { x: START.x }, 0.8, 'power3.out');
  for (const [thing, x] of [
    [big, BIG.x],
    [foot, BIG.x],
  ] as const) {
    put(thing, again, { x: 1500 });
    go(thing, again, { x }, 0.8, 'power3.out');
  }

  /* in a close-up only the station in question stays, so that nothing runs behind the headline */
  const pipes = machine.querySelector('svg');
  extras.push(() => {
    const scale = Number(gsap.getProperty(machine, 'scaleX'));
    const y0 = Number(gsap.getProperty(machine, 'y'));
    const close = Math.min(1, Math.max(0, (scale - 1.12) / 0.16));
    const seen = (y, low) => {
      const at = y0 + scale * y;
      const inView = Math.min(1, Math.max(0, Math.min((at + 460) / 60, (low - at) / 60)));
      return 1 - close * (1 - inView);
    };
    stations.forEach((place, i) => {
      for (const part of place.children) part.style.opacity = String(seen(STATIONS[i][2], -160));
    });
    for (const tile of tiles)
      for (const part of tile.children) part.style.opacity = String(seen(TOP, -160));
    for (const { node, y } of travel)
      node.style.opacity = String(Number(node.style.opacity) * seen(y, 0));
    pipes.style.opacity = String(1 - close * 0.75);
  });
  gsap.set(machine, { ...near(0), y: 1900 });
  go(sender, 0, { scale: 0 }, 0.1);
  go(writer, 0, { scale: 0 }, 0.1);
  go(writer, s[2] - 0.1, { scale: 0.36 }, 0.4, 'power2.out');
  go(writer, s[3] - 0.3, { scale: 0 }, 0.35, 'power2.in');
  go(sender, s[4] - 0.1, { scale: 0.34 }, 0.4, 'power2.out');
  go(writer, s[5] - 0.05, { scale: 0.36 }, 0.4, 'power2.out');

  /* 2: collect */
  fly(s[1] - 0.8, near(0), 0.9);
  const inbox = panel(0);
  ASKED.forEach((words, i) => {
    const [name, , color] = PLACES[i];
    const row = layer(inbox, 0, -165 + i * 165);
    slab(row, 880, 136, 20, P.paperLight, {
      radius: 26,
      side: P.shallow,
      front: `<div style="position:absolute;left:0;top:0;bottom:0;width:24px;background:${color}"></div>${text(60, 16, 32, name, { css: 'opacity:.65' })}${text(60, 56, 52, words)}`,
    });
    const t = s[1] - 0.35 + i * 0.4;
    gsap.set(row, { x: (i % 2 ? 1 : -1) * 1300 });
    go(row, cue(1, name) - 0.05, { z: 110 }, 0.18, 'power2.out');
    go(row, cue(1, name) + 0.2, { z: 34 }, 0.4, soft);
    go(row, t, { x: 0 }, 0.55);
  });

  /* 3: write */
  fly(s[2] - 0.3, near(1));
  const desk = panel(1, 640);
  const asked = layer(desk, 0, -215);
  slab(asked, 880, 136, 20, P.paperLight, {
    radius: 26,
    side: P.shallow,
    front: `<div style="position:absolute;left:0;top:0;bottom:0;width:24px;background:${P.coral}"></div>${text(60, 16, 32, 'One comment in', { css: 'opacity:.65' })}${text(60, 56, 52, ASKED[0])}`,
  });
  const draft = layer(desk, 125, 45);
  slab(draft, 630, 320, 20, P.sun, {
    radius: 26,
    front: `${text(40, 24, 32, 'One reply out', { css: 'opacity:.65' })}<div class="type" style="position:absolute;left:40px;top:84px;font:700 38px/1.35 ${MONO};color:${P.abyss};white-space:pre"></div>${text(40, 240, 38, 'Haiku · under $0.001', { font: MONO, css: 'opacity:.8' })}`,
  });
  const typed = draft.querySelector('.type');
  const types = cue(2, 'drafts') - 0.5;
  const written = cue(2, 'No') - 0.15;
  extras.push((t) => {
    const p = Math.min(1, Math.max(0, (t - types) / (written - types)));
    typed.textContent = ANSWER.slice(0, Math.round(p * ANSWER.length));
  });
  for (const [word, words, x] of [
    ['tools', 'No tools', -228],
    ['logins', 'No logins', 228],
  ] as const) {
    const chip = layer(desk, x, 266, 160);
    slab(chip, 425, 84, 24, P.abyss, {
      radius: 42,
      front: text(0, 18, 44, words, { color: P.foam, css: middle }),
    });
    gsap.set(chip, { opacity: 0 });
    put(chip, cue(2, word) - 0.1, { opacity: 1 });
    go(chip, cue(2, word) - 0.1, { z: 40 }, 0.25, 'power3.in');
  }
  const clerk = robot(
    { x: -335, y: -15, z: 90, scale: 0.72, armFront: 105 },
    [[s[2] - 0.4, s[3] + 0.7]],
    { parent: desk },
  );
  for (let t = types; t < written; t += 0.24) {
    go(clerk, t, { armFront: 140 }, 0.11, soft);
    go(clerk, t + 0.12, { armFront: 105 }, 0.11, soft);
  }
  put(clerk, written, { mood: 'happy' });
  go(clerk, written, { armFront: 165, armBack: 165 }, 0.35, 'power2.out');

  /* 4: check */
  fly(s[3] - 0.3, near(2));
  const checks = panel(2, 640);
  [
    ['Links', 'win.example', 'Links'],
    ['Phone numbers', '+1 555 0100', 'phone'],
    ['Hidden text', 'nice\\u200bvideo', 'hidden'],
    ['Our reply', 'The animation is code…', ''],
  ].forEach(([name, sample, word], i) => {
    const row = layer(checks, 0, -228 + i * 152);
    slab(row, 880, 132, 20, P.paperLight, {
      radius: 26,
      side: P.shallow,
      front: `${text(40, 14, 32, name, { css: 'opacity:.65' })}${text(40, 58, 46, sample, { font: MONO })}`,
    });
    const mark = layer(row, 365, 0, 500);
    slab(mark, 100, 100, 16, word ? P.coral : P.kelp, {
      radius: 50,
      front: `<div style="position:absolute;left:16px;top:16px">${word ? cross(68) : tick(68)}</div>`,
    });
    gsap.set(mark, { opacity: 0 });
    const t = word ? cue(3, word) + 0.12 : cue(3, 'blocked') - 0.15;
    put(mark, t, { opacity: 1 });
    go(mark, t, { z: 30 }, 0.22, 'power3.in');
  });

  /* 5: a human sends, and only now the glass lifts */
  fly(s[4] - 0.3, { ...near(3), y: -335 - STATIONS[3][2] * 1.36 });
  const send = panel(3, 600);
  const ready = layer(send, 0, -165);
  slab(ready, 880, 200, 20, P.kelp, {
    radius: 26,
    front: `${text(44, 20, 32, 'Checked reply', { color: P.foam, css: 'opacity:.8' })}${text(44, 66, 46, ANSWER.replace('\n', '<br>'), { color: P.foam })}`,
  });
  const button = layer(send, -90, 110, 60);
  slab(button, 420, 160, 60, P.sun, {
    radius: 80,
    front: text(0, 30, 80, 'Send', { css: middle }),
  });
  const me = human(
    { x: 700, y: 40, z: 110, scale: 0.8, flip: true, armFront: 110 },
    [[s[4] - 0.4, s[5] + 0.7]],
    { parent: send },
  );
  go(me, cue(4, 'human') - 0.3, { x: 300 }, 0.7);
  const press = cue(4, 'clicks') + 0.15;
  const lid = layer(send, -90, 100, 130);
  el(
    lid,
    `left:-245px;top:-125px;width:490px;height:245px;box-sizing:border-box;border-radius:120px 120px 30px 30px;border:12px solid ${P.lagoon};background:linear-gradient(115deg, ${P.shallow}aa 0 16%, ${P.shallow}40 16% 30%, ${P.shallow}88 30% 37%, ${P.shallow}33 37%)`,
  );
  go(lid, press - 0.75, { y: -1500 }, 0.6, 'power2.in');
  put(lid, press - 0.1, { opacity: 0 });
  go(me, press - 0.15, { armFront: 66 }, 0.15, 'power2.in');
  go(button, press, { z: 14 }, 0.07, 'power1.in');
  go(button, press + 0.09, { z: 60 }, 0.2, 'power1.out');
  put(me, press, { mood: 'happy' });
  go(me, press + 0.2, { armFront: 150 }, 0.35);
  rings(press, { x: -90, y: 340, z: 220, size: 4 });
  go(ready, press + 0.12, { y: -1500 }, 0.7, 'power2.in');
  put(ready, press + 0.8, { opacity: 0 });

  /* 6: the price */
  fly(s[5] - 0.3, HOME, 1);
  const sign = (i, words, color) => {
    const box = group([s[i] - 0.3, s[i + 1] + 0.6]);
    slab(box, 960, 88, 30, P.abyss, {
      radius: 52,
      front: text(0, 20, 40, words, { font: MONO, color, css: middle }),
    });
    gsap.set(box, { y: 1300, z: 60 });
    go(box, s[i] + 0.25, { y: 520 }, 0.6);
    go(box, s[i + 1] - 0.5, { y: 1300 }, 0.5, 'power2.in');
  };
  sign(5, 'Measured: 12 comments, $0.0041', P.sun);

  /* 7: one part out of four */
  const one = cue(6, 'one') - 0.1;
  go(stations[1], one, { z: 210, scale: 1.1 }, 0.3, 'power2.out');
  rings(one + 0.1, { x: -60, y: STATIONS[1][2], z: 200, size: 5 });
  put(writer, one, { mood: 'happy' });
  go(writer, one, { z: 290, armFront: 165, armBack: 165 }, 0.3, 'power2.out');
  for (const i of [0, 2, 3]) go(stations[i], one, { opacity: 0.45 }, 0.3);
  sign(6, REPO, P.sun);
  fly(s[7] - 0.5, { y: 2100 }, 0.6);
  return f.pose;
}
