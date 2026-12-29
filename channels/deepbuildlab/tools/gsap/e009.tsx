/**
 * Film 009 "It passed every test. Nobody watched.": a wall of green ticks, twelve real view counts, the line in our
 * first spec that explains them, and the tower that came after a harsh critic. Tower and bar stand to scale.
 */
import { pictures } from '../../build/factory/pictures';
import plan from '../../episodes/009-it-passed-every-test-nobody-watched/work/plan.json';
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

/** Views on YouTube of the episodes 001 to 012, read on 2026-12-29. */
const VIEWS = [199, 61, 68, 17, 16, 92, 175, 74, 15, 19, 10, 11];
const WINNER = 39611;
const FLOOR = 470;

export function film(root, { episode }) {
  const f = stage(root, plan, episode, {
    shift: (s) => s[7] + 0.6,
    second: (at) => ({ 6: at(6, 'forty') - 0.3 }),
  });
  const { s, L, cue, world, seen, group, go, put, diver, rings, extras } = f;

  /* the wall of tests; its middle has the shape of a person */
  const wall = group([-1, s[1] + 0.8], [s[5] - 0.4, s[6] + 0.8], [s[8] - 0.6, L + 1]);
  const cells = Array.from({ length: 40 }, (_, i) => {
    const x = 44 + (i % 8) * 103;
    const y = 160 + Math.floor(i / 8) * 103;
    return `<div class="cell" style="position:absolute;left:${x}px;top:${y}px;width:90px;height:90px;border-radius:20px;background:${P.kelp}"><div style="margin:13px">${tick(64)}</div></div>`;
  }).join('');
  slab(wall, 900, 700, 46, P.foam, {
    side: P.kelp,
    front: `${head(P.shallow, 124, 'Tests', 'all passed')}${cells}<svg class="gap" viewBox="0 0 300 500" width="300" height="500" style="position:absolute;left:300px;top:168px;opacity:0"><path d="M150 14a92 92 0 0 1 60 162c52 22 82 70 82 140v184H8V316c0-70 30-118 82-140A92 92 0 0 1 150 14Z" fill="${P.abyss}" stroke="${P.coral}" stroke-width="12" stroke-dasharray="30 18"/><text x="150" y="400" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="190" fill="${P.coral}">?</text></svg>`,
  });
  const REST = { x: 0, y: -90, z: -60, rotationX: 5, rotationY: -13, rotationZ: 0 };
  gsap.set(wall, REST);
  go(wall, 0, { rotationY: 10 }, s[1] - 0.2, soft);
  go(wall, s[1] - 0.2, { y: -1700, rotationX: -40 }, 0.9, 'power2.in');
  const tiles = [...wall.querySelectorAll('.cell')];
  tiles.forEach((cell, i) => {
    const t = 0.15 + (i % 8) * 0.06 + Math.floor(i / 8) * 0.09;
    go(cell, t, { scale: 1.16 }, 0.18, 'power2.out');
    go(cell, t + 0.18, { scale: 1 }, 0.35, soft);
  });

  /* the cinema: two rows of seats, one guest */
  const cinema = group([-1, s[1] + 0.8], [s[8] - 0.6, L + 1]);
  const seat = (x, y, z, dark) =>
    el(
      cinema,
      `left:${x - 66}px;top:${y}px;width:132px;height:190px;border-radius:40px 40px 14px 14px;background:${dark ? P.rust : P.coral};transform:translateZ(${z}px);box-shadow:inset 0 -26px 0 ${P.rust}`,
    );
  for (let i = 0; i < 6; i++) seat(-385 + i * 154, 285, 90, true);
  for (let i = 0; i < 7; i++) if (i !== 3) seat(-462 + i * 154, 390, 200, false);
  const guest = diver({ x: 0, y: 330, z: 210, scale: 0.56, kick: 0, armFront: 50, armBack: 50 }, [
    [-1, s[1] + 0.8],
    [s[8] - 0.6, L + 1],
  ]);
  go(cinema, s[1] - 0.2, { y: 1300 }, 0.85, 'power2.in');
  go(guest, s[1] - 0.2, { y: 1630 }, 0.85, 'power2.in');

  /* twelve episodes, as tall as their views */
  const bars = group([s[1] - 0.4, s[3] + 0.7]);
  const grow = VIEWS.map((v, i) => {
    const high = (v / 199) * 640;
    const best = i === 0;
    const bar = el(bars, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    slab(bar, 62, high, 46, best ? P.sun : P.shallow, {
      radius: 12,
      side: best ? P.orange : P.lagoon,
    });
    const label = el(
      bars,
      `left:-60px;top:-60px;width:120px;text-align:center;font:800 ${best ? 64 : 34}px/1 'Bricolage Grotesque';color:${best ? P.sun : P.foam}`,
      String(v),
    );
    const p = { k: 0.001 };
    const t = s[1] + 0.15 + i * 0.06;
    go(p, t, { k: 1 }, 1.0);
    return () => {
      const x = -429 + i * 78;
      gsap.set(bar, { x, y: FLOOR - (high * p.k) / 2, scaleY: p.k });
      gsap.set(label, {
        x,
        y: FLOOR - high * p.k - (best ? 24 : 0),
        z: 30,
        opacity: Math.min(1, p.k * 2),
      });
    };
  });
  el(
    bars,
    `left:-480px;top:${FLOOR}px;width:960px;height:14px;border-radius:7px;background:${P.foam}`,
  );
  extras.push((t) => {
    if (t > s[1] - 0.5 && t < s[3] + 0.8) for (const move of grow) move();
  });
  gsap.set(bars, { x: 0, y: 0, z: 0, rotationY: -20 });
  go(bars, s[1] - 0.2, { rotationY: 10 }, s[2] - s[1] - 0.2, soft);
  go(bars, s[2] - 0.1, { rotationY: 0, scale: 0.55, y: 215, z: 260 }, 1.1);
  go(bars, s[3] - 0.35, { y: 1600 }, 0.85, 'power2.in');

  /* the splendid machine behind them */
  [
    ['Specs', cue(2, 'right') - 0.1, P.lagoon, P.reef, 560],
    ['Plans', cue(2, 'specs') + 0.1, P.orange, P.rust, 700],
    ['Tests', cue(2, 'plans') + 0.3, P.kelp, P.reef, 860],
  ].forEach(([name, t, color, side, high]: [string, number, string, string, number], i) => {
    const block = group([s[2] - 0.2, s[3] + 0.8]);
    slab(block, 300, high, 120, color, {
      side,
      front: `${text(0, 36, 76, name, { css: 'right:0;text-align:center', color: P.foam })}<div style="position:absolute;left:85px;top:150px;width:130px;height:130px;border-radius:50%;background:${i === 2 ? P.foam : P.kelp}"><div style="margin:20px">${tick(90, i === 2 ? P.kelp : P.foam)}</div></div>`,
    });
    gsap.set(block, { x: (i - 1) * 330, y: 1700, z: -160, rotationY: (1 - i) * 10 });
    go(block, t - 0.35, { y: 400 - high / 2 }, 0.85);
    go(block, s[3] - 0.35 + i * 0.05, { y: 1900 }, 0.85, 'power2.in');
  });

  /* the first spec, with the line nobody looked at */
  const paper = group([s[3] - 0.4, s[5] + 0.8]);
  const bullets = [
    'Autonomous topic selection …',
    'API-driven upload in v1 …',
    'Additional channels …',
    'Monetization strategy or',
  ];
  slab(paper, 900, 800, 46, P.foam, {
    side: P.shallow,
    front: `${head(P.shallow, 124, 'Our first spec', '2026-12-09')}${text(46, 166, 74, 'Non-goals')}${bullets.map((b, i) => text(46, 300 + i * 88, 46, `- ${b}`, { font: MONO })).join('')}<div class="mark" style="position:absolute;left:84px;top:636px;width:0;height:72px;border-radius:14px;background:${P.sun}"></div>${text(102, 640, 46, 'audience growth tactics.', { font: MONO })}`,
  });
  gsap.set(paper, { y: 1500, rotationX: 60, rotationY: 18 });
  go(paper, s[3] + 0.12, { y: 10, rotationX: 7, rotationY: 13 }, 1.05);
  go(paper, s[3] + 1.2, { rotationY: -6, rotationX: 0 }, cue(3, 'audience') - s[3] - 1.7, soft);
  go(paper, cue(3, 'audience') - 0.45, { z: 190, y: -20, rotationY: 0 }, 1.15);
  go(paper.querySelector('.mark'), cue(3, 'audience') - 0.05, { width: 462 }, 0.6);
  go(paper, s[4] - 0.05, { z: 0, y: 10, rotationY: 8 }, 0.95);
  const agent = diver(
    { x: 1000, y: 200, z: 190, scale: 0.68, flip: true, mood: 'happy', armFront: 60 },
    [[s[4] - 0.2, s[5] + 0.7]],
    { suit: P.kelp },
  );
  go(agent, s[4] - 0.05, { x: 380, y: 330 }, 0.95);
  const stamp = el(paper, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  slab(stamp, 270, 270, 34, P.kelp, {
    radius: 135,
    front: `<div style="margin:40px">${tick(190)}</div>`,
  });
  const hit = cue(4, 'exactly') + 0.1;
  gsap.set(stamp, { x: 215, y: -100, z: 800, scale: 1.5, opacity: 0, rotationZ: -30 });
  put(stamp, hit - 0.2, { opacity: 1 });
  go(stamp, hit - 0.2, { z: 44, scale: 1, rotationZ: -8 }, 0.32, 'power3.in');
  go(agent, hit - 0.2, { armFront: 125 }, 0.3, 'power2.in');
  rings(hit + 0.12, { x: 215, y: -90, z: 90, color: P.kelp });
  go(paper, s[5] - 0.35, { x: -1300, rotationY: 60 }, 0.8, 'power2.in');
  go(agent, s[5] - 0.35, { x: 1200, tilt: -60 }, 0.8, 'power2.in');

  /* what the wall does not test */
  put(wall, s[5] - 0.35, { x: 1300, y: 0, z: 0, rotationX: 0, rotationY: -60 });
  go(wall, s[5] - 0.2, { x: 0, rotationY: -8 }, 1.0);
  go(wall, s[5] + 0.85, { rotationY: 8, z: 90 }, s[6] - s[5] - 1.1, soft);
  const hole = cue(5, 'except') + 0.05;
  tiles.forEach((cell, i) => {
    const middle = i % 8 > 1 && i % 8 < 6;
    if (!middle) return;
    go(
      cell,
      hole + (i % 5) * 0.05,
      { y: 900, rotation: (i % 3) * 40 - 40, opacity: 0 },
      0.75,
      'power2.in',
    );
    put(cell, s[7], { y: 0, rotation: 0, opacity: 1 });
  });
  const gap = wall.querySelector('.gap');
  go(gap, hole + 0.35, { opacity: 1 }, 0.4);
  put(gap, s[7], { opacity: 0 });
  go(wall, s[6] - 0.3, { y: -1700, rotationX: -40 }, 0.8, 'power2.in');

  /* the critic: four real films, crossed out */
  const next = cue(6, 'The next') - 0.1;
  const critic = diver(
    { x: 900, y: -250, z: 260, scale: 0.6, flip: true, mood: 'strain', armFront: 100 },
    [[s[6] - 0.2, next + 0.7]],
    {
      suit: P.coral,
      extra: ({ scale, armFront }) => {
        const a = (armFront * Math.PI) / 180;
        return (
          <g
            transform={`scale(${-scale} ${scale}) translate(${38 + Math.sin(a) * 98} ${112 + Math.cos(a) * 98}) rotate(40)`}
          >
            <rect x={-14} y={-120} width={28} height={130} rx={6} fill={P.foam} />
            <path d="M -14 10 L 14 10 L 0 46 Z" fill={P.coral} />
          </g>
        );
      },
    },
  );
  const tear = (next - s[6] - 0.9) / 4;
  pictures.flat.forEach((p, i) => {
    const card = group([s[6] - 0.4, next + 0.9]);
    slab(card, 262, 466, 26, P.foam, {
      radius: 28,
      side: P.shallow,
      front: `<div style="position:absolute;inset:10px;border-radius:20px;overflow:hidden">${img(p)}</div><svg viewBox="0 0 262 466" width="262" height="466" style="position:absolute;left:0;top:0"><path class="x" d="M46 130 L216 336 M216 130 L46 336" pathLength="2" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="${P.coral}" stroke-width="34" stroke-linecap="butt"/></svg>`,
    });
    const x = i % 2 ? 160 : -160;
    const y = i < 2 ? -236 : 256;
    gsap.set(card, { x, y: y + 1500, rotationX: 50, rotationZ: i % 2 ? 3 : -3 });
    go(card, s[6] - 0.2 + i * 0.07, { y, rotationX: 0 }, 0.9);
    const t = s[6] + 0.8 + i * tear;
    go(critic, t - 0.45, { x: x + 215, y: y - 90 }, 0.45);
    go(critic, t, { armFront: 70 }, 0.14, soft);
    go(critic, t + 0.14, { armFront: 105 }, 0.14, soft);
    go(card.querySelector('.x'), t, { attr: { 'stroke-dashoffset': 0 } }, 0.32, 'power1.inOut');
    go(
      card,
      next - 0.05 + i * 0.04,
      { y: y + 1600, rotationZ: i % 2 ? 50 : -50 },
      0.75,
      'power2.in',
    );
  });
  go(critic, next - 0.05, { x: 1200, tilt: -50 }, 0.7, 'power2.in');

  /* the next film, to scale with the best episode of the show */
  const SMALL = 10;
  const TALL = (WINNER / 199) * SMALL;
  const chart = group([next - 0.1, s[7] + 0.8]);
  const tower = el(chart, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  slab(tower, 440, TALL, 200, P.kelp, {
    side: P.reef,
    radius: 24,
    front: `<div style="position:absolute;left:30px;top:${TALL - 830}px;width:380px;height:560px;border-radius:26px;overflow:hidden">${img(pictures.winner)}</div>${text(0, TALL - 250, 92, '39,000', { color: P.foam, css: 'right:0;text-align:center' })}${text(0, TALL - 142, 50, 'views in a day', { color: P.foam, css: 'right:0;text-align:center' })}`,
  });
  const stub = el(chart, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  slab(stub, 300, SMALL, 200, P.shallow, { side: P.lagoon, radius: 4 });
  gsap.set(stub, { x: -290, y: FLOOR - SMALL / 2 });
  const best = el(
    chart,
    `left:-440px;width:300px;top:${FLOOR - 190}px;text-align:center;font:800 92px/1 'Bricolage Grotesque';color:${P.foam}`,
    `199<div style="font-size:50px">views</div>`,
  );
  el(
    chart,
    `left:-480px;top:${FLOOR}px;width:960px;height:14px;border-radius:7px;background:${P.foam}`,
  );
  void best;
  // It grows out of the floor: what is still below stays hidden.
  const mask = { up: 0 };
  extras.push((t) => {
    if (t < next - 0.2 || t > s[7] + 0.9) return;
    gsap.set(tower, { x: 215, y: FLOOR + TALL / 2 - mask.up * TALL });
    for (const layer of tower.firstElementChild.children as HTMLCollectionOf<HTMLElement>)
      layer.style.clipPath = `inset(0 0 ${(1 - mask.up) * 100}% 0)`;
  });
  gsap.set(chart, { y: 900, rotationY: 14 });
  go(chart, next + 0.15, { y: 0 }, 0.85);
  go(mask, next + 0.75, { up: 1 }, 1.7);
  go(chart, next + 1, { rotationY: -10 }, s[7] - next - 1.2, soft);
  go(chart, s[7] - 0.35, { y: 2600 }, 0.9, 'power2.in');

  /* the line to copy */
  const lines = ['1. Who has to care?', '2. Ask them in week one.'];
  const next1 = group([s[7] - 0.4, L + 0.1]);
  slab(next1, 930, 640, 46, P.foam, {
    side: P.sun,
    front: `${head(P.sun, 124, 'My next spec')}${lines.map((l, i) => text(46, 206 + i * 140, 58, `<span class="type" data-l="${l}"></span>`, { font: MONO })).join('')}<div style="position:absolute;left:0;right:0;bottom:0;height:112px;background:${P.abyss}"></div>${text(46, 552, 37, REPO, { font: MONO, color: P.sun })}`,
  });
  const starts = [cue(7, 'spec'), cue(7, 'And ask') - 0.3];
  const typed = [...next1.querySelectorAll<HTMLElement>('.type')];
  extras.push((t) => {
    typed.forEach((node, i) => {
      const p = Math.min(1, Math.max(0, (t - starts[i]) / 1.1));
      node.innerHTML = `${node.dataset.l.slice(0, Math.floor(p * node.dataset.l.length))}${p > 0 && p < 1 ? `<span style="color:${P.coral}">▌</span>` : ''}`;
    });
  });
  // It comes in front of the tower, which is still leaving.
  gsap.set(next1, { y: 1500, z: 420, rotationX: 60, rotationY: 18 });
  go(next1, s[7] + 0.45, { z: 0 }, 0.8, soft);
  go(next1, s[7] - 0.15, { y: 0, rotationX: 5, rotationY: 9 }, 1.05);
  go(next1, s[7] + 0.95, { rotationY: -7, rotationX: 0 }, s[8] - s[7] - 1.7, soft);
  go(next1, s[8] - 0.6, { y: 1600, z: 300, rotationX: -50 }, 0.8, 'power2.in');

  /* and the cinema again */
  put(wall, s[8] - 0.6, { x: 0, y: -1800, z: -500, rotationX: 40, rotationY: -40 });
  go(wall, s[8] - 0.35, REST, L - s[8] + 0.35);
  put(cinema, s[8] - 0.6, { y: 1300 });
  go(cinema, s[8] - 0.05, { y: 0 }, L - s[8] + 0.05);
  put(guest, s[8] - 0.6, { y: 1630 });
  go(guest, s[8] - 0.05, { y: 330 }, L - s[8] + 0.05);
  void world;
  void seen;
  return f.pose;
}
