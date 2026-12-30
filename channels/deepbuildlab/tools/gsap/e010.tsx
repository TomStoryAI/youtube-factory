/**
 * Film 010 "We Had 1 Comment. Claude Designed 4 Programs.": the robot piles up programs around one small comment, packs them
 * into Docker, and gets told to stop agreeing. What was needed stood there all along: a page with a send button.
 */
import plan from '../../episodes/010-we-had-1-comment-claude-designed-4-programs/work/plan.json';
import { el, FONTS, gsap, head, MONO, P, REPO, slab, soft, stage, text, tick } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const PARTS = [
  ['Collector', P.shallow, -302, -200],
  ['Writer', P.sun, 302, -200],
  ['Poster', P.orange, -262, 315],
  ['Dashboard', P.shallow, 262, 315],
] as const;
const middle = 'left:0;right:0;text-align:center';

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[6] + 1 });
  const { s, L, end, cue, group, go, put, robot, human, rings, extras } = f;

  /* one comment */
  const comment = group([-1, s[1] + 0.9], [s[7] - 0.6, L + 1]);
  slab(comment, 400, 220, 40, P.foam, {
    radius: 60,
    side: P.lagoon,
    front: `${text(0, 40, 92, '1', { css: middle })}${text(0, 138, 40, 'comment', { css: middle })}`,
  });
  const rest = { x: 0, y: 70, z: 40, rotationX: 0, rotationY: 0, scale: 1 };
  gsap.set(comment, rest);
  go(comment, 0.15, { scale: 1.12 }, 0.35, 'power2.out');
  go(comment, 0.5, { scale: 1 }, 0.6, soft);

  /* four programs and a database fall around it */
  const falls = 0.45;
  const parts = PARTS.map(([name, color, x, y], i) => {
    const part = group([falls - 0.3, s[2] + 1]);
    slab(part, 420, 230, 90, color, {
      front: `${text(0, 72, 68, name, { css: middle })}<div style="position:absolute;left:36px;right:36px;bottom:34px;height:14px;border-radius:7px;background:${P.abyss};opacity:.25"></div>`,
    });
    gsap.set(part, { x: x * 1.4, y: -1700, z: 200, rotationZ: i % 2 ? 24 : -24 });
    const t = falls + i * 0.55;
    go(part, t, { x, y, z: 0, rotationZ: i % 2 ? 2 : -2 }, 0.5, 'power3.in');
    rings(t + 0.48, { x, y, z: -60, count: 1, size: 3, color: P.foam });
    return part;
  });
  const base = group([falls, s[2] + 1]);
  slab(base, 640, 130, 110, P.kelp, {
    radius: 65,
    front: text(0, 24, 66, 'Database', { color: P.foam, css: middle }),
  });
  gsap.set(base, { x: 0, y: 1500, z: 120 });
  go(base, cue(0, 'database') - 0.35, { y: 490 }, 0.6);

  const builder = robot({ x: -30, y: -230, z: 230, scale: 0.62, armFront: 70 }, [
    [-1, s[4] + 0.6],
    [s[7] - 0.7, L + 1],
  ]);
  go(builder, falls - 0.3, { armFront: 150, armBack: -150 }, 0.4, soft);
  put(builder, falls, { mood: 'happy' });

  /* into the container with everything */
  const box = group([s[1] - 0.2, s[3] + 1.2]);
  slab(box, 900, 400, 200, P.lagoon, {
    side: P.reef,
    front: `${Array.from({ length: 11 }, (_, i) => `<div style="position:absolute;top:24px;bottom:24px;left:${40 + i * 76}px;width:34px;border-radius:12px;background:${P.reef};opacity:.45"></div>`).join('')}${text(0, 120, 128, 'Docker', { color: P.foam, css: middle })}`,
  });
  gsap.set(box, { x: 1500, y: 20, z: 0, rotationY: -50 });
  go(box, s[1] + 0.35, { x: 0, rotationY: -8 }, 1.1);
  go(comment, s[1] - 0.1, { y: 40, scale: 0.2, z: -160 }, 0.8, 'power2.in');
  parts.forEach((part, i) => {
    go(part, s[1] + 0.1 + i * 0.07, { x: 0, y: 20, z: -40, scale: 0.3, rotationZ: 0 }, 0.8);
  });
  go(base, s[1] + 0.3, { y: 20, z: -40, scale: 0.3 }, 0.8);
  const says = group([s[1], s[2] + 0.8]);
  slab(says, 860, 150, 34, P.foam, {
    radius: 60,
    side: P.sun,
    front: text(0, 42, 52, '"Yes, I\'d run it in Docker."', { css: middle }),
  });
  gsap.set(says, { x: 0, y: 1500, z: 160 });
  go(says, cue(1, 'Claude said') - 0.15, { y: 420 }, 0.75);
  go(builder, s[1] + 0.1, { x: -300, y: -260, armFront: 60, armBack: 20 }, 0.9);
  go(builder, cue(1, 'yes') - 0.1, { armFront: 165 }, 0.3, 'power2.out');
  const boss = human({ x: 1000, y: -180, z: 230, scale: 0.6, flip: true, armFront: 50 }, [
    [s[1], s[6] + 1],
  ]);
  go(boss, s[1] + 0.2, { x: 320 }, 0.9);

  /* typed in capitals */
  const LINE = 'STOP AGREEING\nWITH ME';
  const chat = group([s[2] - 0.4, s[3] + 0.8]);
  slab(chat, 940, 440, 50, P.foam, {
    side: P.coral,
    front: `${head(P.coral, 110, 'Me')}<div class="type" style="position:absolute;left:46px;top:160px;font:700 100px/1.2 ${MONO};color:${P.abyss};white-space:pre"></div>`,
  });
  gsap.set(chat, { y: 1500, rotationX: 60, z: 120 });
  go(chat, s[2] - 0.3, { y: 220, rotationX: 4 }, 0.8);
  const typed = chat.querySelector('.type');
  extras.push((t) => {
    const from = cue(2, 'stop') - 0.25;
    const p = Math.min(1, Math.max(0, (t - from) / (end(2) - 0.3 - from)));
    const mark = Math.floor(t * 3) % 2 ? '' : `<span style="color:${P.coral}">▌</span>`;
    typed.innerHTML = LINE.slice(0, Math.floor(p * LINE.length)) + mark;
  });
  go(says, s[2] - 0.35, { y: 1500 }, 0.7, 'power2.in');
  go(box, s[2] - 0.2, { y: -170, z: -260, scale: 0.8, rotationY: 8 }, 0.9);
  put(boss, cue(2, 'stop') - 0.1, { mood: 'strain' });
  go(boss, cue(2, 'stop') - 0.2, { armFront: 120 }, 0.3, 'power2.out');
  put(builder, cue(2, 'agreeing'), { mood: 'strain' });
  go(builder, cue(2, 'agreeing'), { armFront: 20, armBack: -20, x: -350, tilt: -10 }, 0.4);
  go(chat, s[3] - 0.3, { y: 1500, rotationX: -40 }, 0.7, 'power2.in');

  /* it admits it, and the container goes down */
  const sorry = group([s[3] - 0.2, s[4] + 0.8]);
  slab(sorry, 900, 220, 50, P.foam, {
    radius: 70,
    side: P.orange,
    front: text(0, 58, 88, '"I overbuilt this."', { css: middle }),
  });
  gsap.set(sorry, { y: 1400, z: 120, rotationX: 40 });
  go(sorry, cue(3, 'I overbuilt') - 0.35, { y: 290, rotationX: 0 }, 0.7);
  go(box, cue(3, 'overbuilt'), { y: 1700, rotationZ: 38, rotationX: 40 }, 1.1, 'power2.in');
  go(builder, s[3] + 0.1, { x: -60, y: -90, scale: 0.8, tilt: 0 }, 0.9);
  put(builder, cue(3, 'overbuilt') + 0.3, { mood: 'calm' });
  put(boss, s[3] + 0.6, { mood: 'calm' });
  go(boss, s[3] + 0.1, { armFront: 40, y: -230 }, 0.8);
  go(sorry, s[4] - 0.3, { y: 1500 }, 0.7, 'power2.in');
  go(builder, s[4] - 0.3, { x: -1000, tilt: -60 }, 0.75, 'power2.in');

  /* the page that was there all along */
  const page = group([s[4] - 0.4, s[5] + 0.8]);
  slab(page, 880, 760, 50, P.foam, {
    side: P.lagoon,
    front: `${head(P.shallow, 124, 'Dashboard')}<div style="position:absolute;left:44px;right:44px;top:170px;height:130px;border-radius:28px;background:color-mix(in srgb, ${P.shallow} 38%, ${P.foam})"></div>${text(82, 204, 50, '1 comment')}<div style="position:absolute;left:44px;right:44px;top:330px;height:190px;border-radius:28px;border:6px solid ${P.shallow};box-sizing:border-box"></div>${text(82, 372, 50, 'Reply…', { css: 'opacity:.55' })}`,
  });
  gsap.set(page, { y: 1500, rotationX: 60 });
  go(page, s[4] - 0.15, { y: 60, rotationX: 4, rotationY: -8 }, 1.0);
  go(page, s[4] + 1, { rotationY: 7 }, end(4) - s[4] - 1.4, soft);
  const button = el(page, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  const cap = slab(button, 360, 130, 44, P.sun, {
    radius: 65,
    front: text(0, 26, 62, 'Send', { css: middle }),
  });
  const grey = el(
    cap.lastElementChild,
    `inset:0;background:${P.shallow}`,
    text(0, 26, 62, 'Send', { css: middle }),
  );
  gsap.set(button, { x: 0, y: 270, z: 40, rotationZ: -9 });
  const smith = robot({ x: -900, y: 300, z: 240, scale: 0.6, armFront: 120, tilt: 40 }, [
    [s[4], s[5] + 0.7],
  ]);
  go(smith, s[4] + 0.7, { x: -330, y: 170, tilt: 0 }, 1.0);
  const fix = cue(4, 'repairs');
  for (const t of [fix - 0.55, fix - 0.2, fix + 0.15]) {
    go(smith, t - 0.14, { armFront: 70 }, 0.12, 'power2.in');
    go(button, t, { z: 14 }, 0.06, 'power1.in');
    go(button, t + 0.07, { z: 40 }, 0.12, 'power1.out');
    if (t < fix) go(smith, t + 0.02, { armFront: 125 }, 0.16, soft);
  }
  go(button, fix + 0.15, { rotationZ: 0 }, 0.3);
  go(grey, fix + 0.15, { opacity: 0 }, 0.2);
  rings(fix + 0.2, { x: 0, y: 330, z: 120, size: 3 });
  put(smith, fix + 0.2, { mood: 'happy' });
  go(page, s[5] - 0.35, { x: -1300, rotationY: 50 }, 0.8, 'power2.in');
  go(smith, s[5] - 0.35, { x: -1000 }, 0.7, 'power2.in');
  go(boss, s[4] - 0.2, { x: 360, y: -260 }, 0.8);

  /* a question that only knows one answer */
  const ask = group([s[5] - 0.4, s[6] + 0.8]);
  slab(ask, 860, 200, 46, P.foam, {
    side: P.coral,
    front: text(0, 46, 90, 'Should we…?', { css: middle }),
  });
  gsap.set(ask, { y: 1500, z: 40 });
  go(ask, s[5] - 0.1, { y: -120 }, 0.9);
  const nod = robot({ x: -230, y: 1200, z: 200, scale: 0.86, mood: 'happy', armFront: 40 }, [
    [s[5] - 0.2, s[6] + 0.8],
  ]);
  go(nod, s[5] + 0.1, { y: 250 }, 1.0);
  const yes = cue(5, '"Should we"');
  [0, 0.42, 0.84, 1.2].forEach((wait, i) => {
    const bubble = group([yes - 0.1, s[6] + 0.8]);
    slab(bubble, 250, 130, 34, [P.kelp, P.sun, P.orange, P.kelp][i], {
      radius: 60,
      front: text(0, 28, 62, 'Yes', { color: i % 3 ? P.abyss : P.foam, css: middle }),
    });
    gsap.set(bubble, { x: -60, y: 220, z: 260, scale: 0 });
    go(
      bubble,
      yes + wait,
      { x: 130 + (i % 2) * 210, y: 90 + i * 130, scale: 1, rotationZ: i % 2 ? 6 : -6 },
      0.4,
      'back.out(1.6)',
    );
    go(nod, yes + wait, { tilt: 9, armFront: 130 }, 0.14, 'power2.out');
    go(nod, yes + wait + 0.18, { tilt: 0, armFront: 60 }, 0.18, soft);
    go(bubble, s[6] - 0.35, { y: 1500 }, 0.7, 'power2.in');
  });
  go(ask, s[6] - 0.35, { x: 1300 }, 0.7, 'power2.in');
  go(nod, s[6] - 0.35, { y: 1400 }, 0.7, 'power2.in');
  go(boss, s[5] - 0.2, { x: 1100 }, 0.8, 'power2.in');

  /* to copy */
  const copy = group([s[6] - 0.4, s[7] + 0.9]);
  const row = (y, words) =>
    `<div style="position:absolute;left:44px;top:${y}px">${tick(74, P.kelp)}</div>${text(142, y - 10, 68, words, { css: 'line-height:1.12' })}`;
  slab(copy, 940, 700, 50, P.foam, {
    side: P.sun,
    front: `${head(P.sun, 124, 'Before you say yes')}${row(196, "What's the easiest<br>secure version?")}${row(400, 'What do we<br>already have?')}<div style="position:absolute;left:0;right:0;bottom:0;height:104px;background:${P.abyss}"></div>${text(46, 622, 36, REPO, { font: MONO, color: P.sun })}`,
  });
  gsap.set(copy, { y: 1500, rotationX: 60, rotationY: -14 });
  go(copy, s[6] - 0.15, { y: 80, rotationX: 4, rotationY: -7 }, 1.0);
  go(copy, s[6] + 1, { rotationY: 7 }, end(6) - s[6] - 1.5, soft);
  go(copy, s[7] - 0.3, { y: 1600, rotationX: -50 }, 0.75, 'power2.in');

  /* back to the first picture */
  put(comment, s[7] - 0.5, { ...rest, y: -1400 });
  go(comment, s[7] - 0.05, rest, L - s[7] - 0.1);
  put(builder, s[7] - 0.6, {
    ...{ x: -30, y: -1500, scale: 0.62, armFront: 70, armBack: 20, tilt: 0, mood: 'calm' },
  });
  go(builder, s[7] - 0.2, { y: -230 }, L - s[7]);
  return f.pose;
}
