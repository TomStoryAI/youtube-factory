/**
 * Film 013 "I Can't Ship Until I Beat The Boss.": the skill boss-fight, one why question before a merge, as an addition to grilling.
 * The question and the reason are from pull request 17 of comment-agent; "it saves the status" is an example.
 */
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import captions from '../../episodes/013-boss-fight/work/captions.json';
import plan from '../../episodes/013-boss-fight/work/plan.json';
import {
  address,
  FONTS,
  gsap,
  head,
  inside,
  MONO,
  P,
  ruleCard,
  slab,
  soft,
  stage,
  text,
  tick,
} from './factory';

const ADDRESS = 'github.com/TomStoryAI/agent-tools';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';

/** Horns and angry brows make the robot the boss. The rotor between them stays free and keeps turning. */
const Horns = ({ p }) => {
  const bob = Math.sin(useCurrentFrame() / 11) * 7;
  return (
    <g transform={`translate(0 ${bob}) scale(${p.scale}) rotate(${p.tilt})`}>
      {[-1, 1].map((side) => (
        <path
          key={side}
          transform={`scale(${side} 1)`}
          d="M 92 -44 Q 120 -92 176 -92 Q 214 -100 222 -168 Q 262 -66 196 -26 Q 168 -8 134 -6 Z"
          fill={P.foam}
          stroke={P.abyss}
          strokeWidth={10}
          strokeLinejoin="round"
        />
      ))}
      {p.angry ? (
        <g stroke={P.coral} strokeWidth={15} strokeLinecap="round">
          <line x1={-50} y1={6} x2={-2} y2={30} />
          <line x1={76} y1={6} x2={28} y2={30} />
        </g>
      ) : null}
    </g>
  );
};

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { captions, opening: 1.05, shift: (s) => s[2] + 1.2 });
  const { s, L, cue, group, go, put, robot, human, rings } = f;
  /** The boss's bar, as in a game. Returns the red part, so that a hit can make it shorter. */
  const life = (spans, y) => {
    const box = group(...spans);
    slab(box, 1040, 120, 40, P.abyss, {
      radius: 40,
      front: `<div class="life" style="position:absolute;left:18px;top:18px;width:1004px;height:84px;border-radius:26px;background:${P.coral}"></div>${text(50, 28, 52, 'BOSS', { color: P.foam })}${text(0, 34, 42, 'your own change', { color: P.foam, css: 'left:auto;right:50px' })}`,
    });
    gsap.set(box, { y, z: 60 });
    return { box, bar: box.querySelector('.life') };
  };
  const bubble = (spans, w, h, lines, size, color: string = P.foam, ink: string = P.abyss) => {
    const box = group(...spans);
    slab(box, w, h, 44, color, {
      radius: 56,
      side: color === P.foam ? P.shallow : P.abyss,
      front: lines
        .map((line, i) =>
          text(0, (h - lines.length * size * 1.2) / 2 + i * size * 1.2, size, line, {
            color: ink,
            css: middle,
          }),
        )
        .join(''),
    });
    return box;
  };

  /* 1: the diver jumps for the button, the boss comes down on it, and the diver flies against the screen.
     The last line ends in the picture just before that. */
  const HOOK: [number, number][] = [
    [-1, s[2] + 0.5],
    [s[10] - 0.5, L + 1],
  ];
  const alarm = f.layer(
    HOOK,
    '',
    `background:radial-gradient(circle at 50% 62%, ${P.coral}, ${P.rust} 38%, ${P.abyss} 92%)`,
    false,
  );
  const ABOVE = { x: 60, y: -400, z: 40, tilt: -7, armFront: 110, armBack: 110 };
  const JUMP = { x: -300, y: 70, z: 200, scale: 0.95, tilt: 34, armFront: 100, armBack: -30 };
  const boss = robot({ ...ABOVE, scale: 1.75, angry: true, kick: 0.15, mood: 'calm' }, HOOK, {
    extra: (p) => <Horns p={p} />,
  });
  const ship = group(...HOOK);
  slab(ship, 760, 230, 80, P.kelp, {
    radius: 115,
    side: P.abyss,
    front: text(0, 30, 138, 'SHIP IT', { color: P.foam, css: middle }),
  });
  gsap.set(ship, { x: 40, y: 480, z: 0 });
  const me = human({ ...JUMP, kick: 0.9, mood: 'happy' }, HOOK);
  const land = 0.3;
  const splat = land + 0.27;
  go(me, 0, { x: -170, y: 175, tilt: 42 }, land, 'power1.in');
  go(boss, 0.02, { x: 40, y: -55, tilt: 0, armFront: 60, armBack: 60 }, land - 0.02, 'power3.in');
  go(ship, land, { y: 540, scaleY: 0.62 }, 0.06, 'power2.out');
  go(ship, land + 0.06, { y: 500, scaleY: 1 }, 0.4, 'back.out(2.4)');
  go(boss, land, { y: -25 }, 0.06, 'power2.out');
  go(boss, land + 0.06, { y: -55 }, 0.3, soft);
  f.quake(land, 46);
  rings(land, { x: 40, y: 430, z: 120, size: 7, color: P.sun });
  put(me, land, { mood: 'strain' });
  go(
    me,
    land,
    { x: 20, y: -150, z: 560, scale: 2.25, tilt: -14, armFront: 128, armBack: -128 },
    splat - land,
    'power2.in',
  );
  /* The screen itself cracks where the helmet hits it. */
  const crack = f.layer(
    [[splat - 0.02, 2.4]],
    `<svg viewBox="0 0 1080 1920" width="1080" height="1920"><g fill="none" stroke="${P.foam}" stroke-linejoin="round" stroke-linecap="round" stroke-width="9"><path d="M560 830 L420 640 L300 560 L120 330 M560 830 L660 610 L640 430 L760 190 M560 830 L800 760 L900 640 L1080 560 M560 830 L830 940 L960 1100 L1080 1130 M560 830 L640 1060 L600 1230 L700 1480 M560 830 L380 1000 L330 1180 L150 1390 M560 830 L300 830 L170 760 L0 790"/><path stroke-width="5" opacity=".55" d="M420 640 L660 610 L800 760 L830 940 L640 1060 L380 1000 L300 830 Z M300 560 L640 430 L900 640 L960 1100 L600 1230 L330 1180 L170 760 Z"/></g></svg>`,
  );
  gsap.set(crack, { opacity: 0, transformOrigin: '560px 830px', scale: 0.6 });
  go(crack, splat, { opacity: 1, scale: 1 }, 0.07, 'power3.out');
  go(crack, 0.95, { opacity: 0.4 }, 0.3, soft);
  go(crack, 1.95, { opacity: 0 }, 0.35, soft);
  f.quake(splat, 30);
  go(me, splat, { scale: 2.05 }, 0.07, 'power2.out');
  go(me, splat + 0.07, { scale: 2.15 }, 0.15, soft);
  go(me, splat + 0.3, { y: 120, tilt: -22 }, 1.05, 'power2.in');
  go(me, 1.92, { y: 1700, tilt: -50 }, 0.4, 'power2.in');
  go(alarm, 1.9, { opacity: 0 }, 0.7, soft);

  /* 2: the boss keeps the button and asks */
  const { box: bar } = life([[1.5, s[2] + 0.5]], -410);
  gsap.set(bar, { y: -1500 });
  go(bar, 1.75, { y: -410 }, 0.45, 'power3.out');
  put(me, 2.4, { x: -1400, y: 470, z: 260, scale: 0.8, tilt: 8, armFront: 120, kick: 0.5 });
  go(me, s[1] + 0.1, { x: -400 }, 0.5, 'power3.out');
  const why = bubble([[s[1], s[2] + 0.5]], 640, 300, ['WHY?'], 220, P.sun);
  gsap.set(why, { x: 60, y: 330, z: 330, scale: 0, rotationZ: -8 });
  go(why, cue(1, 'why') - 0.15, { scale: 1, rotationZ: -4 }, 0.35, 'back.out(1.6)');
  for (const thing of [bar, ship, why]) go(thing, s[2] - 0.4, { x: 1700 }, 0.45, 'power2.in');
  go(boss, s[2] - 0.4, { x: 1700 }, 0.45, 'power2.in');
  go(me, s[2] - 0.4, { x: -1500 }, 0.45, 'power2.in');
  /* Back to the jump: everything stands as in the first picture. */
  put(boss, s[10] - 0.5, { ...ABOVE, x: 1700 });
  go(boss, s[10] - 0.45, { x: ABOVE.x }, 0.4, 'power3.out');
  put(ship, s[10] - 0.5, { x: 1700, y: 480 });
  go(ship, s[10] - 0.45, { x: 40 }, 0.4, 'power3.out');
  put(me, s[10] - 0.5, { ...JUMP, x: -1500, kick: 0.9, mood: 'happy' });
  go(me, s[10] - 0.45, { x: JUMP.x }, 0.4, 'power3.out');
  go(alarm, s[10] - 0.45, { opacity: 1 }, 0.4, soft);

  /* 5 to 7: the real question, an answer that only hits, and the one that wins */
  const FIGHT: [number, number] = [s[4] - 0.4, s[7] + 0.4];
  const { box: second, bar: red } = life([FIGHT], -410);
  gsap.set(second, { x: 1600 });
  go(second, s[4] - 0.2, { x: 0 }, 0.5);
  const asks = robot(
    {
      x: 1500,
      y: 60,
      z: 40,
      scale: 1.1,
      angry: true,
      armFront: 60,
      armBack: 60,
      kick: 0.15,
      mood: 'calm',
    },
    [FIGHT],
    { extra: (p) => <Horns p={p} /> },
  );
  go(asks, s[4] - 0.1, { x: 320 }, 0.5);
  const step = (words, y, color, at) => {
    const box = group([at - 0.1, FIGHT[1]]);
    slab(box, 520, 150, 44, color, {
      radius: 40,
      side: P.abyss,
      front: text(0, 40, 58, words, { font: MONO, css: middle }),
    });
    gsap.set(box, { x: -1500, y, z: 60 });
    go(box, at, { x: -240 }, 0.45, 'power3.out');
    go(box, s[7] - 0.4, { x: -1600 }, 0.45, 'power2.in');
  };
  step('1 "sending"', -190, P.sun, cue(4, 'writes') - 0.1);
  step('2 post it', 10, P.foam, cue(4, 'writes') + 0.5);
  const player = human(
    { x: -400, y: 1500, z: 240, scale: 0.78, armFront: 30, armBack: 30, kick: 0.4, mood: 'calm' },
    [FIGHT],
  );
  go(player, s[4], { y: 480 }, 0.5);
  const weak = bubble([[s[5] - 0.1, s[6] + 0.3]], 760, 200, ['It saves the status.'], 72);
  gsap.set(weak, { x: 150, y: 330, z: 260, scale: 0 });
  go(weak, s[5], { scale: 1 }, 0.3, 'back.out(1.5)');
  const hit = cue(5, 'A hit');
  go(red, hit, { width: 600 }, 0.35, 'power3.out');
  rings(hit, { x: 300, y: 0, z: 200, size: 4, color: P.coral });
  go(weak, s[6] - 0.25, { scale: 0 }, 0.25, 'power2.in');
  const strong = bubble(
    [[s[6] - 0.1, FIGHT[1]]],
    820,
    310,
    ['A crash in between,', 'and we post twice.'],
    78,
    P.kelp,
    P.foam,
  );
  gsap.set(strong, { x: 130, y: 350, z: 260, scale: 0 });
  go(strong, s[6] + 0.1, { scale: 1 }, 0.35, 'back.out(1.5)');
  const win = cue(6, "That's the") - 0.1;
  go(red, win, { width: 0 }, 0.4, 'power3.in');
  rings(win + 0.3, { x: 330, y: 40, z: 200, size: 7 });
  put(asks, win, { mood: 'happy', angry: false });
  go(asks, win, { armFront: 150, armBack: 150 }, 0.4, soft);
  put(player, win, { mood: 'happy' });
  for (const thing of [second, strong]) go(thing, s[7] - 0.4, { x: 1600 }, 0.45, 'power2.in');
  go(asks, s[7] - 0.4, { x: 1700 }, 0.45, 'power2.in');
  go(player, s[7] - 0.4, { x: -1500 }, 0.45, 'power2.in');

  /* 3: the tests look at the code, nobody looks at you */
  const CHECK: [number, number] = [s[2] - 0.4, s[3] + 0.4];
  const code = group(CHECK);
  slab(code, 560, 700, 50, P.foam, {
    side: P.shallow,
    front: `${head(P.abyss, 130, '')}${text(40, 26, 60, '117 tests', { color: P.foam })}${[
      0, 1, 2, 3,
    ]
      .map(
        (i) =>
          `<div style="position:absolute;left:44px;top:${186 + i * 122}px;width:${[300, 230, 330, 260][i]}px;height:44px;border-radius:22px;background:${P.shallow}"></div>`,
      )
      .join('')}`,
  });
  gsap.set(code, { x: -1500, y: 20, z: 20 });
  go(code, s[2] - 0.25, { x: -240 }, 0.5, 'power3.out');
  [0, 1, 2, 3].forEach((i) => {
    const mark = inside(code, 205, -140 + i * 122, 50);
    slab(mark, 96, 96, 24, P.kelp, { radius: 48, side: P.abyss, front: tick(96) });
    gsap.set(mark, { scale: 0 });
    go(mark, s[2] + 0.15 + i * 0.16, { scale: 1 }, 0.3, 'back.out(2)');
  });
  const unsure = human(
    {
      x: 1500,
      y: 240,
      z: 160,
      scale: 1.25,
      armFront: 60,
      armBack: 30,
      kick: 0.4,
      flip: true,
      mood: 'calm',
    },
    [CHECK],
  );
  go(unsure, s[2] - 0.1, { x: 320 }, 0.5, 'power3.out');
  const ask = bubble([CHECK], 230, 230, ['?'], 190, P.coral, P.foam);
  gsap.set(ask, { x: 330, y: -230, z: 180, scale: 0, rotationZ: 12 });
  const you = cue(2, "They don't");
  go(ask, you, { scale: 1, rotationZ: 6 }, 0.35, 'back.out(1.8)');
  put(unsure, you, { mood: 'strain' });
  rings(you + 0.1, { x: 330, y: -230, z: 170, size: 4, color: P.coral });
  for (const thing of [code, ask]) go(thing, s[3] - 0.4, { x: -1700 }, 0.45, 'power2.in');
  go(unsure, s[3] - 0.4, { x: 1500 }, 0.45, 'power2.in');

  /* 4: the gap between the code that comes in and the code you understand */
  const GAP: [number, number] = [s[3] - 0.4, s[4] + 0.4];
  const bar4 = (x, high, color, words, ink, late) => {
    const box = group(GAP);
    gsap.set(box, { x, y: 480, z: 30, scaleY: 0.02 });
    const body = inside(box, 0, -high / 2, 0);
    slab(body, 330, high, 80, color, { radius: 30, side: P.abyss });
    go(box, s[3] - 0.1 + late, { scaleY: 1 }, 1.1, 'power2.out');
    const name = group(GAP);
    slab(name, 420, 110, 36, P.abyss, {
      radius: 34,
      front: text(0, 22, 54, words, { color: ink, css: middle }),
    });
    gsap.set(name, { x, y: 1500, z: 150 });
    go(name, s[3], { y: 500 }, 0.5);
    for (const thing of [box, name]) go(thing, s[4] - 0.4, { x: x - 1700 }, 0.45, 'power2.in');
  };
  bar4(-270, 830, P.orange, 'AI writes', P.orange, 0);
  bar4(230, 250, P.kelp, 'You get', P.foam, 0.2);
  const debt = bubble([GAP], 580, 440, ['Comprehension', 'debt'], 72, P.coral, P.foam);
  gsap.set(debt, { x: 230, y: -90, z: 60, scaleY: 0 });
  go(debt, cue(3, 'comprehension') - 0.15, { scaleY: 1 }, 0.45, 'back.out(1.3)');
  go(debt, s[4] - 0.4, { x: -1500 }, 0.45, 'power2.in');

  /* 8: where the boss fight stands on the way from the plan to the merge */
  const PATH: [number, number] = [s[7] - 0.4, s[8] + 0.4];
  const steps = ['Plan', 'Grilling', 'Build', 'Boss fight', 'Merge'].map((words, i) => {
    const box = group(PATH);
    const strong = i === 1 || i === 3;
    slab(box, strong ? 640 : 460, 150, 50, strong ? P.sun : P.foam, {
      radius: 44,
      side: strong ? P.rust : P.shallow,
      front: text(0, 28, strong ? 82 : 66, words, { css: `${middle};${strong ? '' : 'top:36px'}` }),
    });
    gsap.set(box, { x: -1500, y: -350 + i * 190, z: 40 });
    go(box, s[7] - 0.2 + i * 0.1, { x: -130 }, 0.5, 'power3.out');
    go(box, s[8] - 0.45, { x: -1600 }, 0.45, 'power2.in');
    return box;
  });
  for (const [i, at] of [
    [1, cue(7, 'grilling')],
    [3, cue(7, 'This asks')],
  ]) {
    go(steps[i], at, { scale: 1.16, z: 130 }, 0.25, 'back.out(2)');
    go(steps[i], at + 1.1, { scale: 1.04, z: 80 }, 0.4, soft);
    rings(at + 0.05, { x: -130, y: -350 + i * 190, z: 90, size: 5 });
  }
  const guard = robot(
    {
      x: 1500,
      y: 160,
      z: 120,
      scale: 0.85,
      armFront: 60,
      armBack: 60,
      kick: 0.15,
      mood: 'calm',
      angry: true,
    },
    [PATH],
    { extra: (p) => <Horns p={p} /> },
  );
  go(guard, cue(7, 'This asks') - 0.2, { x: 385 }, 0.5, 'power3.out');
  go(guard, s[8] - 0.45, { x: 1500 }, 0.45, 'power2.in');

  /* 9: the rule */
  ruleCard(f, s[8], s[9], ["If you can't", 'say why,', "don't", 'ship it.'], ADDRESS);

  /* 10: the skill itself, with its real first line */
  const file = group([s[9] - 0.4, s[10] + 0.1]);
  slab(file, 940, 640, 50, P.foam, {
    side: P.shallow,
    front: `${head(P.abyss, 130, '')}${text(44, 34, 52, 'boss-fight', { font: MONO, color: P.sun })}${['The change is the boss.', 'The user beats it by', 'explaining it in their', 'own words.'].map((line, i) => text(50, 180 + i * 106, 72, line)).join('')}`,
  });
  gsap.set(file, { y: 1700, z: 60 });
  go(file, s[9] - 0.1, { y: 90 }, 0.5, 'power3.out');
  go(file, s[10] - 0.75, { y: -1700 }, 0.4, 'power2.in');
  address(f, s[9], s[10] - 0.3, ADDRESS);
  return f.pose;
}
