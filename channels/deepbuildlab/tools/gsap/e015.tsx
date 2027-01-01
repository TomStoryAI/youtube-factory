/**
 * Film 015 "Your Payment Froze. Press Again?": idempotency, told with a frozen payment and a reply whose line goes dead.
 * The test behind line 8: episodes/015-press-pay-again/work/demo.
 */
import captions from '../../episodes/015-press-pay-again/work/captions.json';
import plan from '../../episodes/015-press-pay-again/work/plan.json';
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
  TAU,
  text,
} from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { captions, opening: 1.45, shift: (s) => s[4] + 1.4 });
  const { s, L, cue, group, go, put, robot, human, rings } = f;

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
  const press = 0.06;
  const frozen = 1.1;
  f.extras.push((t) => {
    const run = t > s[2] ? 0 : Math.min(t, frozen);
    ring.style.transform = `rotate(${(run * TAU * 1.6 * 57.3).toFixed(1)}deg)`;
  });
  /* Ice over the glass: the picture says "frozen" without a word. */
  const ice = inside(phone, 0, 0, 112);
  el(
    ice,
    `left:-330px;top:-500px;width:660px;height:1000px;border-radius:80px;overflow:hidden;background:${P.shallow}8c`,
    `<svg viewBox="0 0 660 1000" width="660" height="1000"><g fill="none" stroke="${P.foam}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"><path d="M0 130 L150 210 L240 90 L330 0 M150 210 L190 380 L60 470 L0 460 M190 380 L330 430 M660 250 L540 330 L560 470 L660 540 M540 330 L430 240 L470 0 M0 820 L140 760 L230 880 L210 1000 M140 760 L110 640 M660 800 L520 780 L430 900 L450 1000"/></g><g fill="${P.foam}" opacity=".8"><path d="M0 0 H300 L150 60 L70 190 L0 260 Z M660 1000 H330 L470 940 L580 800 L660 740 Z M660 0 V170 L590 80 L480 0 Z M0 1000 V800 L70 900 L190 1000 Z"/></g></svg>`,
  );
  const HAND = { x: 245, y: 352, z: 260, tilt: -8, armFront: 94, armBack: 40, kick: 0.4 };
  const me = human({ ...HAND, scale: 1, flip: true, mood: 'happy' }, HOOK);
  go(me, 0, { y: 372, armFront: 88 }, press, 'power2.in');
  put(pay, 0, { z: 46 });
  go(pay, 0.02, { z: 18 }, press, 'power1.in');
  go(pay, press + 0.1, { z: 70 }, 0.3, 'back.out(3)');
  f.quake(press, 24);
  rings(press, { x: -140, y: 360, z: 170, size: 6 });
  /* The money leaves the diver's pocket, note by note, until everything freezes in mid-air. */
  const notes = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const note = group([-1, s[1] + 0.3]);
    slab(note, 300, 158, 18, P.kelp, {
      radius: 20,
      side: P.abyss,
      front: `<div style="position:absolute;inset:10px;border:6px solid ${P.foam};border-radius:14px;opacity:.55"></div>${text(0, 14, 104, '$', { color: P.foam, css: middle })}`,
    });
    const from = { x: 480, y: 520, z: 200, scale: 0.6, rotationZ: -50 };
    const over = { x: 360 - i * 32, y: -330 + i * 40, z: 420, scale: 1.25, rotationZ: 24 - i * 9 };
    const into = { x: -140, y: -110, z: 150, scale: 0.25, rotationZ: 140 };
    gsap.set(note, { ...from, opacity: 0 });
    const at = press + 0.02 + i * 0.13;
    const path = gsap.timeline({ paused: true });
    path
      .set(note, { ...from, opacity: 1 }, 0)
      .to(note, { ...over, duration: 0.34, ease: 'power2.out' }, 0)
      .to(note, { ...into, duration: 0.34, ease: 'power2.in' }, 0.34)
      .set(note, { opacity: 0 }, 0.68);
    return { note, at, path };
  });
  f.extras.push((t) => {
    for (const { note, at, path } of notes) {
      if (t < at || t > s[1] + 0.3) {
        note.style.opacity = '0';
        continue;
      }
      path.seek(Math.min(t, frozen) - at, false);
      const fall = Math.max(0, t - 2.35);
      if (fall > 0)
        note.style.transform += ` translate3d(0, ${(fall * fall * 2600).toFixed(1)}px, 0)`;
    }
  });
  /* The frost runs over the whole picture, not only over the phone. */
  const cold = f.layer(
    [[frozen - 0.05, s[1] + 0.9]],
    '',
    `background:linear-gradient(180deg, ${P.reef}, ${P.lagoon} 38%, ${P.shallow})`,
    false,
  );
  gsap.set(cold, { opacity: 0 });
  go(cold, frozen, { opacity: 0.85 }, 0.1, 'power2.out');
  go(cold, s[1] - 0.1, { opacity: 0 }, 0.7, soft);
  const frost = f.layer(
    [[frozen - 0.05, s[1] + 0.5]],
    `<svg viewBox="0 0 1080 1920" width="1080" height="1920"><g fill="${P.foam}" stroke="${P.shallow}" stroke-width="7" stroke-linejoin="round"><path d="M-20 -20 H470 L360 70 L270 35 L200 150 L120 110 L75 205 L40 190 L45 420 L-20 560 Z"/><path d="M1100 -20 H700 L790 50 L850 20 L910 130 L985 100 L970 280 L1040 250 L1020 500 L1100 590 Z"/><path d="M-20 1940 H470 L380 1850 L290 1885 L230 1750 L130 1790 L140 1600 L55 1640 L60 1420 L-20 1330 Z"/><path d="M1100 1940 H640 L720 1860 L810 1890 L870 1760 L960 1800 L955 1620 L1035 1650 L1025 1440 L1100 1350 Z"/></g></svg>`,
  );
  gsap.set(frost, { opacity: 0, scale: 1.35, transformOrigin: '540px 960px' });
  go(frost, frozen, { opacity: 0.94, scale: 1 }, 0.16, 'power4.out');
  go(frost, s[1] - 0.15, { opacity: 0, scale: 1.3 }, 0.45, 'power2.in');
  gsap.set(ice, { opacity: 0 });
  go(ice, frozen, { opacity: 1 }, 0.08, 'power3.out');
  f.quake(frozen, 34);
  put(me, frozen, { mood: 'strain', armFront: 105, kick: 0 });
  /* The hand hangs over the button: press again? */
  go(me, 1.9, { y: 320, kick: 0.4 }, 0.3, soft);
  const again = cue(0, 'again');
  for (const [at, y] of [
    [again - 0.45, 385],
    [again, 335],
  ])
    go(me, at, { y }, 0.4, soft);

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
  /* The film ends just before the next press: no ice, no money, a happy diver. */
  put(ice, s[2] + 1, { opacity: 0 });
  put(pay, s[2] + 1, { z: 46 });
  put(me, s[10] - 0.46, { ...HAND, x: 1500, mood: 'happy' });
  go(me, s[10] - 0.45, { x: HAND.x }, 0.45, 'power3.out');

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

  /* 8: the test, 40 people without and with the list; the dots fill up one cut line after the other */
  const PROOF: [number, number] = [s[7] - 0.4, s[8] + 0.4];
  const crowd = (y, color, title, twice, at, from, to) => {
    const box = group(PROOF);
    const grid = Array.from(
      { length: 40 },
      (_, i) =>
        `<div class="dot" style="position:absolute;left:${44 + (i % 10) * 63}px;top:${148 + Math.floor(i / 10) * 62}px;width:46px;height:46px;border-radius:50%;background:${color}"></div>`,
    ).join('');
    slab(box, 1000, 440, 50, P.foam, {
      side: color,
      front: `${text(44, 34, 64, title)}${grid}${text(0, 90, 200, '<span class="count">0</span>', { color, css: 'left:700px;width:290px;text-align:center' })}${text(0, 320, 40, 'two answers', { css: 'left:690px;width:310px;text-align:center' })}`,
    });
    gsap.set(box, { x: 1600, y, z: 40 });
    go(box, at, { x: 0 }, 0.5, 'power3.out');
    go(box, s[8] - 0.4, { x: -1600 }, 0.45, 'power2.in');
    const dots = [...box.querySelectorAll<HTMLElement>('.dot')];
    const count = box.querySelector('.count');
    f.extras.push((now) => {
      const done = Math.round(Math.min(1, Math.max(0, (now - from) / (to - from))) * 40);
      dots.forEach((dot, i) => {
        dot.style.opacity = i < done ? '1' : '0.18';
      });
      count.textContent = twice ? String(done) : '0';
    });
  };
  const cut = cue(7, 'forty');
  const nobody = cue(7, 'With it');
  crowd(-220, P.coral, 'Without the list', true, s[7] - 0.2, cut, cue(7, 'forty people') + 0.4);
  crowd(270, P.kelp, 'With the list', false, nobody - 0.9, nobody - 0.5, nobody + 0.3);

  /* 3 and 4: the reply is on its way when the line dies. Did it arrive? */
  const LINE: [number, number] = [s[2] - 0.4, s[4] + 0.4];
  const wall = group(LINE);
  slab(wall, 860, 230, 50, P.foam, {
    radius: 60,
    side: P.shallow,
    front: remark('@viewer', 'How long did it take?', P.kelp).replaceAll('58px', '54px'),
  });
  gsap.set(wall, { x: 1600, y: -290, z: 40 });
  go(wall, s[2] - 0.2, { x: 70 }, 0.5, 'power3.out');
  const cable = group(LINE);
  gsap.set(cable, { x: -290, y: 210, z: 20, rotationZ: -43, scaleX: 0 });
  const lower = inside(cable, 0, 0, 0);
  slab(lower, 260, 26, 26, P.abyss, { radius: 13 }).style.left = '130px';
  const upper = inside(cable, 520, 0, 0);
  slab(upper, 260, 26, 26, P.abyss, { radius: 13 }).style.left = '-130px';
  go(cable, s[2] + 0.2, { scaleX: 1 }, 0.4, 'power2.out');
  const poster = robot(
    { x: -1500, y: 340, z: 200, scale: 1.2, armFront: 100, armBack: 50, kick: 0.2, mood: 'happy' },
    [LINE],
  );
  go(poster, s[2] - 0.1, { x: -310 }, 0.5, 'power3.out');
  const reply = group(LINE);
  slab(reply, 330, 130, 40, P.sun, {
    radius: 40,
    side: P.rust,
    front: text(0, 24, 68, 'Reply', { css: middle }),
  });
  gsap.set(reply, { x: -190, y: 90, z: 120, scale: 0 });
  const posts = cue(2, 'posts');
  const dead = cue(2, 'dead');
  go(reply, posts, { scale: 1 }, 0.3, 'back.out(1.8)');
  go(reply, posts + 0.3, { x: -50, y: -40 }, Math.max(0.5, dead - posts - 0.4), 'none');
  go(lower, dead, { rotationZ: 62 }, 0.5, 'bounce.out');
  go(upper, dead, { rotationZ: -70 }, 0.5, 'bounce.out');
  go(reply, dead, { scale: 0, rotationZ: 40 }, 0.25, 'power2.in');
  rings(dead, { x: -90, y: 20, z: 140, size: 6, color: P.coral });
  put(poster, dead, { mood: 'strain' });
  go(poster, dead, { armFront: 150, armBack: 150 }, 0.3, 'power2.out');
  const doubt = group([s[3] - 0.1, LINE[1]]);
  slab(doubt, 330, 330, 60, P.coral, {
    radius: 165,
    side: P.rust,
    front: text(0, 14, 250, '?', { color: P.foam, css: middle }),
  });
  gsap.set(doubt, { x: 170, y: 120, z: 160, scale: 0 });
  go(doubt, cue(3, 'arrive') - 0.1, { scale: 1 }, 0.35, 'back.out(1.8)');
  go(doubt, cue(3, "can't"), { rotationZ: 10 }, 0.2, soft);
  go(doubt, cue(3, "can't") + 0.2, { rotationZ: -6 }, 0.4, soft);
  for (const thing of [wall, cable, doubt]) go(thing, s[4] - 0.4, { x: -1700 }, 0.45, 'power2.in');
  go(poster, s[4] - 0.4, { x: -1700 }, 0.45, 'power2.in');

  /* 5: the same answer lands twice under one comment */
  const TWICE: [number, number] = [s[4] - 0.4, s[5] + 0.4];
  const say = (y, front, color, at, turn) => {
    const box = group([at - 0.1, TWICE[1]]);
    slab(box, 900, 220, 46, color, {
      radius: 60,
      side: color === P.foam ? P.shallow : P.abyss,
      front,
    });
    gsap.set(box, { x: 1600, y, z: 60 + y / 6, rotationZ: 0 });
    go(box, at, { x: turn ? 40 : 0, rotationZ: turn }, 0.4, 'power3.out');
    go(box, s[5] - 0.4, { x: -1700 }, 0.45, 'power2.in');
  };
  const answer = (who) =>
    `${text(54, 30, 38, who, { color: P.foam, css: 'opacity:.9' })}${text(54, 86, 84, 'About nine hours.', { color: P.foam })}`;
  say(
    -330,
    remark('@viewer', 'How long did it take?', P.kelp).replaceAll('58px', '56px'),
    P.foam,
    s[4] - 0.2,
    0,
  );
  say(-80, answer('Your reply'), P.kelp, s[4] + 0.15, 0);
  const double = cue(4, 'the same') + 0.2;
  say(170, answer('Your reply, again'), P.coral, double, -2);
  rings(double + 0.3, { x: 40, y: 170, z: 160, size: 6, color: P.coral });
  const sorry = robot(
    {
      x: 1500,
      y: 450,
      z: 220,
      scale: 0.9,
      armFront: 60,
      armBack: 60,
      kick: 0.2,
      mood: 'happy',
      flip: true,
    },
    [TWICE],
  );
  go(sorry, s[4], { x: 330 }, 0.5, 'power3.out');
  put(sorry, double + 0.3, { mood: 'strain' });
  go(sorry, double + 0.3, { armFront: 150, armBack: 150 }, 0.3, 'power2.out');
  go(sorry, s[5] - 0.4, { x: 1500 }, 0.45, 'power2.in');

  /* 9: pressed twice, counted once */
  const NAME: [number, number] = [s[8] - 0.4, s[9] + 0.4];
  const word = group(NAME);
  slab(word, 1000, 230, 50, P.foam, {
    side: P.shallow,
    front: text(0, 32, 132, 'idempotency', { css: middle }),
  });
  gsap.set(word, { x: 1600, y: -290, z: 60 });
  go(word, s[8] - 0.1, { x: 0 }, 0.5, 'power3.out');
  const twice = group(NAME);
  gsap.set(twice, { x: -1600, y: 180, z: 40 });
  go(twice, s[8] + 0.1, { x: 0 }, 0.5, 'power3.out');
  const push = inside(twice, -250, 0, 40);
  slab(push, 440, 440, 90, P.sun, {
    radius: 220,
    side: P.rust,
    front: text(0, 150, 110, 'SEND', { css: middle }),
  });
  const screen = inside(twice, 260, 0, 10);
  slab(screen, 460, 440, 50, P.abyss, {
    front: text(0, 330, 56, 'counted', { color: P.foam, css: middle }),
  });
  const digit = (n) => {
    const node = inside(screen, 0, -50, 40);
    el(
      node,
      'left:-200px;top:-170px;width:400px;height:300px',
      text(0, 0, 250, n, { color: P.sun, css: middle }),
    );
    return node;
  };
  const zero = digit('0');
  const single = digit('1');
  gsap.set(single, { opacity: 0 });
  const first = cue(8, 'Do it');
  for (const at of [first, first + 0.55]) {
    go(push, at, { z: -10 }, 0.08, 'power1.in');
    go(push, at + 0.1, { z: 40 }, 0.28, 'back.out(3)');
    rings(at + 0.05, { x: -250, y: 180, z: 130, size: 4 });
  }
  put(zero, first + 0.08, { opacity: 0 });
  put(single, first + 0.08, { opacity: 1 });
  const counts = cue(8, 'counts');
  go(single, counts, { scale: 1.3 }, 0.15, 'power2.out');
  go(single, counts + 0.17, { scale: 1 }, 0.4, soft);
  for (const thing of [word, twice]) go(thing, s[9] - 0.4, { x: -1700 }, 0.45, 'power2.in');

  /* 10: the rule */
  ruleCard(
    f,
    s[9],
    s[10],
    ['Write it', 'down first.', 'Then', 'do it.'],
    'github.com/TomStoryAI/comment-agent',
  );
  return f.pose;
}
