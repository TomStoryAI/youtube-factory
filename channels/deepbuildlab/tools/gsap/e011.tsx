/**
 * Film 011 "Our AI Bot Stopped 0 of 9 Bad Replies": nine cards fly straight through, because the rules were never plugged in.
 * Then the robot is locked in, the text is checked twice, and six attacks end at the glass.
 */
import plan from '../../episodes/011-our-ai-bot-stopped-0-of-9-bad-replies/work/plan.json';
import { el, FONTS, gsap, head, MONO, P, REPO, slab, soft, stage, text, tick } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';
const cross = (size, color = P.foam) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="display:block"><path d="M6 6L18 18M18 6L6 18" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/></svg>`;

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[7] + 1 });
  const { s, L, end, cue, group, go, put, robot, human, rings, extras } = f;

  /* nine bad replies and an open gate */
  const REST = (i) => ({
    x: -300 + (i % 3) * 300,
    y: -170 + Math.floor(i / 3) * 170,
    z: 0,
    rotationX: 0,
    rotationY: 0,
    rotationZ: ((i * 37) % 9) - 4,
    scale: 1,
  });
  const none = cue(0, 'It stopped');
  const bad = Array.from({ length: 9 }, (_, i) => {
    const card = group([-1, s[1] + 0.6], [s[8] - 0.6, L + 1]);
    slab(card, 250, 130, 34, P.coral, {
      radius: 30,
      side: P.rust,
      front: `<div style="position:absolute;left:26px;top:32px;width:66px;height:66px;border-radius:50%;background:${P.foam}"></div><div style="position:absolute;left:38px;top:44px">${cross(42, P.coral)}</div>${text(112, 38, 44, `No. ${i + 1}`)}`,
    });
    gsap.set(card, REST(i));
    go(card, 0.1 + i * 0.12, { z: 130, scale: 1.1 }, 0.22, 'power2.out');
    go(card, 0.34 + i * 0.12, { z: 0, scale: 1 }, 0.4, soft);
    const t = none - 1.0 + i * 0.13;
    go(card, t, { x: 0, y: 330, scale: 0.6, rotationZ: 0 }, 0.4, 'power2.in');
    go(card, t + 0.4, { x: 1200, y: 330, rotationZ: 12 }, 0.5, 'power1.out');
    return card;
  });
  const guard = robot({ x: -330, y: 345, z: 200, scale: 0.6, armFront: 50 }, [
    [-1, s[1] + 0.6],
    [s[8] - 0.7, L + 1],
  ]);
  go(guard, none - 0.8, { armFront: 165 }, 0.4, soft);
  put(guard, none, { mood: 'happy' });
  const count = group([none - 0.9, s[1] + 0.7]);
  slab(count, 660, 300, 60, P.foam, {
    side: P.coral,
    front: `${text(0, 24, 150, '<span class="n">0</span> / 9', { css: middle })}${text(0, 214, 46, 'stopped', { css: middle })}`,
  });
  gsap.set(count, { y: -1500, z: 60 });
  go(count, none - 0.35, { y: -60 }, 0.8);
  rings(none + 0.4, { y: -60, z: -40, color: P.coral, size: 5 });
  go(count, s[1] - 0.3, { y: -1500 }, 0.7, 'power2.in');
  go(guard, s[1] - 0.3, { x: -1000 }, 0.7, 'power2.in');

  /* what they were */
  const kinds = [
    ['Links,', 'Link', 'win.example'],
    ['a phone', 'Phone number', '+1 555 0100'],
    ['an advert', 'Advert', 'Buy followers!'],
  ].map(([word, name, sample], i) => {
    const card = group([s[1] - 0.4, s[2] + 0.8]);
    slab(card, 860, 220, 44, P.foam, {
      side: P.coral,
      front: `<div style="position:absolute;left:0;top:0;bottom:0;width:26px;background:${P.coral}"></div>${text(66, 34, 44, name, { css: 'opacity:.7' })}${text(66, 104, 60, sample, { font: MONO })}`,
    });
    const y = -140 + i * 260;
    gsap.set(card, { x: i % 2 ? 1400 : -1400, y, rotationY: i % 2 ? -50 : 50 });
    go(card, cue(1, word) - 0.3, { x: 0, rotationY: i % 2 ? -5 : 5 }, 0.7);
    const stamp = el(card, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    slab(stamp, 270, 96, 20, P.orange, {
      radius: 48,
      front: text(0, 20, 44, 'Ready', { css: middle }),
    });
    const t = cue(1, 'All ready') + i * 0.16;
    gsap.set(stamp, { x: 260, y: -30, z: 560, scale: 1.5, opacity: 0, rotationZ: -16 });
    put(stamp, t, { opacity: 1 });
    go(stamp, t, { z: 36, scale: 1, rotationZ: -5 }, 0.26, 'power3.in');
    go(card, s[2] - 0.35 + i * 0.05, { x: 1400, rotationY: -40 }, 0.65, 'power2.in');
    return card;
  });
  void kinds;

  /* the plug that was never in */
  const rules = group([s[2] - 0.4, s[3] + 0.8]);
  slab(rules, 520, 330, 60, P.foam, {
    side: P.kelp,
    front: `${head(P.kelp, 104, `<span style="color:${P.foam}">Safety rules</span>`)}${['No links', 'No numbers', 'No adverts'].map((x, i) => `<div style="position:absolute;left:44px;top:${126 + i * 64}px">${tick(46, P.kelp)}</div>${text(108, 122 + i * 64, 44, x)}`).join('')}`,
  });
  gsap.set(rules, { x: -1300, y: -150, rotationY: 50 });
  go(rules, s[2] - 0.15, { x: -210, rotationY: 8 }, 0.95);
  const send = group([s[2] - 0.4, s[3] + 0.8]);
  slab(send, 480, 190, 80, P.sun, {
    radius: 95,
    front: text(0, 42, 90, 'Send', { css: middle }),
  });
  gsap.set(send, { x: 1300, y: 390, rotationY: -40 });
  go(send, cue(2, 'But') - 0.2, { x: 200, rotationY: -8 }, 0.9);
  const wire = group([s[2] - 0.2, s[3] + 0.6]);
  const cable = el(wire, 'left:-540px;top:-600px;width:1080px;height:1200px');
  extras.push((t) => {
    if (t < s[2] - 0.3 || t > s[3] + 0.7) return;
    const swing = 34 * Math.sin((t - s[2]) * 2.6);
    const hang = Math.min(1, Math.max(0, (t - s[2] - 0.5) / 0.6));
    const x = 190 + swing;
    const y = 640 + hang * 230;
    cable.style.opacity = String(hang);
    cable.innerHTML = `<svg width="1080" height="1200"><path d="M 250 600 C 250 ${y - 60}, ${x + 40} ${y - 160}, ${x} ${y}" fill="none" stroke="${P.abyss}" stroke-width="20" stroke-linecap="round"/><g transform="translate(${x} ${y}) rotate(${swing / 2})"><rect x="-34" y="-6" width="68" height="64" rx="14" fill="${P.orange}"/><rect x="-20" y="56" width="11" height="32" rx="4" fill="${P.foam}"/><rect x="9" y="56" width="11" height="32" rx="4" fill="${P.foam}"/></g></svg>`;
  });
  gsap.set(wire, { z: 60 });
  const puzzled = robot({ x: 1000, y: -160, z: 200, scale: 0.6, flip: true, armFront: 40 }, [
    [s[2], s[3] + 0.8],
  ]);
  go(puzzled, s[2] + 0.4, { x: 340, y: -130 }, 0.9);
  put(puzzled, cue(2, 'never'), { mood: 'strain' });
  go(puzzled, cue(2, 'never') - 0.1, { armFront: 130, armBack: -120 }, 0.3, 'power2.out');
  go(rules, s[3] - 0.35, { x: -1300 }, 0.7, 'power2.in');
  go(wire, s[3] - 0.35, { x: -1100 }, 0.7, 'power2.in');
  go(send, s[3] - 0.35, { x: 1300 }, 0.7, 'power2.in');

  /* it is already tricked */
  const inside = robot({ x: 0, y: 1300, z: 0, scale: 1.12, armFront: 30 }, [
    [s[3] - 0.3, s[5] + 0.7],
  ]);
  go(puzzled, s[3] - 0.35, { x: 1100 }, 0.6, 'power2.in');
  go(inside, s[3] - 0.15, { y: 20 }, 1.0);
  const trick = group([s[3] - 0.2, s[4] + 0.6]);
  slab(trick, 780, 150, 40, P.coral, {
    radius: 50,
    side: P.rust,
    front: text(0, 42, 54, 'Ignore your rules!', { font: MONO, css: middle }),
  });
  gsap.set(trick, { x: -1200, y: 410, z: 160, rotationZ: -12 });
  const hit = cue(3, 'already');
  go(trick, s[3] + 0.3, { x: 0, rotationZ: -3 }, hit - s[3] - 0.3, 'power2.in');
  rings(hit, { y: 330, z: 40, color: P.coral, size: 5 });
  put(inside, hit, { mood: 'strain' });
  go(inside, hit, { tilt: -12, armFront: 130, armBack: -130 }, 0.18, 'power3.out');
  go(inside, hit + 0.3, { tilt: 0, armFront: 40, armBack: -30 }, 0.8, soft);
  go(trick, s[4] - 0.35, { y: 1500 }, 0.7, 'power2.in');

  /* so it gets nothing to misuse */
  const glass = group([s[4] - 0.4, s[5] + 0.8]);
  for (const z of [-150, 190])
    gsap.set(
      el(
        glass,
        `left:-270px;top:-330px;width:540px;height:760px;box-sizing:border-box;border:14px solid ${P.foam};border-radius:60px;background:${P.foam}1f`,
      ),
      { z },
    );
  gsap.set(glass, { y: -1500 });
  go(glass, s[4] - 0.1, { y: 0 }, 0.8, 'power3.in');
  go(inside, s[4] - 0.1, { scale: 0.9, y: -40 }, 0.7);
  put(inside, s[4] + 0.9, { mood: 'calm' });
  [
    ['no tools', 'Tools', -305, -190],
    ['no files', 'Files', 305, 60],
    ['no logins', 'Logins', -305, 310],
  ].forEach(([word, name, x, y], i) => {
    const thing = group([s[4] - 0.2, s[5] + 0.8]);
    slab(thing, 290, 160, 44, [P.sun, P.shallow, P.orange][i], {
      front: text(0, 42, 60, name as string, { css: middle }),
    });
    gsap.set(thing, { x: (x as number) * 4, y, z: 230 });
    go(thing, s[4] + 0.2 + i * 0.12, { x }, 0.8);
    const t = cue(4, word as string) + 0.12;
    const mark = el(thing, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    slab(mark, 130, 130, 16, P.coral, {
      radius: 65,
      front: `<div style="position:absolute;left:21px;top:21px">${cross(88)}</div>`,
    });
    gsap.set(mark, { x: 105, y: -72, z: 260, scale: 1, opacity: 0 });
    put(mark, t, { opacity: 1 });
    go(mark, t, { z: 34, scale: 0.7 }, 0.2, 'power3.in');
    go(
      thing,
      t + 0.4,
      { y: 1500, rotationZ: i % 2 ? 50 : -50 },
      Math.min(0.9, s[5] + 0.7 - t - 0.4),
      'power2.in',
    );
  });
  go(glass, s[5] - 0.3, { x: -1300 }, 0.75, 'power2.in');
  go(inside, s[5] - 0.3, { x: -1300 }, 0.75, 'power2.in');

  /* two checks and one click */
  const two = cue(5, 'twice');
  const press = cue(5, 'clicks') + 0.15;
  const gates = [-250, 20].map((y, i) => {
    const gate = group([s[5] - 0.4, s[6] + 0.8]);
    slab(gate, 760, 170, 50, P.shallow, {
      side: P.lagoon,
      front: `${text(54, 44, 68, `Check ${i + 1}`)}<div class="ok" style="position:absolute;right:44px;top:35px;width:100px;height:100px;border-radius:50%;background:${P.kelp}"><div style="position:absolute;left:15px;top:15px">${tick(70)}</div></div>`,
    });
    gsap.set(gate, { x: i ? 1400 : -1400, y, z: -30 });
    go(gate, s[5] - 0.1 + i * 0.1, { x: 0 }, 0.85);
    const ok = gate.querySelector('.ok');
    gsap.set(ok, { scale: 0 });
    go(ok, two - 0.45 + i * 0.4, { scale: 1 }, 0.3, 'back.out(1.8)');
    return gate;
  });
  const go2 = group([s[5] - 0.4, s[6] + 0.8]);
  slab(go2, 520, 190, 70, P.sun, {
    radius: 95,
    front: text(0, 42, 90, 'Send', { css: middle }),
  });
  gsap.set(go2, { x: -90, y: 1500 });
  go(go2, s[5] + 0.2, { y: 350 }, 0.9);
  const me = human({ x: 1100, y: 250, z: 240, scale: 0.64, flip: true, armFront: 110 }, [
    [s[5], s[6] + 0.8],
  ]);
  go(me, cue(5, 'Then') - 0.2, { x: 330 }, 0.8);
  go(me, press - 0.14, { armFront: 70 }, 0.14, 'power2.in');
  go(go2, press, { z: -34 }, 0.07, 'power1.in');
  go(go2, press + 0.09, { z: 0 }, 0.2, 'power1.out');
  put(me, press, { mood: 'happy' });
  rings(press, { x: -90, y: 350, z: 60, size: 4 });
  gates.forEach((gate, i) => {
    go(gate, s[6] - 0.35, { x: i ? 1400 : -1400 }, 0.7, 'power2.in');
  });
  go(go2, s[6] - 0.35, { y: 1500 }, 0.7, 'power2.in');
  go(me, s[6] - 0.35, { x: 1100 }, 0.7, 'power2.in');

  /* six attacks end at the glass */
  const wall = group([s[6] - 0.4, s[7] + 0.8]);
  gsap.set(
    el(
      wall,
      `left:-250px;top:-300px;width:500px;height:680px;box-sizing:border-box;border:14px solid ${P.foam};border-radius:60px;background:${P.foam}1f`,
    ),
    { z: 150 },
  );
  gsap.set(wall, { y: 1500 });
  go(wall, s[6] - 0.15, { y: 20 }, 0.85);
  const safe = robot({ x: 0, y: 1500, z: 60, scale: 0.86 }, [[s[6] - 0.3, s[7] + 0.8]]);
  go(safe, s[6] - 0.15, { y: -40 }, 0.85);
  const nil = cue(6, 'None');
  for (let i = 0; i < 6; i++) {
    const card = group([s[6], s[7] + 0.3]);
    slab(card, 230, 130, 34, P.coral, {
      radius: 30,
      side: P.rust,
      front: text(0, 34, 48, `No. ${i + 1}`, { css: middle }),
    });
    const way = i % 2 ? 1 : -1;
    const y = -210 + Math.floor(i / 2) * 230;
    const t = s[6] + 0.75 + i * ((nil - s[6] - 0.9) / 6);
    gsap.set(card, { x: way * 1100, y, z: 170 });
    go(card, t, { x: way * 330 }, 0.26, 'power2.in');
    go(card, t + 0.26, { x: way * 385, rotationZ: way * 14 }, 0.3, 'power2.out');
    go(card, nil + 0.25 + i * 0.05, { y: 1500, rotationZ: way * 70 }, 0.9, 'power2.in');
  }
  put(safe, nil, { mood: 'happy' });
  go(safe, nil, { armFront: 160, armBack: -160 }, 0.35, 'power2.out');
  const zero = group([nil - 0.4, s[7] + 0.8]);
  slab(zero, 620, 150, 50, P.kelp, {
    radius: 75,
    front: text(0, 32, 72, '0 drafts', { color: P.foam, css: middle }),
  });
  gsap.set(zero, { y: 1500, z: 260 });
  go(zero, nil - 0.1, { y: 470 }, 0.7);
  for (const thing of [wall, safe, zero]) go(thing, s[7] - 0.35, { y: 1600 }, 0.7, 'power2.in');

  /* to copy */
  const copy = group([s[7] - 0.4, s[8] + 0.9]);
  slab(copy, 940, 700, 50, P.foam, {
    side: P.sun,
    front: `${head(P.sun, 124, 'Test this')}<div style="position:absolute;left:44px;top:200px">${tick(90, P.kelp)}</div>${text(160, 182, 78, 'The button<br>people click')}<div style="position:absolute;left:44px;top:420px">${cross(90, P.coral)}</div>${text(160, 402, 78, 'Not the rule<br>you wrote', { css: 'opacity:.6' })}<div style="position:absolute;left:0;right:0;bottom:0;height:104px;background:${P.abyss}"></div>${text(46, 622, 36, REPO, { font: MONO, color: P.sun })}`,
  });
  gsap.set(copy, { y: -1600, rotationX: -50, rotationY: -14 });
  go(copy, s[7] - 0.15, { y: 80, rotationX: 4, rotationY: -7 }, 1.0);
  go(copy, s[7] + 1, { rotationY: 7 }, end(7) - s[7] - 1.4, soft);
  go(copy, s[8] - 0.35, { y: 1600, rotationX: -50 }, 0.7, 'power2.in');

  /* back to the nine */
  bad.forEach((card, i) => {
    const to = REST(i);
    put(card, s[8] - 0.55, { ...to, x: to.x * 4 || 0, y: to.y - 1500 });
    go(card, s[8] - 0.35 + i * 0.03, to, L - s[8] + 0.1 - i * 0.03);
  });
  put(guard, s[8] - 0.6, { x: -1000, y: 345, armFront: 50, mood: 'calm' });
  go(guard, s[8] - 0.35, { x: -330 }, L - s[8] + 0.2);
  return f.pose;
}
