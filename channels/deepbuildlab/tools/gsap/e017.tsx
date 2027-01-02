/**
 * Film 017 "Your AI Graded Its Own Homework": mutation testing, told with a safety rule that we cut down to one piece while all
 * thirteen tests stayed green. Where the numbers come from: episodes/017-graded-its-own-homework/script.md.
 */
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import captions from '../../episodes/017-graded-its-own-homework/work/captions.json';
import plan from '../../episodes/017-graded-its-own-homework/work/plan.json';
import {
  el,
  FONTS,
  gsap,
  inside,
  MONO,
  P,
  remark,
  ruleCard,
  slab,
  soft,
  stage,
  text,
  tick,
} from './factory';

const ADDRESS = 'github.com/TomStoryAI/comment-agent';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';

/** What the robot wears: the glasses of a teacher, or a patch over one eye. Drawn in the robot's own coordinates. */
const Wear = ({ p }) => {
  const bob = Math.sin(useCurrentFrame() / 11) * 7;
  return (
    <g
      transform={`translate(0 ${bob}) scale(${p.flip ? -p.scale : p.scale} ${p.scale}) rotate(${p.tilt})`}
    >
      {p.glasses ? (
        <g fill="none" stroke={P.sun} strokeWidth={12} strokeLinecap="round">
          <circle cx={-26} cy={46} r={36} />
          <circle cx={54} cy={46} r={36} />
          <path d="M 10 42 Q 14 34 18 42 M -62 40 L -104 26 M 90 40 L 128 26" />
        </g>
      ) : null}
      {p.patch > 0 ? (
        <g transform={`translate(52 46) scale(${p.patch})`}>
          <path d="M -170 -66 L 100 -34" stroke={P.abyss} strokeWidth={14} strokeLinecap="round" />
          <path
            d="M -46 -46 H 46 V -4 Q 46 44 0 50 Q -46 44 -46 -4 Z"
            fill={P.coral}
            stroke={P.foam}
            strokeWidth={9}
            strokeLinejoin="round"
          />
        </g>
      ) : null}
    </g>
  );
};

/** A bug, seen from the side, walking to the right. */
const BUG = `<svg viewBox="-130 -110 260 190" width="260" height="190" overflow="visible" style="position:absolute;left:-130px;top:-110px">
<g stroke="${P.abyss}" stroke-width="13" stroke-linecap="round" fill="none"><path class="a" d="M -58 30 L -80 72 M 4 34 L -2 76 M 56 30 L 74 72"/><path class="b" d="M -34 34 L -28 76 M 30 34 L 44 76 M -76 24 L -102 66"/><path d="M 84 -26 Q 96 -66 120 -72 M 70 -34 Q 74 -78 94 -94" stroke-width="9"/></g>
<circle cx="80" cy="4" r="38" fill="${P.abyss}"/><path d="M -104 36 Q -104 -74 -12 -74 Q 72 -74 72 36 Z" fill="${P.coral}" stroke="${P.abyss}" stroke-width="9"/>
<path d="M -14 -72 V 34" stroke="${P.abyss}" stroke-width="8"/><g fill="${P.abyss}"><circle cx="-58" cy="-16" r="14"/><circle cx="-38" cy="18" r="10"/><circle cx="30" cy="-30" r="13"/><circle cx="42" cy="14" r="11"/></g>
<circle cx="92" cy="-4" r="13" fill="${P.foam}"/><circle cx="96" cy="-4" r="6" fill="${P.abyss}"/></svg>`;

export function film(root, { episode }) {
  const f = stage(root, plan, episode, {
    captions,
    opening: 1,
    shift: (s) => s[7] + 1.2,
    bare: [10],
    // The second line of a headline waits for its word, so there is one thing to read at a time.
    second: (cue) => ({
      0: cue(0, 'graded'),
      2: cue(2, 'Still'),
      3: cue(3, 'Same blind'),
      6: cue(6, 'nobody'),
      8: cue(8, 'caught'),
      9: cue(9, 'answered'),
    }),
  });
  const { s, L, cue, group, go, put, robot, human, rings } = f;

  /* 1: the robot stamps its own exam. The last line brings back the same moment with a clean sheet. */
  const back = s[11] - 0.45;
  const EXAM: [number, number][] = [
    [-1, s[1] + 0.15],
    [back, L + 1],
  ];
  const desk = group(...EXAM);
  const sheet = inside(desk, 0, 205, 20);
  slab(sheet, 920, 640, 40, P.foam, {
    side: P.shallow,
    front: `${text(50, 34, 62, 'Student: AI')}${text(50, 138, 150, '2 + 2 = 5', { font: MONO })}`,
  });
  const HIT = 0.3;
  const grade = inside(sheet, 215, 195, 24);
  el(
    grade,
    `left:-220px;top:-95px;width:440px;height:190px;box-sizing:border-box;border:16px solid ${P.kelp};border-radius:34px`,
    text(0, 2, 136, '100%', { color: P.kelp, css: middle }),
  );
  gsap.set(grade, { rotationZ: -7, opacity: 0 });
  put(grade, HIT, { opacity: 1 });
  const teacher = inside(sheet, -250, 195, 24);
  slab(teacher, 380, 190, 20, P.sun, {
    radius: 28,
    side: P.rust,
    front: `${text(0, 16, 60, 'Teacher:', { css: middle })}${text(0, 84, 76, 'AI', { css: middle })}`,
  });
  gsap.set(teacher, { scale: 0 });
  go(teacher, cue(0, 'graded') - 0.05, { scale: 1, rotationZ: -3 }, 0.4, 'back.out(1.7)');
  const AT = { x: -185, y: -315, z: 10, scale: 1.2, tilt: 0, armFront: 30, armBack: 30, kick: 0 };
  const own = robot({ ...AT, glasses: true, patch: 0 }, EXAM, {
    extra: (p) => <Wear p={p} />,
  });
  const HELD = { x: 240, y: -130, z: 240, rotationZ: 0 };
  const stamp = inside(desk, 0, 0, 0);
  slab(inside(stamp, 0, -150, 0), 110, 190, 90, P.rust, { radius: 50, side: P.abyss });
  slab(stamp, 460, 150, 120, P.orange, { radius: 34, side: P.rust });
  gsap.set(stamp, HELD);
  go(stamp, 0, { x: 215, y: 400, z: 110 }, HIT, 'power3.in');
  f.quake(HIT, 46);
  rings(HIT, { x: 215, y: 400, z: 120, size: 6 });
  go(own, 0, { tilt: 9, y: AT.y + 30 }, HIT, 'power3.in');
  go(own, HIT, { tilt: 0, y: AT.y }, 0.6, 'back.out(2)');
  go(stamp, HIT + 0.4, { x: 440, y: -260, z: 60, rotationZ: 22 }, 0.6);
  put(own, HIT + 0.5, { mood: 'happy' });
  go(own, HIT + 0.5, { armFront: 120, armBack: 120 }, 0.35, 'power2.out');
  go(desk, s[1] - 0.4, { x: -1700 }, 0.45, 'power2.in');
  go(own, s[1] - 0.4, { x: AT.x - 1700 }, 0.45, 'power2.in');
  put(desk, back, { x: 1700 });
  put(own, back, { ...AT, x: AT.x + 1700, mood: 'calm' });
  put(stamp, back, HELD);
  put(grade, back, { opacity: 0 });
  put(teacher, back, { scale: 0, rotationZ: 0 });
  go(desk, back + 0.05, { x: 0 }, 0.6, 'power3.out');
  go(own, back + 0.05, { x: AT.x }, 0.6, 'power3.out');

  /* 2 and 3: the rule is a beam; most of it is sawed off, and the thirteen lamps of the tests do not even flicker. */
  const RULE: [number, number] = [s[1] - 0.4, s[3] + 0.1];
  for (let i = 0; i < 13; i++) {
    const row = i < 7 ? 0 : 1;
    const box = group(RULE);
    const x = (row ? i - 9.5 : i - 3) * 145;
    gsap.set(box, { x, y: -395 + row * 130, z: 0, scale: 0 });
    el(
      box,
      `left:-52px;top:-52px;width:104px;height:104px;border-radius:50%;box-sizing:border-box;background:${P.kelp};border:9px solid ${P.foam};box-shadow:0 0 44px ${P.kelp}`,
      `<div style="position:absolute;left:11px;top:11px">${tick(64)}</div>`,
    );
    go(box, s[1] - 0.25 + i * 0.03, { scale: 1 }, 0.35, 'back.out(1.6)');
    const count = cue(2, 'thirteen') - 0.1 + i * 0.045;
    go(box, count, { scale: 1.26 }, 0.12, 'power2.out');
    go(box, count + 0.13, { scale: 1 }, 0.3, soft);
    go(box, s[3] - 0.4, { x: x - 1700 }, 0.42, 'power2.in');
  }
  const CUT = 235;
  const beam = (width, x, words) => {
    const box = group(RULE);
    slab(box, width, 250, 110, P.orange, { radius: 22, side: P.rust, front: words });
    gsap.set(box, { x: x + 1700, y: 190, z: 40 });
    go(box, s[1] - 0.3, { x }, 0.55, 'power3.out');
    return box;
  };
  const piece = (x, y, words) =>
    `<div style="position:absolute;left:${x}px;top:${y}px;border-radius:18px;background:${P.foam};padding:0 20px;font:700 62px/92px ${MONO};color:${P.abyss};white-space:nowrap">${words}</div>`;
  const most = beam(
    720,
    CUT - 365,
    `${piece(44, 22, 'https://')}${piece(420, 22, 'www.')}${piece(44, 136, '.net')}${piece(250, 136, '.org')}`,
  );
  const rest = beam(260, CUT + 135, piece(36, 79, '.com'));
  const off = cue(1, 'rule.') + 0.05;
  const sawyer = human(
    { x: 1900, y: -95, z: 70, scale: 0.72, armFront: 60, armBack: 30, kick: 0.2, flip: true },
    [RULE],
  );
  go(sawyer, s[1] - 0.3, { x: CUT + 165 }, 0.6, 'power3.out');
  const saw = group([s[1] - 0.3, off + 1]);
  const teeth = Array.from({ length: 15 }, (_, i) => `L ${-208 + i * 28} 62 L ${-194 + i * 28} 34`);
  el(
    saw,
    'left:-320px;top:-90px;width:640px;height:180px',
    `<svg viewBox="-320 -90 640 180" width="640" height="180" overflow="visible"><path d="M -230 -6 L 190 -46 L 190 34 ${teeth.reverse().join(' ')} Z" fill="${P.foam}" stroke="${P.abyss}" stroke-width="9" stroke-linejoin="round"/><path d="M 182 -62 Q 300 -84 306 -10 Q 304 52 182 48 Z M 214 -28 Q 268 -38 270 -8 Q 268 20 214 16 Z" fill="${P.coral}" fill-rule="evenodd" stroke="${P.abyss}" stroke-width="9"/></svg>`,
  );
  gsap.set(saw, { x: 1700, y: 30, z: 190, rotationZ: -14 });
  go(saw, s[1] - 0.25, { x: CUT + 10 }, 0.55, 'power3.out');
  const from = s[1] + 0.35;
  const strokes = 7;
  for (let i = 0; i < strokes; i++) {
    const long = (off - from) / strokes;
    const way = i % 2 ? 90 : -90;
    go(saw, from + i * long, { x: CUT + way, y: 50 + ((i + 1) / strokes) * 230 }, long, soft);
    go(sawyer, from + i * long, { armFront: i % 2 ? 40 : 75, tilt: i % 2 ? 3 : -4 }, long, soft);
  }
  go(saw, off + 0.05, { x: 1500, y: -200, rotationZ: 30 }, 0.5, 'power2.in');
  go(most, off, { rotationZ: -17, y: 330 }, 0.22, 'power2.in');
  go(most, off + 0.22, { y: 1500, rotationZ: -32 }, 0.38, 'power1.in');
  f.quake(off + 0.5, 54);
  go(rest, off + 0.05, { y: 165 }, 0.12, 'power2.out');
  go(rest, off + 0.17, { y: 190 }, 0.35, 'back.out(3)');
  put(sawyer, off + 0.1, { mood: 'strain' });
  go(sawyer, off + 0.05, { tilt: 0, armFront: 150, armBack: 150 }, 0.3, 'power2.out');
  const passed = group([s[2] - 0.1, s[3] + 0.1]);
  slab(passed, 620, 190, 40, P.abyss, {
    radius: 34,
    front: text(0, 38, 92, '13 passed', { font: MONO, color: '#7BE3A1', css: middle }),
  });
  gsap.set(passed, { x: -215, y: 1300, z: 120 });
  go(passed, cue(2, 'Still') - 0.2, { y: 400 }, 0.5, 'power3.out');
  for (const thing of [rest, passed]) go(thing, s[3] - 0.4, { x: -1700 }, 0.42, 'power2.in');
  go(sawyer, s[3] - 0.4, { x: -1700 }, 0.42, 'power2.in');

  /* 4: builder and examiner are one robot and its mirror image, so both miss the same bug. */
  const TWIN: [number, number] = [s[3] - 0.4, s[4] + 0.1];
  const glass = group(TWIN);
  slab(glass, 500, 780, 44, P.sun, { radius: 230, side: P.rust });
  slab(inside(glass, 0, 0, 26), 430, 710, 8, P.reef, { radius: 200 });
  gsap.set(glass, { x: 285, y: -1700, z: -60 });
  const blind = cue(3, 'Same blind');
  [-285, 285].forEach((x, i) => {
    const one = robot(
      {
        ...{ x: x + (i ? 1700 : -1700), y: -130, z: i ? 60 : 90, scale: i ? 1.05 : 1.2 },
        ...{ tilt: 0, armFront: 45, armBack: 45, kick: 0, flip: i === 1 },
        ...{ glasses: false, patch: 0 },
      },
      [TWIN],
      { extra: (p) => <Wear p={p} /> },
    );
    go(one, s[3] - 0.25, { x }, 0.6, 'power3.out');
    go(one, blind, { patch: 1 }, 0.35, 'back.out(1.8)');
    go(one, s[4] - 0.4, { x: x - 1700 }, 0.42, 'power2.in');
    const sign = group(TWIN);
    slab(sign, 400, 130, 36, P.foam, {
      radius: 36,
      side: P.shallow,
      front: text(0, 20, 74, i ? 'the tests' : 'the code', { css: middle }),
    });
    gsap.set(sign, { x, y: 1300, z: 130 });
    go(sign, i ? cue(3, 'wrote') : s[3] - 0.1, { y: 225 }, 0.45, 'power3.out');
    go(sign, s[4] - 0.4, { x: x - 1700 }, 0.42, 'power2.in');
  });
  go(glass, cue(3, 'AI') - 0.1, { y: -75 }, 0.6, 'power3.out');
  go(glass, s[4] - 0.4, { x: -1400 }, 0.42, 'power2.in');
  const bugs = [];
  const bug = (spans: [number, number][], pose) => {
    const box = group(...spans);
    gsap.set(box, pose);
    const inner = el(box, 'left:0;top:0;width:0;height:0', BUG);
    bugs.push(inner);
    return box;
  };
  const unseen = bug([TWIN], { x: -800, y: 470, z: 160 });
  go(unseen, blind - 0.5, { x: 760 }, s[4] - blind + 0.35, 'none');

  /* 5 to 7: the recipe to try at once. One line of code breaks, the tests run, and the lamp hangs on nothing. */
  const TRY: [number, number] = [s[4] - 0.4, s[7] + 0.1];
  const code = group(TRY);
  const row = (y, words, w, color: string = P.foam) =>
    `<div style="position:absolute;left:50px;top:${y}px;width:${w}px;height:100px;border-radius:18px;background:${color}22"></div>${text(74, y + 14, 58, words, { font: MONO, color })}`;
  slab(code, 940, 470, 50, P.abyss, {
    radius: 40,
    front: `${row(36, 'reply = draft()', 620)}<div style="position:absolute;left:62px;top:170px;width:816px;height:130px;box-sizing:border-box;border:7px dashed ${P.sun}88;border-radius:20px"></div>${row(326, 'send(reply)', 470)}`,
  });
  gsap.set(code, { x: 1700, y: -190, z: 0 });
  go(code, s[4] - 0.3, { x: 0 }, 0.55, 'power3.out');
  const snap = cue(4, 'Break') + 0.25;
  const LINE = 'if sent: stop()';
  const half = (i) => {
    const box = inside(code, 0, -1, 46);
    const wide = 400;
    slab(box, wide, 124, 36, P.sun, {
      radius: 20,
      side: P.rust,
      front: text(30 - i * wide, 18, 74, LINE, { font: MONO }),
    });
    gsap.set(box, { x: i ? 205 : -205 });
    return box;
  };
  const halves = [half(0), half(1)];
  go(halves[0], snap, { rotationZ: 9, y: 24, x: -222 }, 0.3, 'back.out(2.5)');
  go(halves[1], snap, { rotationZ: -11, y: 30, x: 226 }, 0.3, 'back.out(2.5)');
  f.quake(snap + 0.05, 24);
  // The line drops out whole: what is left still runs, as a real mutation does.
  const gone = cue(4, 'purpose') - 0.1;
  go(halves[0], gone, { y: 1500, rotationZ: 50 }, 0.55, 'power2.in');
  go(halves[1], gone + 0.08, { y: 1500, rotationZ: -60 }, 0.55, 'power2.in');
  const you = human(
    { x: 1900, y: 268, z: 200, scale: 0.72, armFront: 60, armBack: 30, kick: 0.3, flip: true },
    [TRY],
  );
  go(you, s[4] - 0.25, { x: 330 }, 0.6, 'power3.out');
  go(you, snap - 0.2, { armFront: 165, y: 225 }, 0.18, 'power2.in');
  go(you, snap + 0.35, { armFront: 50, y: 268 }, 0.5, soft);
  const press = cue(5, 'Run') + 0.15;
  const RUN: [number, number] = [s[5] - 0.25, s[7] + 0.1];
  const lamp = { x: -310, y: 350 };
  const wire = group(RUN);
  const cable = el(
    wire,
    'left:0;top:0;width:10px;height:10px',
    `<svg width="10" height="10" overflow="visible"><path fill="none" stroke="${P.abyss}" stroke-width="20" stroke-linecap="round"/></svg>`,
  ).querySelector('path');
  const plug = el(
    wire,
    'left:-45px;top:-60px;width:90px;height:120px',
    `<svg viewBox="-45 -60 90 120" width="90" height="120" overflow="visible"><g stroke="${P.abyss}" stroke-width="8" stroke-linejoin="round"><path d="M -24 -30 V -62 M 24 -30 V -62" stroke="${P.foam}" stroke-width="15" stroke-linecap="round"/><path d="M -42 -32 H 42 V 10 Q 42 46 0 48 Q -42 46 -42 10 Z" fill="${P.coral}"/></g></svg>`,
  );
  gsap.set(wire, { z: -40 });
  const end = { x: 30, y: -60, turn: 0 };
  f.extras.push((t) => {
    if (t < RUN[0] || t > RUN[1]) return;
    plug.style.transform = `translate(${end.x}px,${end.y}px) rotate(${end.turn}deg)`;
    cable.setAttribute(
      'd',
      `M ${lamp.x + 88} ${lamp.y + 88} C ${lamp.x + 220} ${lamp.y + 200}, ${end.x} ${end.y + 260}, ${end.x} ${end.y + 46}`,
    );
  });
  const light = group(RUN);
  el(
    light,
    `left:-130px;top:-130px;width:260px;height:260px;border-radius:50%;box-sizing:border-box;background:${P.kelp};border:18px solid ${P.foam};box-shadow:0 0 90px ${P.kelp}`,
    `<div style="position:absolute;left:32px;top:32px">${tick(160)}</div>`,
  );
  gsap.set(light, { ...lamp, z: 60, scale: 0 });
  go(light, press, { scale: 1 }, 0.4, 'back.out(1.8)');
  rings(press + 0.05, { ...lamp, z: 40, size: 4, color: P.kelp });
  go(you, press - 0.2, { armFront: 140 }, 0.18, soft);
  go(you, press + 0.2, { armFront: 40 }, 0.4, soft);
  const nobody = cue(6, 'nobody') - 0.1;
  go(wire, nobody - 0.02, { z: 110 }, 0.05, 'none');
  go(end, nobody, { y: 250, x: 60 }, 0.45, 'bounce.out');
  go(end, nobody, { turn: 24 }, 0.3, soft);
  go(end, nobody + 0.3, { turn: -12 }, 0.4, soft);
  go(end, nobody + 0.7, { turn: 0 }, 0.5, soft);
  put(you, nobody + 0.15, { mood: 'strain' });
  go(you, nobody + 0.1, { armFront: 150, armBack: 150, x: 360 }, 0.35, 'power2.out');
  for (const [thing, x] of [
    [code, 0],
    [light, lamp.x],
    [wire, 0],
    [you, 360],
  ] as const)
    go(thing, s[7] - 0.4, { x: x - 1700 }, 0.42, 'power2.in');

  /* 8: the name, with the smallest mutation there is: one sign turns around. */
  const NAME: [number, number] = [s[7] - 0.3, s[8] + 0.1];
  const small = group(NAME);
  slab(small, 900, 420, 60, P.abyss, {
    radius: 50,
    front: `${text(90, 70, 220, 'x', { font: MONO, color: P.foam })}${text(660, 70, 220, '0', { font: MONO, color: P.foam })}`,
  });
  gsap.set(small, { y: 1500, z: 40 });
  go(small, s[7] - 0.1, { y: 60 }, 0.5, 'power3.out');
  const sign = inside(small, 0, 0, 56);
  slab(sign, 250, 250, 40, P.sun, {
    radius: 60,
    side: P.rust,
    front: text(0, -12, 220, '&gt;', { font: MONO, css: middle }),
  });
  go(sign, cue(7, 'testing') - 0.1, { rotationZ: 180, scale: 1.14 }, 0.55, 'back.inOut(1.4)');
  go(small, s[8] - 0.4, { x: -1700 }, 0.42, 'power2.in');

  /* 9 and 10: four bugs walk to the gate of the tests; the one that gets through answers people twice. */
  const HUNT: [number, number] = [s[8] - 0.4, s[10] + 0.1];
  const rig = group(HUNT);
  gsap.set(rig, { x: 1700 });
  go(rig, s[8] - 0.3, { x: 0 }, 0.55, 'power3.out');
  const wall = inside(rig, 300, 60, -30);
  for (const [x, w, y, h] of [
    [-150, 90, 120, 700],
    [150, 90, 120, 700],
    [0, 480, -230, 220],
  ])
    slab(inside(wall, x, y, 0), w, h, 110, h === 220 ? P.kelp : P.foam, {
      radius: 26,
      side: h === 220 ? P.abyss : P.shallow,
      front: h === 220 ? text(0, 52, 92, '117 tests', { color: P.foam, css: middle }) : '',
    });
  const walk = s[8] + 0.1;
  const caught = cue(8, 'caught');
  const bite = [caught - 0.05, caught + 0.15, caught + 0.35];
  const spots = [
    [-60, 430],
    [-380, 430],
    [-220, 200],
    [-400, 30],
  ];
  const four = spots.map(([x, y], i) => {
    const box = bug([HUNT], { x: x + 1700, y, z: 120 + i * 4 });
    go(box, s[8] - 0.3, { x: x - 75 }, 0.55, 'power3.out');
    go(box, walk + 0.2, { x }, caught - walk - 0.3, 'none');
    return box;
  });
  four.slice(0, 3).forEach((box, i) => {
    const [x, y] = spots[i];
    const cage = group([bite[i] - 0.4, s[9] + 0.5]);
    el(
      cage,
      `left:-165px;top:-130px;width:330px;height:240px;box-sizing:border-box;border:16px solid ${P.sun};border-radius:36px 36px 14px 14px;background:repeating-linear-gradient(90deg, ${P.sun} 0 12px, transparent 12px 62px)`,
    );
    gsap.set(cage, { x, y: y - 900, z: 170, opacity: 0 });
    put(cage, bite[i] - 0.26, { opacity: 1 });
    go(cage, bite[i] - 0.26, { y }, 0.26, 'power2.in');
    go(box, bite[i], { scaleY: 0.8 }, 0.08, 'power2.out');
    go(box, bite[i] + 0.08, { scaleY: 1 }, 0.25, 'back.out(2)');
    for (const thing of [box, cage]) go(thing, s[9] - 0.15, { x: x - 1500 }, 0.6, 'power2.in');
  });
  const last = four[3];
  const through = s[9] - 0.15;
  go(last, through - 0.55, { y: -20, x: -360 }, 0.5, soft);
  go(last, through, { x: 290 }, 0.75, 'none');
  go(last, through, { y: 330 }, 0.75, 'power1.in');
  // Behind the front post, so it is seen to walk through the gate.
  put(last, through + 0.25, { z: -130 });
  put(last, through + 0.8, { z: 130 });
  go(rig, through + 0.55, { x: -1700 }, 0.6, 'power2.in');
  go(last, through + 0.8, { x: -300, y: 470 }, 0.55, 'power3.out');
  const TWICE: [number, number] = [through + 0.5, s[10] + 0.1];
  const asked = group(TWICE);
  slab(asked, 800, 190, 40, P.foam, {
    radius: 46,
    side: P.shallow,
    front: remark('@viewer', 'Nice video!'),
  });
  gsap.set(asked, { x: 1500, y: -365, z: 40 });
  go(asked, through + 0.65, { x: -60 }, 0.55, 'power3.out');
  const replies = [0, 1].map((i) => {
    const box = group(TWICE);
    slab(box, 640, 180, 44, i ? P.coral : P.kelp, {
      radius: 46,
      side: i ? P.rust : P.abyss,
      front: text(0, 34, 92, 'Thank you!', { color: P.foam, css: middle }),
    });
    gsap.set(box, { x: 150, y: -140 + i * 215, z: 60, scale: 0 });
    const at = cue(9, i ? 'twice' : 'answered');
    go(box, at, { scale: 1, rotationZ: i ? 3 : 0 }, 0.35, 'back.out(1.8)');
    if (i) f.quake(at + 0.1, 30);
    return box;
  });
  const shame = robot(
    { x: 1700, y: 360, z: 150, scale: 0.72, armFront: 60, armBack: 60, kick: 0 },
    [TWICE],
  );
  go(shame, through + 0.7, { x: 350 }, 0.6, 'power3.out');
  put(shame, cue(9, 'twice') + 0.1, { mood: 'strain' });
  go(shame, cue(9, 'twice') + 0.1, { armFront: 165, armBack: 165 }, 0.3, 'power2.out');
  for (const thing of [asked, ...replies, last, shame])
    go(thing, s[10] - 0.42, { x: -1600 }, 0.42, 'power2.in');

  f.extras.push((t) => {
    bugs.forEach((node, i) => {
      const k = Math.sin(t * 26 + i * 1.7);
      node.style.transform = `translateY(${-Math.abs(k) * 7}px) rotate(${k * 2.5}deg)`;
      node.querySelector('.a').setAttribute('transform', `translate(${k * 9} 0)`);
      node.querySelector('.b').setAttribute('transform', `translate(${-k * 9} 0)`);
    });
  });

  /* 11: the rule */
  ruleCard(
    f,
    s[10],
    s[11],
    ["Don't ask if", 'tests are green.', 'Ask what', 'turns them red.'],
    ADDRESS,
    { size: 108, color: '#B3261E' },
  );
  return f.pose;
}
