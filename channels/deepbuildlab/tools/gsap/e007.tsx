/**
 * Film 007 "My first commit had no code": the first commit, the fake first video, the line in the plan that made it
 * possible, and the prompt to copy. The cards are the real dry run (tools/gsap/pictures.mjs).
 */
import { pictures } from '../../build/factory/pictures';
import plan from '../../episodes/007-my-first-commit-had-no-code/work/plan.json';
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
  smooth,
  soft,
  stage,
  text,
} from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[7] + 0.9 });
  const { s, L, cue, world, seen, group, go, put, diver, rings, extras } = f;

  /* the first commit: three files, no code */
  const row = (y, name, plus) =>
    `<div style="position:absolute;left:40px;right:40px;top:${y}px;height:112px;border-radius:22px;background:color-mix(in srgb, ${P.shallow} 38%, ${P.foam})"></div>${text(74, y + 30, 44, name, { font: MONO })}${text(0, y + 28, 46, plus, { font: MONO, color: P.kelp, css: 'left:auto;right:74px' })}`;
  const commit = group([-1, s[1] + 0.9], [s[7], L + 1]);
  slab(commit, 900, 800, 46, P.foam, {
    side: P.sun,
    front:
      head(P.sun, 124, 'First commit', 'df23715') +
      row(160, 'spec.md', '+182') +
      row(290, 'plan.md', '+423') +
      row(420, 'first-script.md', '+70') +
      text(48, 610, 74, 'Lines of code') +
      text(0, 540, 190, '0', { color: P.coral, css: 'left:auto;right:64px' }),
  });
  const REST = { x: 0, y: -10, z: 0, rotationX: 9, rotationY: -17, rotationZ: -2 };
  gsap.set(commit, REST);
  go(commit, 0, { rotationY: 9, rotationX: 2, rotationZ: 1 }, s[1] - 0.15, soft);
  go(commit, s[1] - 0.15, { rotationX: -82, y: 1500, z: -300 }, 0.95, 'power2.in');
  const me = diver({ x: -330, y: 470, scale: 0.78, mood: 'happy', armFront: 150, armBack: 165 }, [
    [-1, s[1] + 0.8],
    [s[7] + 1.2, L + 1],
  ]);
  go(me, 0.2, { armFront: 95, armBack: 60 }, 1.3, soft);
  go(me, s[1] - 0.1, { x: -900, y: 200, tilt: -60 }, 0.8, 'power2.in');

  /* the worst video ever: it plays, then all its cards jump out */
  const phone = group([s[1] - 0.4, s[2]]);
  slab(phone, 520, 900, 40, P.abyss, {
    radius: 62,
    front: `<div class="film" style="position:absolute;inset:20px;border-radius:46px;overflow:hidden">${pictures.dry.map((p) => img(p, 'visibility:hidden')).join('')}<div style="position:absolute;left:34px;right:34px;bottom:36px;height:12px;border-radius:6px;background:${P.foam}55"><div class="bar" style="height:100%;border-radius:6px;background:${P.coral};width:0"></div></div></div>`,
  });
  const frames = [...phone.querySelectorAll('img')];
  const bar = phone.querySelector<HTMLElement>('.bar');
  const burst = cue(1, 'Fifteen') - 0.1;
  gsap.set(phone, { y: -1700, rotationX: 60, rotationY: -30 });
  go(phone, s[1] - 0.3, { y: 10, rotationX: 4, rotationY: 14 }, 1.05);
  go(phone, s[1] + 0.75, { rotationY: -8 }, burst - s[1] - 0.75, soft);
  go(phone, burst, { z: -900, scale: 0.6, y: 60 }, 0.8);
  extras.push((t) => {
    const p = smoothLine(s[1] + 0.35, burst + 0.1, t);
    const n = Math.min(14, Math.floor(p * 15));
    frames.forEach((x, i) => {
      x.style.visibility = i === n && phone.style.display !== 'none' ? 'visible' : 'hidden';
    });
    bar.style.width = `${p * 100}%`;
  });

  const leave = s[2] - 0.15;
  const gone = s[3] + 0.5;
  const WAY = 640;
  const cards = pictures.dry.map((p, i) => {
    const card = group([burst - 0.05, gone]);
    slab(card, 162, 288, 12, P.sun, { radius: 20, front: img(p), side: P.orange });
    const x = ((i % 5) - 2) * 186;
    const y = (Math.floor(i / 5) - 1) * 306 + 20;
    gsap.set(card, { x: 0, y: 10, z: -60, scale: 0.4, rotationZ: 0 });
    go(card, burst + i * 0.025, { x, y, z: 0, scale: 1 }, 0.85);
    const wave = cue(1, 'beep') + (Math.abs((i % 5) - 2) + Math.abs(Math.floor(i / 5) - 1)) * 0.05;
    go(card, wave, { z: 130 }, 0.16, 'power2.out');
    go(card, wave + 0.16, { z: 0 }, 0.4, soft);
    // into the queue, then through the three stations
    const start = -470 - i * WAY * 0.33;
    const j = leave + 0.02 * i;
    go(card, j, { x: start, y: 60, scale: 0.86 }, 0.85);
    put(card, j + 0.86, {});
    f.tl.to(
      card,
      { x: `+=${WAY * 5.1}`, duration: gone - leave - 1.15, ease: 'power1.in' },
      10 + leave + 1.15,
    );
    return card;
  });
  rings(cue(1, 'beep'), { color: P.coral, z: 160, size: 5 });

  /* three stations */
  const line = group([leave, gone]);
  go(world, leave, { rotationY: -31, rotationX: -9, z: -190 }, 1.2);
  go(world, s[3] - 0.45, { rotationY: 0, rotationX: 0, z: 0 }, 1.0);
  const belt = el(
    line,
    `left:-1500px;top:206px;width:3000px;height:230px;background:linear-gradient(90deg, ${P.reef}, ${P.lagoon} 50%, ${P.reef});transform:rotateX(90deg);border-radius:40px`,
  );
  gsap.set(belt, { opacity: 0 });
  go(belt, leave + 0.2, { opacity: 1 }, 0.5);
  ['Render', 'Sound', 'Check'].forEach((name, i) => {
    const gate = el(line, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    const x = -290 + i * 330;
    for (let k = -5; k <= 5; k++)
      el(
        gate,
        `left:-190px;top:-190px;width:380px;height:430px;box-sizing:border-box;border:34px solid ${Math.abs(k) === 5 ? P.sun : P.orange};border-bottom:0;border-radius:70px 70px 0 0;transform:translateX(${k * 5}px) rotateY(90deg)`,
      );
    const sign = el(
      gate,
      `left:-150px;width:300px;top:-330px;height:104px;border-radius:52px;background:${P.foam};transform:rotateY(24deg)`,
      `<div class="lamp" style="position:absolute;left:14px;top:14px;width:76px;height:76px;border-radius:50%;background:${P.shallow}"></div>${text(108, 20, 52, name)}`,
    );
    gsap.set(gate, { x, y: 1300 });
    go(gate, leave + 0.15 + i * 0.12, { y: 0 }, 0.95);
    const lit = leave + 1.45 + i * 0.36;
    go(
      sign.querySelector('.lamp'),
      lit,
      { backgroundColor: P.kelp, scale: 1.12 },
      0.2,
      'power2.out',
    );
    go(gate, s[3] - 0.35 + i * 0.05, { y: 1500 }, 0.8, 'power2.in');
  });

  /* the plan: 675 lines run by and stop at the one that mattered */
  const tasks = [
    'Look bible',
    'Shot list for episode 1',
    'Toolchain',
    'Types and schema',
    'Episode manifest',
    'Contact sheet',
    'Captions',
    'Visuals',
    'Audio mix',
    'QA script',
    'End-to-end dry run',
  ];
  const rand = (n) => 260 + ((n * 7919) % 430);
  let sheetHtml = '';
  let y = 40;
  tasks.forEach((name, i) => {
    sheetHtml += text(44, y, 50, `Task ${i + 1}: ${name}`);
    y += 84;
    for (let k = 0; k < (i === 10 ? 1 : 4); k++, y += 42)
      sheetHtml += `<div style="position:absolute;left:44px;top:${y}px;width:${rand(i * 5 + k)}px;height:20px;border-radius:10px;background:${P.shallow}"></div>`;
    y += 44;
  });
  const LINE = y - 12;
  sheetHtml += `<div class="mark" style="position:absolute;left:32px;top:${LINE + 60}px;width:0;height:66px;border-radius:14px;background:${P.sun}"></div>${text(44, LINE, 44, '… mixes a voice, and passes QA', { font: MONO })}${text(44, LINE + 64, 44, 'without any human assets.', { font: MONO })}`;
  for (let k = 0; k < 9; k++)
    sheetHtml += `<div style="position:absolute;left:44px;top:${LINE + 180 + k * 46}px;width:${rand(k + 90)}px;height:20px;border-radius:10px;background:${P.shallow}"></div>`;
  const sheet = group([s[3] - 0.5, s[5] + 0.8]);
  slab(sheet, 900, 820, 46, P.foam, {
    side: P.shallow,
    front: `<div class="roll" style="position:absolute;left:0;top:124px;width:100%;height:3000px">${sheetHtml}</div>${head(P.shallow, 124, 'The plan', '<span class="n">0</span> lines')}`,
  });
  const roll = sheet.querySelector('.roll');
  const count = { n: 0 };
  const number = sheet.querySelector('.n');
  const stop = s[4] + 0.1;
  // It comes in front of the stations, which are still leaving.
  gsap.set(sheet, { y: 1500, z: 520, rotationX: 60, rotationY: 20 });
  go(sheet, s[3] + 0.45, { z: 0 }, 0.8, soft);
  go(sheet, s[3] - 0.4, { y: 0, rotationX: 8, rotationY: 12 }, 1.05);
  go(sheet, s[3] + 0.7, { rotationY: -10, rotationX: 3 }, 1.7, soft);
  go(roll, s[3] - 0.1, { y: -(LINE - 250) }, stop - s[3] + 0.5, 'power2.inOut');
  go(count, s[3] - 0.1, { n: 675 }, stop - s[3] + 0.2, 'power2.inOut');
  extras.push(() => {
    number.textContent = String(Math.round(count.n));
  });
  go(sheet, s[4] + 0.6, { rotationY: 5, rotationX: 0, z: 190 }, 1.5);
  go(sheet.querySelector('.mark'), cue(4, 'without') - 0.1, { width: 700 }, 0.9);
  go(sheet, s[5] - 0.3, { y: -1700, rotationX: -50 }, 0.95, 'power2.in');

  /* two lanes: one paints, one builds */
  const lanes = [s[5] - 0.4, s[6] + 0.7] as [number, number];
  const mine = group(lanes);
  slab(mine, 400, 640, 40, P.foam, {
    side: P.orange,
    front: `${head(P.orange, 100, 'Me')}<div class="paint" style="position:absolute;left:24px;right:24px;top:124px;bottom:24px;border-radius:22px;overflow:hidden;clip-path:inset(0 0 100% 0)">${img(pictures.real[1])}</div>`,
  });
  const theirs = group(lanes);
  slab(theirs, 400, 640, 40, P.foam, { side: P.kelp, front: head(P.kelp, 100, 'Agent') });
  gsap.set(mine, { x: -1100, y: -60, rotationY: 50 });
  gsap.set(theirs, { x: 1100, y: -60, rotationY: -50 });
  go(mine, s[5] - 0.05, { x: -235, rotationY: 13 }, 1.05);
  go(theirs, s[5] + 0.05, { x: 235, rotationY: -13 }, 1.05);
  ['Captions', 'Pictures', 'Sound', 'Check'].forEach((name, i) => {
    const part = el(theirs, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    slab(part, 330, 104, 44, i % 2 ? P.sun : P.shallow, {
      radius: 22,
      front: text(28, 24, 46, name),
    });
    gsap.set(part, { x: 0, y: -1300, z: 50, rotationZ: i % 2 ? 24 : -24 });
    go(part, s[5] + 1.0 + i * 0.62, { y: 236 - i * 118, rotationZ: 0 }, 0.75);
  });
  go(
    mine.querySelector('.paint'),
    s[5] + 1.0,
    { clipPath: 'inset(0 0 0% 0)' },
    s[6] - s[5] - 1.7,
    soft,
  );
  const painter = diver({ x: -900, y: 100, z: 130, scale: 0.62, armFront: 130, tilt: 8 }, [lanes]);
  const builder = diver(
    { x: 950, y: 420, z: 130, scale: 0.62, flip: true, armFront: 160, armBack: 150 },
    [lanes],
    { suit: P.kelp },
  );
  go(painter, s[5] + 0.3, { x: -400, y: -170 }, 1.0);
  go(painter, s[5] + 1.3, { y: 330, armFront: 75 }, s[6] - s[5] - 2.0, soft);
  go(builder, s[5] + 0.4, { x: 395, y: 330 }, 1.0);
  go(mine, s[6] - 0.3, { x: -1200, rotationY: 60 }, 0.8, 'power2.in');
  go(theirs, s[6] - 0.25, { x: 1200, rotationY: -60 }, 0.8, 'power2.in');
  go(painter, s[6] - 0.3, { x: -1100, tilt: -50 }, 0.7, 'power2.in');
  go(builder, s[6] - 0.25, { x: 1100, tilt: -50 }, 0.7, 'power2.in');

  /* the fake cards turn over: real pictures */
  pictures.real.forEach((p, i) => {
    const card = group([s[6] - 0.4, s[7] + 0.8]);
    slab(card, 296, 526, 26, P.sun, {
      radius: 30,
      front: img(pictures.dry[i]),
      back: img(p),
      side: P.orange,
    });
    gsap.set(card, { x: (i - 1) * 322, y: 1500, rotationX: -30, rotationY: (1 - i) * 9 });
    go(card, s[6] - 0.25 + i * 0.09, { y: 20, rotationX: 0 }, 0.9);
    go(card, s[6] + 0.95 + i * 0.28, { rotationX: 180 }, 0.95);
    go(card, s[6] + 0.95 + i * 0.28, { z: 200 }, 0.4, 'power2.out');
    go(card, s[6] + 1.35 + i * 0.28, { z: 0 }, 0.55, soft);
    go(card, s[7] - 0.3 + i * 0.05, { y: -1700 }, 0.85, 'power2.in');
  });
  const credit = seen(el(world, 'left:-400px;width:800px;top:330px;text-align:center'), [
    s[6] + 1,
    s[7] + 0.2,
  ]);
  credit.innerHTML = `<span style="display:inline-block;padding:14px 30px;border-radius:99px;background:${P.abyss};color:${P.foam};font:700 32px/1.2 ${MONO}">Pictures from the same show</span>`;
  gsap.set(credit, { opacity: 0 });
  go(credit, s[6] + 1.5, { opacity: 1 }, 0.4);
  go(credit, s[7] - 0.35, { opacity: 0 }, 0.3);

  /* the prompt to copy */
  const prompt = [
    'What can you finish',
    'without me?',
    'Put a fake there and',
    'run it end to end.',
  ];
  const term = group([s[7] - 0.4, L + 0.1]);
  slab(term, 930, 700, 46, P.foam, {
    side: P.lagoon,
    front: `${head(P.shallow, 124, 'Ask your agent')}${prompt.map((l, i) => text(46, 170 + i * 92, 62, `<span class="type" data-l="${l}"></span>`, { font: MONO })).join('')}<div style="position:absolute;left:0;right:0;bottom:0;height:112px;background:${P.abyss}"></div>${text(46, 612, 37, REPO, { font: MONO, color: P.sun })}`,
  });
  const typed = [...term.querySelectorAll<HTMLElement>('.type')];
  const from = cue(7, 'what') - 0.1;
  const until = s[8] - 1.9;
  const total = prompt.join('').length;
  extras.push((t) => {
    let left = Math.floor(smoothLine(from, until, t) * total);
    for (const node of typed) {
      const l = node.dataset.l;
      const n = Math.min(l.length, left);
      const caret = n < l.length && (left > 0 || node === typed[0]) && t < until;
      node.innerHTML = l.slice(0, n) + (caret ? `<span style="color:${P.coral}">▌</span>` : '');
      left = Math.max(0, left - l.length);
      if (caret) left = 0;
    }
  });
  gsap.set(term, { y: 1500, rotationX: 60, rotationY: -20 });
  go(term, s[7] - 0.25, { y: 0, rotationX: 5, rotationY: -9 }, 1.05);
  go(term, s[7] + 0.85, { rotationY: 6, rotationX: 0 }, s[8] - s[7] - 1.4, soft);
  go(term, s[8] - 0.7, { y: 1500, z: 300, rotationX: -50 }, 0.75, 'power2.in');

  /* back to the first commit */
  put(commit, s[7] + 0.2, {
    x: 0,
    y: -1800,
    z: -700,
    rotationX: 40,
    rotationY: -40,
    rotationZ: -2,
  });
  go(commit, s[8] - 0.35, REST, L - s[8] + 0.35);
  put(me, s[7] + 1, { x: -1000, y: 700, tilt: 40, armFront: 95, armBack: 60 });
  go(me, s[8] - 0.35, { x: -330, y: 470, tilt: 0, armFront: 150, armBack: 165 }, L - s[8] + 0.35);
  void cards;
  void smooth;
  return f.pose;
}

/** Even speed from 0 to 1. */
const smoothLine = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
