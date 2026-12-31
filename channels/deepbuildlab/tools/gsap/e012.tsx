/**
 * Film 012 "One Click On A Website. Our Bot Posted It.": a stranger's website sends our local bot a form, and the bot takes it for our own click.
 * Tried on 2026-12-31 from a public page in a normal Chrome against the unfixed version, with a fake platform. Nobody was attacked.
 */
import plan from '../../episodes/012-win-a-prize/work/plan.json';
import { DISPLAY, el, FONTS, gsap, MONO, P, slab, soft, stage, text } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const middle = 'left:0;right:0;text-align:center';
const SITE = 'win.example';

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[4] + 1.4 });
  const { s, L, cue, group, go, put, robot, human, rings } = f;
  const inside = (box, x, y, z = 34) => {
    const node = el(box, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
    gsap.set(node, { x, y, z });
    return node;
  };
  /** A browser window with its address. */
  const browser = (spans: [number, number][], w, h, address = SITE, html = '') => {
    const box = group(...spans);
    slab(box, w, h, 50, P.foam, {
      side: P.shallow,
      front: `<div style="position:absolute;inset:0 0 auto 0;height:100px;background:${P.abyss}"></div>${[
        P.coral,
        P.sun,
        P.kelp,
      ]
        .map(
          (color, i) =>
            `<div style="position:absolute;left:${34 + i * 42}px;top:36px;width:28px;height:28px;border-radius:50%;background:${color}"></div>`,
        )
        .join(
          '',
        )}<div style="position:absolute;left:176px;right:30px;top:20px;height:60px;border-radius:30px;background:${P.deep};padding:0 28px;font:700 36px/58px ${MONO};color:${P.foam}">${address}</div>${html}`,
    });
    return box;
  };
  const prize = (box, y, w = 760, h = 250, size = 116) => {
    const button = inside(box, 0, y, 70);
    slab(button, w, h, 80, P.sun, {
      radius: h / 2,
      side: P.rust,
      front: text(0, h / 2 - size * 0.62, size, 'Win a prize', { css: middle }),
    });
    return button;
  };

  /* 1: one press, and the insult lands under our own name. The last line ends in this first picture. */
  const HOOK: [number, number][] = [
    [-1, s[1] + 0.5],
    [s[8] - 0.5, L + 1],
  ];
  const START = {
    x: 330,
    y: 330,
    z: 260,
    scale: 1.05,
    tilt: -8,
    armFront: 125,
    armBack: 40,
    kick: 0.5,
  };
  const shop = browser(HOOK, 980, 640);
  gsap.set(shop, { y: -110, z: 40 });
  const button = prize(shop, 40);
  const me = human({ ...START, flip: true, mood: 'happy' }, HOOK);
  const press = cue(0, 'click') + 0.12;
  go(me, 0, { x: 300, y: 270, armFront: 140 }, press - 0.2, soft);
  go(me, press - 0.2, { y: 215, armFront: 100 }, 0.2, 'power2.in');
  go(button, press, { z: 14 }, 0.07, 'power1.in');
  go(button, press + 0.1, { z: 70 }, 0.3, 'back.out(3)');
  rings(press, { y: -70, z: 170, size: 6 });
  const insult = group([press, s[1] + 0.5]);
  slab(insult, 940, 300, 50, P.coral, {
    front: `${text(46, 26, 40, 'You replied', { color: P.foam, css: 'opacity:.85' })}${text(46, 96, 88, 'Your video', { color: P.foam })}${text(46, 182, 88, 'is terrible.', { color: P.foam })}`,
  });
  gsap.set(insult, { y: -70, z: 100, scale: 0, rotationZ: -14 });
  const lands = cue(0, 'posts');
  go(insult, press + 0.15, { scale: 0.35, y: -420 }, 0.35, 'power2.out');
  go(insult, lands - 0.1, { scale: 1, y: 350, z: 230, rotationZ: -2 }, 0.36, 'power3.in');
  rings(lands + 0.26, { y: 350, z: 200, size: 5, color: P.coral });
  go(me, lands, { x: 350, y: 290, armFront: 150, armBack: 150 }, 0.4, 'power3.out');
  put(me, lands + 0.2, { mood: 'strain' });
  // Our own robot brings it.
  const helper = robot(
    { x: -290, y: 1500, z: 150, scale: 0.85, armFront: 60, armBack: 60, kick: 0, mood: 'tricked' },
    [[press - 0.3, s[1] + 0.5]],
  );
  go(helper, cue(0, 'our bot') - 0.15, { y: 110 }, 0.5);
  go(helper, lands, { armFront: 120, armBack: 120 }, 0.25, 'power2.out');
  for (const thing of [shop, insult, helper])
    go(thing, s[1] - 0.4, { x: -1500 }, 0.45, 'power2.in');
  go(me, s[1] - 0.4, { x: 1500 }, 0.45, 'power2.in');

  /* 2: the bot sits under a dome on our own computer; what comes from outside bounces off */
  const HOME: [number, number][] = [[s[1] - 0.4, s[4] + 0.3]];
  const desk = group(...HOME);
  gsap.set(desk, { x: 1500, y: 180, z: 0 });
  go(desk, s[1] - 0.15, { x: 0 }, 0.7);
  const floor = inside(desk, 0, 340, 0);
  slab(floor, 980, 90, 260, P.abyss, {
    radius: 30,
    front: text(0, 16, 44, 'our computer: localhost', { font: MONO, color: P.sun, css: middle }),
  });
  const bot = robot(
    { x: 0, y: 90, z: 20, scale: 0.95, armFront: 70, armBack: 40, kick: 0, mood: 'happy' },
    HOME,
    { parent: desk },
  );
  const dome = inside(desk, 0, 0, 120);
  el(
    dome,
    `left:-440px;top:-380px;width:880px;height:690px;box-sizing:border-box;border-radius:440px 440px 30px 30px;border:16px solid ${P.foam};background:linear-gradient(115deg, ${P.foam}55 0 12%, ${P.foam}18 12% 24%, ${P.foam}44 24% 30%, ${P.foam}12 30%)`,
  );
  const outside = cue(1, 'Nobody') + 0.05;
  for (const [i, from, to] of [
    [0, -900, -395],
    [1, 900, 395],
    [2, -900, -405],
  ] as const) {
    const t = outside + 0.25 + i * 0.42;
    const stone = group([t - 0.5, t + 0.9]);
    slab(stone, 170, 120, 30, P.coral, {
      radius: 24,
      front: text(0, 24, 60, '?', { color: P.foam, css: middle }),
    });
    gsap.set(stone, { x: from, y: -260, z: 130 });
    go(stone, t - 0.4, { x: to, y: 40 + i * 40 }, 0.4, 'power2.in');
    go(stone, t, { x: from * 1.2, y: 620, rotationZ: from > 0 ? 200 : -200 }, 0.7, 'power1.out');
    go(dome, t, { x: from > 0 ? -12 : 12 }, 0.05);
    go(dome, t + 0.06, { x: 0 }, 0.35, 'elastic.out(1,0.35)');
    rings(t, { x: to, y: 180 + i * 30, z: 170, size: 2, count: 2, color: P.foam });
  }

  /* 3: the browser is already on our side of the glass */
  const window = inside(desk, 185, 800, 60);
  slab(window, 380, 400, 40, P.foam, {
    side: P.shallow,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:76px;background:${P.abyss}"></div>${text(28, 14, 38, 'your browser', { font: MONO, color: P.foam })}<div class="tab" style="position:absolute;left:24px;right:24px;top:100px;height:66px;border-radius:16px;background:${P.coral};opacity:0">${text(0, 10, 38, SITE, { font: MONO, color: P.foam, css: middle })}</div>`,
  });
  gsap.set(window, { opacity: 0 });
  put(window, s[2] - 0.2, { opacity: 1 });
  go(bot, s[2] - 0.15, { x: -215, scale: 0.8, y: 110 }, 0.5);
  go(window, s[2] - 0.05, { y: 60 }, 0.55, 'back.out(1.3)');
  put(bot, s[2] + 0.2, { mood: 'calm' });
  const tab = window.querySelector('.tab');
  go(tab, cue(2, 'already'), { opacity: 1 }, 0.25, soft);
  go(window, cue(2, 'already'), { z: 130 }, 0.16, 'power2.out');
  go(window, cue(2, 'already') + 0.18, { z: 60 }, 0.4, soft);

  /* 4: the form goes from the website to the bot, and the bot is happy to help */
  const form = inside(desk, 185, 130, 110);
  slab(form, 370, 190, 30, P.sun, {
    radius: 24,
    front: `${text(26, 18, 32, 'Form', { css: 'opacity:.65' })}${text(26, 64, 50, 'Post reply:', {})}${text(26, 122, 40, 'is terrible.', { font: MONO })}`,
  });
  gsap.set(form, { scale: 0 });
  const sends = cue(3, 'send our');
  go(form, sends - 0.35, { scale: 1, y: 110 }, 0.35, 'back.out(1.8)');
  go(form, sends + 0.35, { x: -205, y: -135, z: 150 }, 0.6);
  go(bot, sends + 0.6, { armFront: 100 }, 0.3);
  put(bot, sends + 0.9, { mood: 'happy' });
  rings(sends + 0.95, { x: -205, y: 60, z: 200, size: 3 });
  const thought = group([cue(3, 'The bot') - 0.1, s[4] + 0.3]);
  slab(thought, 620, 150, 34, P.kelp, {
    radius: 75,
    front: text(0, 32, 72, 'Yes, boss!', { color: P.foam, css: middle }),
  });
  gsap.set(thought, { x: 170, y: -235, z: 260, scale: 0 });
  go(thought, cue(3, 'The bot'), { scale: 1 }, 0.4, 'back.out(1.8)');
  go(bot, cue(3, 'thought'), { armFront: 160, tilt: -6 }, 0.3, 'power2.out');
  for (const thing of [desk, thought]) go(thing, s[4] - 0.4, { x: -1600 }, 0.45, 'power2.in');

  /* 5: what we really saw, also where it did not work */
  const proof = group([s[4] - 0.3, s[5] + 0.4]);
  slab(proof, 980, 720, 50, P.foam, {
    side: P.shallow,
    front: text(50, 34, 50, 'A public page sends the form', { css: 'opacity:.7' }),
  });
  gsap.set(proof, { y: 1700, z: 40, rotationX: 40 });
  go(proof, s[4] - 0.15, { y: 90, rotationX: 0 }, 0.65);
  go(proof, s[5] - 0.35, { y: 1700 }, 0.4, 'power2.in');
  const tried = [
    ['We click the button', 'Posted', P.coral, cue(4, 'It worked')],
    ['We only open the page', 'Posted', P.coral, cue(4, 'Even')],
    ['Hidden in a frame', 'No post', P.kelp, cue(4, 'without') + 0.3],
  ] as const;
  tried.forEach(([words, result, color, t], i) => {
    const y = -170 + i * 190;
    const row = inside(proof, 0, y, 40);
    slab(row, 900, 160, 20, P.paperLight, { radius: 26, front: text(34, 50, 45, words) });
    const stamp = inside(row, 300, 0, 500);
    slab(stamp, 250, 110, 24, color, {
      radius: 24,
      front: text(0, 20, 56, result, { color: P.foam, css: middle }),
    });
    gsap.set(stamp, { opacity: 0, rotationZ: -5 });
    put(stamp, t, { opacity: 1 });
    go(stamp, t, { z: 30 }, 0.2, 'power3.in');
    rings(t + 0.2, { x: 288, y: y + 90, z: 130, size: 2, count: 2, color });
  });

  /* 6: the letter: the browser writes the sender, not the website */
  const letter = group([s[5] - 0.3, s[7] + 0.3]);
  slab(letter, 960, 520, 40, P.paper, {
    side: P.paperDeep,
    front: `<svg width="960" height="520" style="position:absolute;left:0;top:0"><path d="M0 0 L480 270 L960 0" fill="none" stroke="${P.paperDeep}" stroke-width="12"/></svg>${text(50, 218, 42, 'To: our bot', { font: MONO })}${text(50, 284, 42, 'Reply: "... is terrible."', { font: MONO })}`,
  });
  gsap.set(letter, { x: 1600, y: 130, z: 60, rotationZ: 6 });
  go(letter, s[5] - 0.15, { x: 0, rotationZ: 0 }, 0.65);
  const sender = inside(letter, 0, 172, 600);
  slab(sender, 860, 116, 26, P.abyss, {
    radius: 24,
    front: text(34, 28, 48, `Origin: https://${SITE}`, { font: MONO, color: P.sun }),
  });
  gsap.set(sender, { opacity: 0 });
  const writes = cue(5, 'writes');
  put(sender, writes, { opacity: 1 });
  go(sender, writes, { z: 36 }, 0.25, 'power3.in');
  rings(writes + 0.25, { y: 300, z: 170, size: 5 });
  const hand = group([cue(5, 'A website') - 0.3, s[6] + 0.2]);
  slab(hand, 520, 130, 34, P.coral, {
    radius: 28,
    front: text(0, 30, 54, 'the website', { color: P.foam, css: middle }),
  });
  gsap.set(hand, { x: -1100, y: -330, z: 200, rotationZ: 10 });
  const fake = cue(5, "can't") + 0.05;
  go(hand, fake - 0.3, { x: -190, y: 150 }, 0.3, 'power2.in');
  go(hand, fake, { x: -420, y: -190, rotationZ: -16 }, 0.35, 'power3.out');
  go(hand, fake + 0.55, { x: -190, y: 150, rotationZ: 6 }, 0.22, 'power2.in');
  go(hand, fake + 0.77, { x: -1300, y: -500, rotationZ: -80 }, 0.5, 'power2.out');
  for (const t of [fake, fake + 0.77]) {
    go(sender, t, { scale: 1.05 }, 0.06);
    go(sender, t + 0.07, { scale: 1 }, 0.3, soft);
  }

  /* 7: refused */
  const stop = inside(letter, 0, -40, 900);
  slab(stop, 760, 250, 40, P.coral, {
    radius: 40,
    front: `${text(0, 14, 128, 'Refused', { color: P.foam, css: middle })}${text(0, 172, 42, 'abort(403)', { font: MONO, color: P.foam, css: middle })}`,
  });
  gsap.set(stop, { opacity: 0, rotationZ: -8 });
  const refused = cue(6, 'Refused');
  put(stop, refused - 0.12, { opacity: 1 });
  go(stop, refused - 0.12, { z: 70 }, 0.2, 'power3.in');
  rings(refused + 0.08, { y: 90, z: 220, size: 6, color: P.coral });
  go(letter, refused + 0.08, { rotationZ: -3 }, 0.1, 'power2.out');
  go(letter, s[7] - 0.35, { x: -1600, rotationZ: -30 }, 0.45, 'power2.in');

  /* 8: the rule, large and still, for a screenshot */
  const rule = group([s[7] - 0.4, s[8] + 0.2]);
  const RULE = ['Local is', 'not private.', 'Check who', 'sent it.'];
  slab(rule, 960, 620, 60, P.foam, {
    side: P.shallow,
    front: RULE.map((words, i) =>
      i < 2
        ? text(64, 46 + i * 130, 116, words)
        : `<div style="position:absolute;left:44px;top:${52 + i * 130}px;height:126px;border-radius:18px;background:${P.sun};padding:0 20px;font:800 116px/118px ${DISPLAY};color:${P.abyss};white-space:nowrap">${words}</div>`,
    ).join(''),
  });
  gsap.set(rule, { y: 1700, z: 60, rotationX: 40 });
  go(rule, s[7] - 0.15, { y: 130, rotationX: 0 }, 0.7);
  go(rule, s[8] - 0.45, { y: 1700 }, 0.4, 'power2.in');
  const proud = robot({ x: 300, y: 1300, z: 70, scale: 0.8, armFront: 60, armBack: 40, kick: 0 }, [
    [s[7] - 0.3, s[8] + 0.1],
  ]);
  go(proud, s[7] - 0.05, { y: -405 }, 0.75);
  put(proud, cue(7, 'Check'), { mood: 'happy' });
  go(proud, cue(7, 'Check'), { armFront: 165, armBack: 165 }, 0.35, 'power2.out');
  go(proud, s[8] - 0.45, { y: -1700 }, 0.4, 'power2.in');
  const link = group([s[7] - 0.1, s[8]]);
  slab(link, 960, 88, 30, P.abyss, {
    radius: 44,
    front: text(0, 20, 38, 'github.com/TomStoryAI/comment-agent', {
      font: MONO,
      color: P.sun,
      css: middle,
    }),
  });
  gsap.set(link, { y: 1300, z: 60 });
  go(link, s[7] + 0.15, { y: 515 }, 0.6);
  go(link, s[8] - 0.5, { y: 1300 }, 0.45, 'power2.in');

  /* 9: back to the first picture */
  const again = s[8] - 0.35;
  put(shop, again, { x: 0, y: -1700 });
  put(me, again, { ...START, x: 1500, mood: 'happy' });
  go(shop, again, { y: -110 }, 0.85, 'power3.out');
  go(me, again + 0.1, { x: START.x }, 0.85, 'power3.out');
  return f.pose;
}
