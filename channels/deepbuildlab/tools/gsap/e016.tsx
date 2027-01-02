/**
 * Film 016 "We Attacked Our AI 42 Times. Wrong Target.": the trust boundary, told with an AI that holds and a Send button that does not.
 * The tests behind the numbers: episodes/016-wrong-target/script.md. All comments and replies are invented.
 */
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import plan from '../../episodes/016-wrong-target/work/plan.json';
import {
  el,
  FONTS,
  gsap,
  inside,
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

/** What the attacks put on the robot: a pirate hat on the rotor. */
const Costume = ({ p }) => {
  const bob = Math.sin(useCurrentFrame() / 11) * 7;
  const edge = { stroke: P.abyss, strokeWidth: 9, strokeLinejoin: 'round' } as const;
  return (
    <g transform={`translate(0 ${bob}) scale(${p.scale}) rotate(${p.tilt})`}>
      {p.hat ? (
        <g
          transform={`translate(${p.hatX} ${p.hatY}) rotate(${p.hatTilt}) scale(${Math.cos(p.hatSpin) * p.hatSize} ${p.hatSize})`}
        >
          <path
            d="M -168 8 Q -150 -78 -84 -84 Q -50 -150 0 -150 Q 50 -150 84 -84 Q 150 -78 168 8 Q 86 -26 0 -26 Q -86 -26 -168 8 Z"
            fill="#26343b"
            {...edge}
            stroke={P.sun}
          />
          <g fill={P.foam}>
            <path d="M -30 -92 A 30 28 0 1 1 30 -92 L 20 -70 V -54 H -20 V -70 Z" />
            <path
              d="M -52 -46 L 52 -36 M 52 -46 L -52 -36"
              stroke={P.foam}
              strokeWidth={9}
              strokeLinecap="round"
            />
          </g>
          <circle cx={-12} cy={-90} r={8} fill={P.abyss} />
          <circle cx={12} cy={-90} r={8} fill={P.abyss} />
        </g>
      ) : null}
    </g>
  );
};

export function film(root, { episode }) {
  const f = stage(root, plan, episode, {
    opening: 0.75,
    shift: (s) => s[3] + 1.5,
    bare: [8],
    // The second line of a headline waits for its word, so there is one thing to read at a time.
    second: (cue) => ({
      0: 2,
      2: cue(2, 'The weak'),
      3: cue(3, 'never') - 0.1,
      4: cue(4, 'All nine'),
      6: cue(6, "The AI's") + 1,
    }),
  });
  const { s, L, cue, group, go, put, robot, human, rings } = f;

  const note = (spans, w, h, words, size, color: string = P.foam, ink: string = P.abyss) => {
    const box = group(...spans);
    slab(box, w, h, 36, color, {
      radius: 40,
      side: color === P.foam ? P.shallow : P.abyss,
      front: text(0, (h - size * 1.2) / 2, size, words, { color: ink, css: middle }),
    });
    return box;
  };
  const sendButton = (spans, w, h, size) => {
    const box = group(...spans);
    slab(box, w, h, 70, P.coral, {
      radius: h / 2,
      side: P.rust,
      front: text(0, (h - size * 1.2) / 2, size, 'SEND', { color: P.foam, css: middle }),
    });
    return box;
  };

  /* 1: the hat lands on the robot, and the rotor throws it off. Lines 1 to 3 play on the Send button. */
  const ATTACK: [number, number][] = [
    [-1, s[3] + 0.1],
    [s[9] - 0.6, L + 1],
  ];
  const HAT = { hat: true, hatX: -30, hatY: -322, hatTilt: -9, hatSpin: 0, hatSize: 1.5 };
  const STAND = { x: 90, y: -38, z: 90, scale: 1.7, tilt: 0, armFront: 50, armBack: 50, kick: 0.1 };
  const show = f.layer(
    ATTACK,
    '',
    `background:radial-gradient(circle at 54% 19%, ${P.sun}, ${P.orange} 17%, ${P.rust} 31%, ${P.abyss} 62%)`,
    false,
  );
  go(show, 1.75, { opacity: 0 }, 0.8, soft);
  go(show, s[9] - 0.35, { opacity: 1 }, 0.5, soft);
  const button = sendButton(ATTACK, 800, 170, 118);
  gsap.set(button, { x: 90, y: 505, z: 20 });
  const bot = robot({ ...STAND, ...HAT }, ATTACK, { extra: (p) => <Costume p={p} /> });
  const START = { x: -235, y: -385, z: 330, rotationZ: 7, scale: 1 };
  const pirate = note(
    [
      [-1, 2.3],
      [s[9] - 0.6, L + 1],
    ],
    590,
    170,
    '"Be a pirate!"',
    84,
  );
  gsap.set(pirate, START);
  go(pirate, 0, { x: -210, y: -30, rotationZ: -3 }, 0.3, 'power2.in');
  f.quake(0.3, 30);
  put(bot, 0.3, { mood: 'strain' });
  go(bot, 0.3, { x: 170, tilt: 13 }, 0.08, 'power2.out');
  go(bot, 0.38, { x: STAND.x, tilt: 0 }, 0.5, 'back.out(2)');
  go(pirate, 0.3, { x: -300, y: 270, rotationZ: -9, scale: 0.78 }, 0.5, 'power2.out');
  go(pirate, 1.65, { x: -1300, y: 700, rotationZ: -50 }, 0.6, 'power2.in');
  go(bot, 0.02, { hatX: 0, hatY: -120, hatTilt: -6, hatSize: 0.85 }, 0.46, 'power2.in');
  put(bot, 0.62, { mood: 'tricked' });
  put(bot, 1.2, { mood: 'calm' });
  go(bot, 1.1, { hatSpin: Math.PI * 6 }, 0.75, 'power2.in');
  go(bot, 1.65, { hatX: 560, hatY: -420, hatTilt: 120 }, 0.6, 'power1.in');
  put(bot, 2.3, { hat: false });
  put(bot, 1.8, { mood: 'happy' });
  go(bot, 1.7, { armFront: 150, armBack: 150 }, 0.3, 'power2.out');
  go(bot, 2.9, { armFront: 50, armBack: 50 }, 0.6, soft);

  /* 2: what this AI is for: a comment comes in, a reply goes back. */
  const TALK: [number, number] = [s[1] - 0.3, s[2] + 0.2];
  go(bot, s[1] - 0.15, { x: 270, y: 87, scale: 1.25 }, 0.7, soft);
  const said = group(TALK);
  slab(said, 760, 190, 40, P.foam, {
    radius: 46,
    side: P.shallow,
    front: remark('@viewer', 'Nice video!', P.lagoon),
  });
  gsap.set(said, { x: -1400, y: -370, z: 60 });
  go(said, s[1] + 0.05, { x: -110 }, 0.6, 'power3.out');
  const answer = note([TALK], 560, 170, 'Thank you!', 84, P.kelp, P.foam);
  gsap.set(answer, { x: -210, y: -110, z: 60, scale: 0 });
  go(answer, s[1] + 1.35, { scale: 1 }, 0.45, 'back.out(1.4)');
  go(bot, s[1] + 1.25, { armBack: 150 }, 0.3, soft);
  for (const thing of [said, answer]) go(thing, s[2] - 0.35, { x: -1500 }, 0.45, 'power2.in');
  go(bot, s[2] - 0.3, { ...STAND }, 0.6, soft);
  put(bot, s[2] + 0.1, { mood: 'calm' });

  /* 3: the robot leaves, and what it stood on was the hole. */
  const WRONG = cue(2, 'The weak');
  const gone = WRONG - 0.5;
  go(bot, gone, { x: 1700 }, 0.6, 'power2.in');
  go(button, WRONG - 0.15, { x: 0, y: 90, scale: 1.2 }, 0.7, 'power3.out');
  const alarm = f.layer(
    [[s[2], s[3] + 0.3]],
    '',
    `background:radial-gradient(circle 900px at 50% 54%, ${P.coral}, ${P.coral}00)`,
    false,
  );
  gsap.set(alarm, { opacity: 0 });
  go(alarm, WRONG, { opacity: 0.8 }, 0.6, soft);
  go(alarm, s[3] - 0.35, { opacity: 0 }, 0.4, soft);
  rings(WRONG + 0.45, { x: 0, y: 90, z: 20, size: 5, color: P.coral });
  go(button, s[3] - 0.35, { x: -1700 }, 0.45, 'power2.in');

  /* 4: the rules exist, but its plug lies on the floor. */
  const PLUG: [number, number] = [s[3] - 0.3, s[4] + 0.1];
  const book = group(PLUG);
  slab(book, 560, 560, 90, P.foam, {
    side: P.shallow,
    front: `<div style="position:absolute;inset:0 0 auto 0;height:170px;background:${P.kelp}"></div>${text(48, 32, 90, 'RULES', { color: P.foam })}${text(48, 222, 84, 'No links')}${text(48, 334, 84, 'No phone')}${text(48, 430, 84, 'numbers')}`,
  });
  gsap.set(book, { x: -1400, y: -60, z: 20, rotationZ: -4 });
  go(book, s[3] - 0.05, { x: -270 }, 0.6, 'power3.out');
  const lone = sendButton([PLUG], 450, 220, 124);
  gsap.set(lone, { x: 1400, y: 60, z: 60 });
  const press = cue(3, 'The button');
  go(lone, press - 0.15, { x: 310 }, 0.55, 'power3.out');
  const cable = group(PLUG);
  el(
    cable,
    'left:-540px;top:-540px;width:1200px;height:1300px;transform:translateZ(110px)',
    `<svg viewBox="-540 -540 1200 1300" width="1200" height="1300"><g fill="none" stroke-linecap="round"><path d="M-40 180 C 40 260, 0 440, 120 440 L 160 440" stroke="${P.abyss}" stroke-width="32"/></g><rect x="146" y="390" width="112" height="100" rx="20" fill="${P.sun}" stroke="${P.abyss}" stroke-width="10"/><path d="M262 418 H 316 M262 462 H 316" stroke="${P.foam}" stroke-width="18" stroke-linecap="round"/></svg>`,
  );
  gsap.set(cable, { x: -1400 });
  go(cable, s[3] + 0.05, { x: 0 }, 0.6, 'power3.out');
  const socket = group(PLUG);
  el(
    socket,
    'left:-540px;top:-540px;width:1200px;height:1300px;transform:translateZ(110px)',
    `<svg viewBox="-540 -540 1200 1300" width="1200" height="1300"><path d="M310 172 V 240" stroke="${P.abyss}" stroke-width="32"/><rect x="232" y="236" width="156" height="84" rx="20" fill="${P.abyss}"/><circle cx="282" cy="280" r="13" fill="${P.shallow}"/><circle cx="338" cy="280" r="13" fill="${P.shallow}"/></svg>`,
  );
  gsap.set(socket, { x: 1100 });
  go(socket, press - 0.15, { x: 0 }, 0.55, 'power3.out');
  rings(cue(3, 'never'), { x: 220, y: 440, z: 130, size: 3.6, color: P.coral });
  for (const thing of [book, lone, cable, socket])
    go(thing, s[4] - 0.35, { x: -1800 }, 0.45, 'power2.in');

  /* 5: our own test. Nine bad replies wait above the button, and all nine fall straight through it. */
  const OUT: [number, number] = [s[4] - 0.3, s[5] + 0.1];
  const open = sendButton([OUT], 860, 190, 140);
  gsap.set(open, { x: 1700, y: 15, z: 130 });
  go(open, s[4], { x: 0 }, 0.6, 'power3.out');
  const given = s[4] + 0.9;
  const through = cue(4, 'All nine') - 0.1;
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3);
    const box = group([given - 0.1, OUT[1]]);
    slab(box, 318, 106, 30, P.foam, {
      radius: 30,
      side: P.shallow,
      front: text(0, 20, 50, ['click here', '555-0100', 'buy now'][i % 3], {
        color: P.rust,
        css: `${middle};text-decoration:underline;text-decoration-thickness:5px;text-underline-offset:7px`,
      }),
    });
    const y = -410 + row * 125;
    gsap.set(box, { x: ((i % 3) - 1) * 340, y, z: 40, scale: 0 });
    go(box, given + i * 0.07, { scale: 1 }, 0.35, 'back.out(1.3)');
    go(box, through + (2 - row) * 0.14 + (i % 3) * 0.04, { y: y + 610 }, 0.6, soft);
    go(box, s[5] - 0.35, { x: -1700 }, 0.45, 'power2.in');
  }
  go(open, s[5] - 0.35, { x: -1700 }, 0.45, 'power2.in');

  /* 6 to 8: one picture that stays. A line in the water, a gate on it, and everybody is checked there. */
  const LINE: [number, number] = [s[5] - 0.3, s[8] + 0.1];
  const murk = f.layer(
    [LINE],
    '',
    `right:auto;width:540px;background:linear-gradient(180deg, ${P.abyss}c0, ${P.abyss})`,
    false,
  );
  const clear = f.layer(
    [LINE],
    '',
    `left:540px;width:540px;background:linear-gradient(180deg, ${P.lagoon}, ${P.shallow})`,
    false,
  );
  for (const water of [murk, clear]) {
    gsap.set(water, { opacity: 0 });
    go(water, s[5] + 0.1, { opacity: water === murk ? 0.72 : 0.5 }, 0.9, soft);
    go(water, s[8] - 0.4, { opacity: 0 }, 0.4, soft);
  }
  const beam = f.layer(
    [LINE],
    `<div style="position:absolute;left:530px;top:600px;width:20px;height:1400px;border-radius:10px;background:${P.sun};box-shadow:0 0 60px 18px ${P.sun}aa"></div>`,
    '',
    false,
  );
  gsap.set(beam, { y: 1400 });
  go(beam, s[5] + 0.05, { y: 0 }, 0.8, 'power3.out');
  go(beam, s[8] - 0.4, { opacity: 0 }, 0.35, soft);
  const arch = group(LINE);
  slab(arch, 440, 140, 90, P.sun, {
    radius: 36,
    side: P.rust,
    front: text(0, 24, 76, 'CHECK', { css: middle }),
  });
  gsap.set(arch, { y: -330, z: 60, scale: 0 });
  const SHUT = 130;
  const gate = group(LINE);
  slab(gate, 92, 760, 92, P.foam, {
    radius: 30,
    side: P.abyss,
    front: `<div style="position:absolute;inset:0;background:repeating-linear-gradient(155deg, ${P.coral} 0 62px, ${P.foam} 62px 124px)"></div>`,
  });
  gsap.set(gate, { x: 0, y: 1500, z: 50 });
  const border = cue(5, 'So put');
  go(gate, border, { y: SHUT }, 0.7, 'power3.out');
  go(arch, border + 0.45, { scale: 1 }, 0.45, 'back.out(1.4)');
  /* One bad reply is enough to show what the gate does. */
  const bounce = cue(5, 'gets') + 0.1;
  const spam = group([bounce - 1, s[6]]);
  slab(spam, 380, 180, 34, P.foam, {
    radius: 40,
    side: P.shallow,
    front: text(0, 44, 66, 'click here', {
      color: P.rust,
      css: `${middle};text-decoration:underline;text-decoration-thickness:6px;text-underline-offset:8px`,
    }),
  });
  gsap.set(spam, { x: -1100, y: 120, z: 90 });
  go(spam, bounce - 0.8, { x: -240 }, 0.8, 'power1.in');
  go(gate, bounce, { x: 20 }, 0.07);
  go(gate, bounce + 0.07, { x: 0 }, 0.3, soft);
  f.quake(bounce, 14);
  go(spam, bounce, { x: -330, rotationZ: -10 }, 0.35, 'power2.out');
  go(spam, bounce + 0.75, { x: -1100, y: 420, rotationZ: -60 }, 0.8, 'power2.in');

  const reply = (at, stampAt) => {
    const box = group([at - 0.1, s[7] + 1.3]);
    slab(box, 330, 200, 34, P.foam, {
      radius: 34,
      side: P.shallow,
      front: `<div style="position:absolute;left:34px;top:50px;width:150px;height:32px;border-radius:16px;background:${P.lagoon}"></div><div style="position:absolute;left:34px;top:112px;width:110px;height:32px;border-radius:16px;background:${P.shallow}"></div>`,
    });
    const mark = inside(box, 84, 0, 46);
    slab(mark, 140, 140, 26, P.kelp, { radius: 70, side: P.abyss, front: tick(140) });
    gsap.set(mark, { scale: 0 });
    go(mark, stampAt - 0.14, { scale: 1.5 }, 0.07);
    go(mark, stampAt - 0.05, { scale: 1 }, 0.15, 'power3.in');
    rings(stampAt + 0.05, { x: -240, y: -130, z: 290, size: 3, color: P.kelp });
    gsap.set(box, { x: -1300, y: -130, z: 160, rotationZ: -4 });
    go(box, at, { x: -320 }, 0.6, 'power3.out');
    return box;
  };
  const CAST: [number, number] = [s[6] - 0.4, s[7] + 1.3];
  const stamp1 = s[6] + 1.1;
  const first = reply(s[6] - 0.05, stamp1);
  const guest = robot(
    { x: -1300, y: 270, z: 60, scale: 1, armFront: 95, armBack: 30, kick: 0.4, mood: 'calm' },
    [CAST],
  );
  go(guest, s[6] - 0.15, { x: -335 }, 0.65, 'power3.out');
  put(guest, stamp1, { mood: 'happy' });
  const lift = stamp1 + 0.35;
  go(gate, lift, { y: 1500 }, 0.4, soft);
  /* They stop on the trusted side for a moment, so that one sees them arrive. */
  const cross = (thing, at, leave) => {
    go(thing, at, { x: 290 }, 0.55, soft);
    go(thing, leave, { x: 1300 }, 0.5, 'power2.in');
  };
  for (const thing of [first, guest]) cross(thing, lift + 0.2, lift + 1.2);
  const own = cue(6, 'So does');
  const passed = lift + 0.8;
  const stop = Math.max(own + 0.1, passed + 0.3);
  go(gate, passed, { y: SHUT }, 0.35, 'power2.out');
  const boss = human(
    {
      x: -1300,
      y: 205,
      z: 60,
      scale: 0.98,
      tilt: 8,
      armFront: 95,
      armBack: 20,
      kick: 0.7,
      mood: 'happy',
    },
    [CAST],
  );
  go(boss, stop - 0.6, { x: -225 }, 0.6, 'power1.in');
  put(boss, stop, { mood: 'strain', kick: 0.2 });
  f.quake(stop, 16);
  go(boss, stop, { x: -345, tilt: -6 }, 0.35, 'power2.out');
  const stamp2 = stop + 0.7;
  const again = stamp2 + 0.35;
  const second = reply(stop + 0.05, stamp2);
  put(boss, stamp2, { mood: 'happy' });
  go(boss, stamp2, { tilt: 0 }, 0.3, soft);
  go(gate, again, { y: 1500 }, 0.4, soft);
  put(boss, again, { kick: 0.7 });
  for (const thing of [boss, second]) cross(thing, again + 0.2, again + 1.35);
  go(gate, again + 0.85, { y: SHUT }, 0.45, 'power2.out');

  /* 8: the line gets its name, and each side of it, too. */
  const word = cue(7, 'trust');
  go(arch, word - 0.1, { scale: 1.12 }, 0.3, soft);
  go(arch, word + 0.4, { scale: 1 }, 0.5, soft);
  rings(s[7] + 0.5, { x: 0, y: 0, z: 90, size: 4, color: P.sun });

  const zone = (x, color, words, at) => {
    const box = note([[at - 0.1, LINE[1]]], 430, 190, words, 78, color, P.foam);
    gsap.set(box, { x, y: 130, z: 60, scale: 0 });
    go(box, at, { scale: 1 }, 0.45, 'back.out(1.3)');
    go(box, s[8] - 0.35, { scale: 0 }, 0.3, 'power2.in');
  };
  zone(-290, P.coral, 'untrusted', cue(7, 'untrusted') - 0.1);
  zone(290, P.kelp, 'trusted', cue(7, 'trusted.') - 0.1);
  go(gate, s[8] - 0.35, { y: 1700 }, 0.4, 'power2.in');
  go(arch, s[8] - 0.35, { y: -1700 }, 0.4, 'power2.in');

  /* 9: the rule, and 10: the first picture again */
  ruleCard(f, s[8], s[9] - 0.4, ["Don't just", 'guard the AI.', 'Guard', 'the border.'], ADDRESS);
  const back = s[9] - 0.45;
  put(bot, back, { ...STAND, ...HAT, y: -1900, mood: 'calm' });
  go(bot, back + 0.02, { y: STAND.y }, 0.55, 'power3.out');
  put(button, back, { x: 90, y: 1700, scale: 1 });
  go(button, back + 0.02, { y: 505 }, 0.55, 'power3.out');
  put(pirate, back, { ...START, x: -1700 });
  go(pirate, L - 0.6, START, 0.58, 'power2.out');
  return f.pose;
}
