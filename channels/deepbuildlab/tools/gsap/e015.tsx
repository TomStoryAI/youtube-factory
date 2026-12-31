/**
 * Film 015 "I Can't Ship Until I Beat The Boss.": the skill boss-fight, one why question before a merge, as an addition to grilling.
 * Draft for G1: only the opening (lines 1, 2) and the real question with its two answers (5 to 7) are drawn.
 */
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import plan from '../../episodes/015-boss-fight/work/plan.json';
import { FONTS, gsap, MONO, P, slab, soft, stage, text } from './factory';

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
  const f = stage(root, plan, episode, { shift: (s) => s[2] + 1.2 });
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

  /* 1 and 2: the boss stands between you and the button. The last line ends in this first picture. */
  const HOOK: [number, number][] = [
    [-1, s[2] + 0.5],
    [s[10] - 0.5, L + 1],
  ];
  const { box: bar } = life(HOOK, -410);
  const boss = robot(
    {
      x: 0,
      y: -30,
      z: 40,
      scale: 1.75,
      angry: true,
      armFront: 70,
      armBack: 70,
      kick: 0.15,
      mood: 'calm',
    },
    HOOK,
    { extra: (p) => <Horns p={p} /> },
  );
  const ship = group(...HOOK);
  slab(ship, 560, 180, 60, P.kelp, {
    radius: 90,
    side: P.abyss,
    front: text(0, 24, 108, 'SHIP IT', { color: P.foam, css: middle }),
  });
  gsap.set(ship, { x: 0, y: 530, z: 0 });
  const me = human(
    {
      x: -390,
      y: 440,
      z: 260,
      scale: 0.8,
      tilt: 8,
      armFront: 60,
      armBack: 30,
      kick: 0.7,
      mood: 'strain',
    },
    HOOK,
  );
  go(me, 0, { x: -290, armFront: 20 }, 0.8, 'power3.in');
  go(boss, 0.5, { armBack: 15 }, 0.3, 'power3.in');
  rings(0.82, { x: -190, y: 400, z: 240, size: 5, color: P.coral });
  go(me, 0.84, { x: -420, y: 470, tilt: -16, armFront: 140 }, 0.5, 'power3.out');
  const why = bubble([[s[1], s[2] + 0.5]], 640, 300, ['WHY?'], 220, P.sun);
  gsap.set(why, { x: 60, y: 330, z: 330, scale: 0, rotationZ: -8 });
  go(why, cue(1, 'Why') - 0.15, { scale: 1, rotationZ: -4 }, 0.35, 'back.out(1.6)');
  for (const thing of [bar, ship, why]) go(thing, s[2] - 0.4, { x: 1700 }, 0.45, 'power2.in');
  go(boss, s[2] - 0.4, { x: 1700 }, 0.45, 'power2.in');
  go(me, s[2] - 0.4, { x: -1500 }, 0.45, 'power2.in');
  go(bar, s[10] - 0.45, { x: 0 }, 0.4, 'power3.out');
  go(ship, s[10] - 0.45, { x: 0 }, 0.4, 'power3.out');
  go(boss, s[10] - 0.45, { x: 0, armBack: 70 }, 0.4, 'power3.out');
  put(me, s[10] - 0.5, { y: 440, tilt: 8, armFront: 60 });
  go(me, s[10] - 0.45, { x: -390 }, 0.4, 'power3.out');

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
  const you = human(
    { x: -400, y: 1500, z: 240, scale: 0.78, armFront: 30, armBack: 30, kick: 0.4, mood: 'calm' },
    [FIGHT],
  );
  go(you, s[4], { y: 480 }, 0.5);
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
  const win = cue(6, 'Win') - 0.1;
  go(red, win, { width: 0 }, 0.4, 'power3.in');
  rings(win + 0.3, { x: 330, y: 40, z: 200, size: 7 });
  put(asks, win, { mood: 'happy', angry: false });
  go(asks, win, { armFront: 150, armBack: 150 }, 0.4, soft);
  put(you, win, { mood: 'happy' });
  for (const thing of [second, strong]) go(thing, s[7] - 0.4, { x: 1600 }, 0.45, 'power2.in');
  go(asks, s[7] - 0.4, { x: 1700 }, 0.45, 'power2.in');
  go(you, s[7] - 0.4, { x: -1500 }, 0.45, 'power2.in');
  return f.pose;
}
