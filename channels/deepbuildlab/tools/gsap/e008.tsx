/**
 * Film 008 "7 new channels in 5 days. One survived.": seven real channels appear, sink, and two remain: one where
 * the human approves everything, one where the agent is the boss.
 */
import { pictures } from '../../build/factory/pictures';
import plan from '../../episodes/008-7-new-channels-in-5-days-one-survived/work/plan.json';
import {
  el,
  FONTS,
  gsap,
  head,
  img,
  MONO,
  P,
  REPO,
  slab,
  soft,
  stage,
  text,
  tick,
} from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const CHANNELS = [
  ['stupidwhatif', 'Stupid What If'],
  ['claythieves', 'Clay Thieves'],
  ['papermishap', 'Paper Mishap'],
  ['renderbots', 'Clanker Studio'],
  ['unfoldedwrong', 'Unfolded Wrong'],
  ['lastonerunning', 'Last One Running'],
  ['brainrotonion', 'BrainRotOnion'],
];
const STAYS = 3;
const HOME = [
  [-158, -300],
  [158, -300],
  [-316, 14],
  [0, 14],
  [316, 14],
  [-158, 328],
  [158, 328],
];

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[7] + 0.4 });
  const { s, L, cue, world, group, go, put, diver, rings, extras } = f;
  const tileOf = (parent, slug, name, size) =>
    slab(parent, size, size + 14, 30, P.foam, {
      radius: 34,
      side: P.lagoon,
      front: `<div style="position:absolute;left:12px;right:12px;top:12px;height:${size - 66}px;border-radius:24px;overflow:hidden">${img(pictures.channels[slug])}</div>${text(0, size - 48, size * 0.112, name, { css: 'right:0;text-align:center' })}`,
    });

  /* the seven */
  const dies = cue(0, 'One survived') - 0.3;
  const tiles = CHANNELS.map(([slug, name], i) => {
    const tile = group([-1, s[i === STAYS ? 5 : 4] + 0.7], [s[7] + 0.5, L + 1]);
    tileOf(tile, slug, name, 292);
    const [x, y] = HOME[i];
    const rest = { x, y, z: 0, rotationX: 0, rotationY: -x * 0.03, rotationZ: 0, scale: 1 };
    const n = i > STAYS ? i - 1 : i;
    const floor = {
      x: -395 + n * 158,
      y: 545 + (n % 2) * 50,
      z: -140 + (n % 3) * 90,
      rotationX: 68,
      rotationY: 0,
      rotationZ: -30 + ((n * 47) % 60),
      scale: 0.72,
    };
    gsap.set(tile, rest);
    // a wave: one after the other lights up while they are counted
    go(tile, 0.35 + i * 0.27, { z: 150, scale: 1.07 }, 0.28, 'power2.out');
    go(tile, 0.63 + i * 0.27, { z: 0, scale: 1 }, 0.5, soft);
    if (i === STAYS) go(tile, dies + 0.1, { y: -60, z: 120, scale: 1.5 }, 0.8);
    else go(tile, dies + n * 0.03, floor, 0.65, 'power2.in');

    // more channels, more hits: a staircase
    const step = {
      x: -372 + i * 124,
      y: 330 - i * 106,
      z: -i * 30,
      rotationX: 0,
      rotationY: -24,
      rotationZ: 0,
      scale: 0.62,
    };
    go(tile, s[1] + 0.12 + i * 0.06, step, 0.9);
    // out of the way of the command, then they shoot out of it
    go(tile, s[2] - 0.35 + i * 0.03, { y: `-=1500`, rotationX: -50 }, 0.8, 'power2.in');
    const born = s[2] + 2.05 + i * 0.11;
    const row = {
      x: -384 + i * 128,
      y: -250 + (i % 2) * 125,
      z: 60,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scale: 0.58,
    };
    put(tile, s[2] + 0.8, {
      x: 0,
      y: 330,
      z: -120,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 200,
      scale: 0.05,
    });
    go(tile, born, row, 0.7);
    // floating, then sinking
    go(tile, s[3] - 0.2 + i * 0.03, { ...rest, scale: 0.9 }, 0.95);
    const sink = cue(3, "didn't") + n * 0.16;
    if (i !== STAYS) go(tile, sink, { ...floor, y: 1100, rotationX: 50 }, 1.5, 'power1.in');
    // the survivor moves to its place in the pair
    if (i === STAYS)
      go(tile, s[4] - 0.35, { x: 238, y: 0, z: 60, scale: 1.46, rotationY: -12 }, 1.05);
    if (i === STAYS) go(tile, s[5] - 0.3, { x: 1300, rotationY: -60 }, 0.85, 'power2.in');
    // back into the first picture
    const angle = (i / 7) * Math.PI * 2;
    put(tile, s[7] + 0.45, {
      x: Math.cos(angle) * 1500,
      y: Math.sin(angle) * 1900,
      z: -500,
      rotationX: 0,
      rotationY: 50,
      rotationZ: 40,
      scale: 1,
    });
    go(tile, s[8] - 0.4 + i * 0.05, rest, L - s[8] + 0.4 - i * 0.05);
    return tile;
  });
  rings(dies + 0.35, { y: -60, z: 40, size: 5 });

  /* the diver believes in it */
  const fan = diver(
    { x: -900, y: 300, z: 160, scale: 0.6, mood: 'happy', armFront: 165, armBack: 160 },
    [[s[1] - 0.3, s[2] + 0.6]],
  );
  go(fan, s[1], { x: 190, y: 330 }, 1.1);
  go(fan, s[1] + 1.05, { y: 250 }, 0.4, 'power2.out');
  go(fan, s[1] + 1.45, { y: 330 }, 0.4, 'power2.in');
  go(fan, s[2] - 0.35, { x: 1100, tilt: 60 }, 0.8, 'power2.in');

  /* one command */
  const COMMAND = 'npm run channel:new';
  const term = group([s[2] - 0.4, s[3] + 0.8]);
  slab(term, 930, 330, 46, P.foam, {
    side: P.sun,
    front: `${head(P.sun, 110, 'One engine')}${text(46, 168, 60, '<span class="type"></span>', { font: MONO })}`,
  });
  gsap.set(term, { y: 1500, rotationX: 60 });
  go(term, s[2] - 0.2, { y: 20, rotationX: 6 }, 1.0);
  go(term, s[2] + 1.85, { y: 250 }, 0.6);
  go(term, s[2] + 0.85, { rotationY: 9 }, s[3] - s[2] - 1.2, soft);
  go(term, s[3] - 0.3, { y: 1500, z: 260, rotationX: -40 }, 0.8, 'power2.in');
  const typed = term.querySelector('.type');
  extras.push((t) => {
    const p = Math.min(1, Math.max(0, (t - s[2] - 0.5) / 1.5));
    typed.innerHTML = `<span style="color:${P.lagoon}">&gt;</span> ${COMMAND.slice(0, Math.floor(p * COMMAND.length))}${p < 1 ? `<span style="color:${P.coral}">▌</span>` : ''}`;
  });

  /* back to two */
  const lab = group([s[4] - 0.4, s[5] + 0.8]);
  tileOf(lab, 'deepbuildlab', 'Deep Build Lab', 426);
  gsap.set(lab, { x: -1300, y: 0, z: 60, rotationY: 60 });
  go(lab, s[4] - 0.25, { x: -238, rotationY: 12 }, 1.05);
  rings(s[4] + 0.75, { z: -40, size: 5 });

  /* here the human approves */
  const CARD = (slug, color, name) =>
    `${head(color, 150, `<span style="margin-left:126px">${name}</span>`)}<div style="position:absolute;left:26px;top:20px;width:110px;height:110px;border-radius:50%;overflow:hidden">${img(pictures.channels[slug])}</div>`;
  const quality = group([s[5] - 0.4, s[6] + 0.8]);
  slab(quality, 880, 760, 46, P.foam, {
    side: P.orange,
    front:
      CARD('deepbuildlab', P.orange, 'Deep Build Lab') +
      ['Script', 'Voice', 'Cut']
        .map(
          (name, i) =>
            `<div style="position:absolute;left:40px;right:40px;top:${190 + i * 184}px;height:158px;border-radius:28px;background:color-mix(in srgb, ${P.shallow} 38%, ${P.foam})"></div>${text(82, 230 + i * 184, 66, name)}`,
        )
        .join(''),
  });
  go(lab, s[5] - 0.3, { x: -1300, rotationY: 60 }, 0.8, 'power2.in');
  gsap.set(quality, { x: -1400, y: 0, rotationY: 60 });
  go(quality, s[5] - 0.05, { x: 0, rotationY: 10 }, 1.05);
  go(quality, s[5] + 1.0, { rotationY: -9 }, s[6] - s[5] - 1.4, soft);
  go(quality, s[6] - 0.1, { x: -1400, rotationY: 60 }, 0.8, 'power2.in');
  const judge = diver({ x: 1000, y: 100, z: 170, scale: 0.6, flip: true, armFront: 60 }, [
    [s[5], s[6] + 0.7],
  ]);
  ['script', 'voice', 'cut'].forEach((word, i) => {
    const t = cue(5, word) + 0.05;
    const y = -112 + i * 184;
    const stamp = el(quality, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    slab(stamp, 330, 104, 20, P.kelp, {
      radius: 52,
      front: `<div style="position:absolute;left:24px;top:22px">${tick(60)}</div>${text(96, 26, 42, 'Approved', { color: P.foam })}`,
    });
    gsap.set(stamp, { x: 210, y, z: 620, scale: 1.5, opacity: 0, rotationZ: -14 });
    put(stamp, t - 0.12, { opacity: 1 });
    go(stamp, t - 0.12, { z: 36, scale: 1, rotationZ: -4 }, 0.3, 'power3.in');
    go(judge, i ? t - 0.75 : s[5] + 0.2, { x: 405, y: y - 30 }, i ? 0.6 : 1.0);
    go(judge, t - 0.14, { armFront: 105 }, 0.16, 'power2.in');
    go(judge, t + 0.05, { armFront: 60 }, 0.4, soft);
  });
  go(judge, s[6] - 0.1, { x: -1100, tilt: -60 }, 0.85, 'power2.in');

  /* there the agent is the boss */
  const boss = diver(
    { x: 0, y: 1300, z: 0, scale: 1.02, mood: 'happy', armFront: 120, armBack: 120 },
    [[s[6] - 0.3, s[7] + 0.7]],
    {
      suit: P.kelp,
      extra: ({ scale }) => (
        <g transform={`scale(${scale}) translate(18 -108) rotate(6)`}>
          <path
            d="M -66 0 L -74 -74 L -36 -38 L 0 -92 L 36 -38 L 74 -74 L 66 0 Z"
            fill={P.sun}
            stroke={P.rust}
            strokeWidth={8}
            strokeLinejoin="round"
          />
        </g>
      ),
    },
  );
  go(boss, s[6] - 0.05, { y: -20 }, 1.05);
  go(boss, s[7] - 0.35, { y: 1300 }, 0.85, 'power2.in');
  const name = group([s[6] - 0.3, s[7] + 0.7]);
  slab(name, 560, 120, 30, P.kelp, {
    radius: 60,
    front: text(0, 26, 58, 'Clanker Studio', { color: P.foam, css: 'right:0;text-align:center' }),
  });
  gsap.set(name, { y: 1400, z: 60 });
  go(name, s[6] + 0.15, { y: 420 }, 1.0);
  go(name, s[7] - 0.35, { y: 1400 }, 0.8, 'power2.in');
  const ring = { turn: 0, wide: 1700 };
  const steps = [
    ['Picks', 'the ideas', cue(6, 'picks'), P.sun],
    ['Builds', 'the films', cue(6, 'builds'), P.shallow],
    ['Publishes', 'them', cue(6, 'publishes'), P.orange],
  ].map(([big, small, , color], i) => {
    const part = group([s[6] - 0.3, s[7] + 0.7]);
    slab(part, 470, 250, 34, color as string, {
      front: text(38, 32, 88, big) + text(40, 148, 58, small),
    });
    return (t) => {
      void t;
      const a = ((i * 120 - ring.turn) * Math.PI) / 180;
      gsap.set(part, {
        x: Math.sin(a) * ring.wide,
        z: Math.cos(a) * ring.wide * 0.9,
        y: 130 - Math.cos(a) * -40,
        rotationY: (a * 180) / Math.PI,
      });
    };
  });
  extras.push((t) => {
    if (t > s[6] - 0.5 && t < s[7] + 0.9) for (const step of steps) step(t);
  });
  put(ring, s[6] - 0.4, { turn: -60, wide: 1700 });
  go(ring, s[6] - 0.05, { wide: 400 }, 1.2);
  go(ring, cue(6, 'picks') - 0.6, { turn: 0 }, 0.75);
  go(ring, cue(6, 'builds') - 0.5, { turn: 120 }, 0.85);
  go(ring, cue(6, 'publishes') - 0.5, { turn: 240 }, 0.85);
  go(ring, s[7] - 0.4, { turn: 330, wide: 1900 }, 0.95, 'power2.in');

  /* the question to copy: a switch */
  const desk = group([s[7] - 0.4, L + 0.1]);
  slab(desk, 900, 640, 46, P.foam, {
    side: P.lagoon,
    front: `${head(P.shallow, 124, 'Every project')}<div style="position:absolute;left:44px;right:44px;top:190px;height:220px;border-radius:110px;background:color-mix(in srgb, ${P.shallow} 55%, ${P.foam})"></div><div style="position:absolute;left:0;right:0;bottom:0;height:112px;background:${P.abyss}"></div>${text(46, 552, 36, REPO, { font: MONO, color: P.sun })}`,
  });
  const knob = el(desk, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  const face = slab(knob, 390, 190, 40, P.orange, { radius: 95 });
  const green = el(face.lastElementChild, `inset:0;background:${P.kelp};opacity:0`);
  const label = (x, words) =>
    el(
      desk,
      `left:${x - 200}px;width:400px;top:-72px;text-align:center;transform:translateZ(72px);font:800 92px/1.2 'Bricolage Grotesque';color:${P.abyss}`,
      words,
    );
  const you = label(-203, 'You');
  const agent = label(203, 'Agent');
  void you;
  gsap.set(knob, { x: 0, y: -20, z: 46 });
  gsap.set(desk, { y: 1500, rotationX: 60, rotationY: -16 });
  go(desk, s[7] - 0.2, { y: 0, rotationX: 5, rotationY: -8 }, 1.05);
  go(desk, s[7] + 0.9, { rotationY: 8 }, s[8] - s[7] - 1.6, soft);
  go(knob, s[7] + 0.6, { x: -203 }, 0.6);
  go(knob, cue(7, 'or the') - 0.2, { x: 203 }, 0.6);
  go(green, cue(7, 'or the') - 0.05, { opacity: 1 }, 0.3);
  go(agent, cue(7, 'or the'), { color: P.foam }, 0.3);
  go(desk, s[8] - 0.55, { y: 1600, z: 300, rotationX: -50 }, 0.8, 'power2.in');
  void world;
  void tiles;
  return f.pose;
}
