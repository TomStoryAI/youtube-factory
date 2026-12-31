/**
 * Film 013 "Your Payment Froze. Press Again?": idempotency, told with a frozen payment and a reply whose line goes dead.
 * Draft for G1: only the opening (lines 1, 2), the list (6, 7) and the result (8) are drawn. Test: episodes/013-press-pay-again/work/demo.
 */
import plan from '../../episodes/013-press-pay-again/work/plan.json';
import { el, FONTS, gsap, MONO, P, slab, soft, stage, TAU, text } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[4] + 1.4 });
  const { s, L, cue, group, go, put, robot, human, rings } = f;
  const inside = (box, x, y, z = 34) => {
    const node = el(box, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    gsap.set(node, { x, y, z });
    return node;
  };

  /* 1: the payment freezes with your finger over the button. The last line ends in this first picture. */
  const HOOK: [number, number][] = [
    [-1, s[2] + 0.5],
    [s[10] - 0.5, L + 1],
  ];
  const phone = group(...HOOK);
  gsap.set(phone, { x: -140, y: 60, z: 20, rotationZ: -3 });
  slab(phone, 660, 1000, 60, P.foam, {
    radius: 80,
    side: P.abyss,
    front: `<div style="position:absolute;inset:0;border:18px solid ${P.abyss};border-radius:80px;box-sizing:border-box"></div>${text(0, 80, 54, 'Your order', { css: `${middle};opacity:.65` })}${text(0, 140, 220, '$80', { css: middle })}`,
  });
  const wait = inside(phone, 0, 30, 60);
  const ring = el(
    wait,
    `left:-95px;top:-95px;width:190px;height:190px;box-sizing:border-box;border-radius:50%;border:30px solid ${P.shallow};border-top-color:${P.coral}`,
  );
  const pay = inside(phone, 0, 300, 70);
  slab(pay, 520, 230, 70, P.sun, {
    radius: 115,
    side: P.rust,
    front: text(0, 38, 126, 'PAY', { css: middle }),
  });
  const frozen = cue(0, 'freezes');
  f.extras.push((t) => {
    const run = t > s[2] ? 0 : Math.min(t, frozen);
    ring.style.transform = `rotate(${(run * TAU * 0.9 * 57.3).toFixed(1)}deg)`;
  });
  /* Ice over the glass: the picture says "frozen" without a word. */
  const ice = inside(phone, 0, 0, 112);
  el(
    ice,
    `left:-330px;top:-500px;width:660px;height:1000px;border-radius:80px;overflow:hidden;background:${P.shallow}8c`,
    `<svg viewBox="0 0 660 1000" width="660" height="1000"><g fill="none" stroke="${P.foam}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"><path d="M0 130 L150 210 L240 90 L330 0 M150 210 L190 380 L60 470 L0 460 M190 380 L330 430 M660 250 L540 330 L560 470 L660 540 M540 330 L430 240 L470 0 M0 820 L140 760 L230 880 L210 1000 M140 760 L110 640 M660 800 L520 780 L430 900 L450 1000"/></g><g fill="${P.foam}" opacity=".8"><path d="M0 0 H300 L150 60 L70 190 L0 260 Z M660 1000 H330 L470 940 L580 800 L660 740 Z M660 0 V170 L590 80 L480 0 Z M0 1000 V800 L70 900 L190 1000 Z"/></g></svg>`,
  );
  const me = human(
    {
      ...{ x: 245, y: 390, z: 260, scale: 1, tilt: -8, armFront: 105, armBack: 40, kick: 0.4 },
      ...{ flip: true, mood: 'strain' },
    },
    HOOK,
  );
  const press = 0.45;
  go(me, 0, { y: 350, armFront: 92 }, press, 'power2.in');
  go(pay, press, { z: 24 }, 0.08, 'power1.in');
  go(pay, press + 0.12, { z: 70 }, 0.3, 'back.out(3)');
  rings(press, { x: -140, y: 360, z: 170, size: 5 });
  go(me, press + 0.2, { y: 390, armFront: 125 }, 0.5, soft);
  put(ice, 0, { opacity: 0.0 });
  put(ice, -1, { opacity: 1 });
  go(ice, frozen - 0.1, { opacity: 1 }, 0.25, 'power3.out');
  rings(frozen, { x: -140, y: 60, z: 190, size: 6, color: P.foam });
  const again = cue(0, 'again');
  for (const [at, y] of [
    [again - 0.9, 345],
    [again - 0.45, 400],
    [again, 350],
  ])
    go(me, at, { y, armFront: 105 }, 0.4, soft);

  /* 2: two receipts for one order */
  const bill = (at, x, y, turn, color, note) => {
    const box = group([at - 0.1, s[2] + 0.5]);
    slab(box, 520, 270, 40, color, {
      radius: 30,
      side: P.rust,
      front: `${text(40, 26, 50, note, { color: P.foam, css: 'opacity:.95' })}${text(40, 84, 140, '-$80', { color: P.foam })}`,
    });
    gsap.set(box, { x: -140, y: 200, z: 120, scale: 0.2, rotationZ: 0 });
    go(box, at, { x, y, z: 320, scale: 1, rotationZ: turn }, 0.4, 'power3.out');
    rings(at + 0.2, { x, y, z: 280, size: 5, color });
    go(box, s[2] - 0.4, { x: -1500 }, 0.45, 'power2.in');
  };
  bill(s[1] + 0.35, -210, -230, -5, P.kelp, 'Paid');
  bill(cue(1, 'pay twice'), -190, 90, 4, P.coral, 'Paid again');
  go(phone, s[2] - 0.4, { x: -1500 }, 0.45, 'power2.in');
  go(me, s[2] - 0.4, { x: 1500 }, 0.45, 'power2.in');
  put(phone, s[2] + 1, { x: -1500 });
  go(phone, s[10] - 0.45, { x: -140 }, 0.45, 'power3.out');
  put(me, s[10] - 0.46, { x: 1500, y: 390, armFront: 105 });
  go(me, s[10] - 0.45, { x: 245 }, 0.45, 'power3.out');

  /* 6 and 7: first the number goes on the list, then the reply may leave */
  const LIST: [number, number] = [s[5] - 0.4, s[7] + 0.4];
  const list = group(LIST);
  gsap.set(list, { x: 1500, y: 20, z: 0 });
  go(list, s[5] - 0.2, { x: 170 }, 0.55);
  const row = (n, note, color, i) =>
    `<div style="position:absolute;left:36px;right:36px;top:${170 + i * 165}px;height:140px;border-radius:34px;background:${color}"></div>${text(76, 200 + i * 165, 70, n, { font: MONO })}${text(0, 208 + i * 165, 50, note, { css: 'left:auto;right:76px' })}`;
  slab(list, 740, 860, 50, P.foam, {
    side: P.shallow,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:140px;background:${P.abyss}"></div>${text(44, 32, 64, 'The list', { color: P.foam })}${row('#40', 'sent', `${P.kelp}66`, 0)}${row('#41', 'sent', `${P.kelp}66`, 1)}`,
  });
  const fresh = inside(list, 0, 140, 60);
  slab(fresh, 690, 170, 40, P.sun, {
    radius: 40,
    side: P.rust,
    front: `${text(44, 40, 76, '#42', { font: MONO })}${text(0, 48, 56, 'sending', { css: 'left:auto;right:44px' })}`,
  });
  const writes = cue(5, 'writes');
  gsap.set(fresh, { x: -560, y: 330, scale: 0.6, rotationZ: -14, z: 200 });
  go(fresh, writes, { x: 0, y: 140, scale: 1, rotationZ: 0, z: 60 }, 0.55, 'power3.inOut');
  rings(writes + 0.5, { x: 170, y: 160, z: 120, size: 6 });
  const bot = robot(
    { x: -330, y: 1500, z: 220, scale: 1.2, armFront: 40, armBack: 60, kick: 0.2, mood: 'happy' },
    [LIST],
  );
  go(bot, s[5] - 0.2, { y: 330 }, 0.6);
  go(bot, writes, { armFront: 5 }, 0.4, soft);
  const no = group([s[6], LIST[1]]);
  slab(no, 560, 190, 50, P.coral, {
    radius: 40,
    front: text(0, 36, 96, "Don't send", { color: P.foam, css: middle }),
  });
  gsap.set(no, { x: 170, y: 380, z: 260, scale: 0, rotationZ: -12 });
  const stop = cue(6, 'send') - 0.1;
  go(no, stop, { scale: 1, rotationZ: -4 }, 0.3, 'back.out(1.6)');
  put(bot, stop, { mood: 'calm' });
  for (const thing of [list, no]) go(thing, s[7] - 0.4, { x: 1600 }, 0.45, 'power2.in');
  go(bot, s[7] - 0.4, { y: 1600 }, 0.45, 'power2.in');

  /* 8: the test, 40 people without and with the list */
  const PROOF: [number, number] = [s[7] - 0.4, s[8] + 0.4];
  const crowd = (y, color, title, count, at, twice) => {
    const box = group(PROOF);
    const dots = Array.from(
      { length: 40 },
      (_, i) =>
        `<div style="position:absolute;left:${44 + (i % 10) * 63}px;top:${148 + Math.floor(i / 10) * 62}px;width:46px;height:46px;border-radius:50%;background:${twice ? P.coral : P.kelp}"></div>`,
    ).join('');
    slab(box, 1000, 440, 50, P.foam, {
      side: color,
      front: `${text(44, 34, 64, title)}${dots}${text(0, 90, 200, count, { color, css: 'left:700px;width:290px;text-align:center' })}${text(0, 320, 40, 'two answers', { css: 'left:690px;width:310px;text-align:center' })}`,
    });
    gsap.set(box, { x: 1600, y, z: 40 });
    go(box, at, { x: 0 }, 0.5, 'power3.out');
    go(box, s[8] - 0.4, { x: -1600 }, 0.45, 'power2.in');
  };
  crowd(-220, P.coral, 'Without the list', '40', s[7] + 0.1, true);
  crowd(270, P.kelp, 'With the list', '0', cue(7, 'With it') - 0.1, false);
  return f.pose;
}
