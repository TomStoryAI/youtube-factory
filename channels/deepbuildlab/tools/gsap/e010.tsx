/**
 * Film 010 "You Don't Need an AI Agent for Everything": a robot answers a comment, then robots fill the screen. Four programs and
 * a database crash down around one comment, Docker swallows them, and the human types: stop agreeing with me. What is left
 * is a page we already had: the AI writes, a human sends.
 */
import plan from '../../episodes/010-you-dont-need-an-ai-agent-for-everything/work/plan.json';
import { FONTS, gsap, head, MONO, P, REPO, remark, slab, soft, stage, text } from './factory';

export const fonts = FONTS;
export const seconds = plan.targetDuration;

const PARTS = [
  ['Collector', P.shallow, -302, -200],
  ['Writer', P.sun, 302, -200],
  ['Poster', P.orange, -262, 315],
  ['Dashboard', P.shallow, 262, 315],
] as const;
const middle = 'left:0;right:0;text-align:center';
const CLONES = [
  [-330, -330],
  [0, -350],
  [330, -330],
  [-330, -40],
  [330, -40],
  [-330, 260],
  [0, 300],
  [330, 260],
  [-170, 480],
  [170, 480],
] as const;
const ANSWER = 'With code. And him.';

export function film(root, { episode }) {
  const f = stage(root, plan, episode, { shift: (s) => s[6] + 1 });
  const { s, L, end, cue, group, go, put, robot, human, rings, extras } = f;

  /* what we built: a comment comes in, the robot types, a human sends */
  const desk: [number, number][] = [
    [-1, s[1] + 0.7],
    [s[7] - 0.6, L + 1],
  ];
  const question = group(...desk);
  slab(question, 940, 190, 40, P.foam, {
    side: P.lagoon,
    front: remark('@viewer', 'How did you make this?'),
  });
  const reply = group(...desk);
  slab(reply, 860, 190, 50, P.foam, {
    side: P.sun,
    front: `<div style="position:absolute;left:0;top:0;bottom:0;width:22px;background:${P.sun}"></div>${text(60, 26, 36, 'Our agent', { css: 'opacity:.6' })}<div class="type" style="position:absolute;left:60px;top:80px;font:700 54px/1.2 ${MONO};color:${P.abyss};white-space:pre"></div>`,
  });
  const send = group(...desk);
  slab(send, 300, 130, 60, P.sun, {
    radius: 65,
    front: text(0, 28, 60, 'Send', { css: middle }),
  });
  const HOME = {
    question: { x: 0, y: -330, z: 0, rotationZ: 0 },
    reply: { x: 40, y: -90, z: 60, rotationZ: 0 },
    send: { x: 130, y: 330, z: 60, rotationZ: 0 },
    maker: { x: -240, y: 270, armFront: 105 },
    sender: { x: 400, y: 210, armFront: 95 },
  };
  gsap.set(question, HOME.question);
  gsap.set(reply, HOME.reply);
  gsap.set(send, HOME.send);
  const maker = robot({ ...HOME.maker, z: 180, scale: 0.95 }, desk);
  const sender = human({ ...HOME.sender, z: 180, scale: 0.62, flip: true }, desk);
  const words = reply.querySelector('.type');
  const typedBy = cue(0, 'YouTube');
  extras.push((t) => {
    const p = t > s[7] - 1 ? 0 : Math.min(1, Math.max(0, t / typedBy));
    const mark = p < 1 ? `<span style="color:${P.coral}">▌</span>` : '';
    words.innerHTML = ANSWER.slice(0, 5 + Math.round(p * (ANSWER.length - 5))) + mark;
  });
  for (let t = 0.05; t < typedBy - 0.1; t += 0.26) {
    go(maker, t, { armFront: 132 }, 0.12, soft);
    go(maker, t + 0.13, { armFront: 105 }, 0.12, soft);
  }
  const press = typedBy + 0.45;
  put(maker, typedBy, { mood: 'happy' });
  go(sender, press - 0.16, { armFront: 62, x: 370 }, 0.16, 'power2.in');
  go(send, press, { z: 6 }, 0.07, 'power1.in');
  go(send, press + 0.09, { z: 60 }, 0.2, 'power1.out');
  rings(press, { x: 130, y: 330, z: 120, size: 4 });
  go(sender, press + 0.2, { armFront: 150 }, 0.4);
  put(sender, press, { mood: 'happy' });

  /* agents for everything */
  const flood = cue(1, "you don't") - 0.2;
  go(question, s[1] - 0.1, { y: -1500 }, 0.6, 'power2.in');
  go(reply, s[1] - 0.05, { x: 1300 }, 0.6, 'power2.in');
  go(send, s[1], { y: 1400 }, 0.6, 'power2.in');
  go(sender, s[1] - 0.05, { x: 1000 }, 0.6, 'power2.in');
  go(maker, s[1], { x: 0, y: -40, scale: 0.9 }, 0.8);
  put(maker, cue(1, 'agent'), { mood: 'strain' });
  CLONES.forEach(([x, y], i) => {
    const more = robot(
      {
        x: x * 3 || 200,
        y: y - 1500,
        z: 40 + (i % 3) * 40,
        scale: 0.72,
        armFront: 150,
        mood: 'happy',
      },
      [[flood - 0.1, s[2] + 0.8]],
      { suit: [P.sun, P.kelp, P.coral, P.shallow][i % 4] },
    );
    go(more, flood + i * 0.09, { x, y }, 0.55, 'power3.out');
    go(more, flood + 0.6 + i * 0.09, { armFront: 60 }, 0.3, soft);
    go(more, flood + 0.9 + i * 0.09, { armFront: 160 }, 0.3, soft);
    go(
      more,
      s[2] - 0.25 + (i % 4) * 0.04,
      { y: y + 1500, tilt: i % 2 ? 50 : -50 },
      0.8,
      'power2.in',
    );
  });
  go(maker, s[2] - 0.3, { y: 1500, tilt: 40 }, 0.8, 'power2.in');

  /* the first plan: four programs and a database around one comment */
  const comment = group([s[2] - 0.4, s[4] + 0.6]);
  slab(comment, 400, 220, 40, P.foam, {
    radius: 60,
    side: P.lagoon,
    front: `${text(0, 40, 92, '1', { css: middle })}${text(0, 138, 40, 'comment', { css: middle })}`,
  });
  gsap.set(comment, { y: -1500, z: 40 });
  go(comment, s[2] - 0.15, { y: 70 }, 0.7);
  go(comment, cue(2, 'one open') - 0.1, { scale: 1.3, z: 200 }, 0.35, 'power2.out');

  const falls = cue(2, 'four') - 0.25;
  const parts = PARTS.map(([name, color, x, y], i) => {
    const part = group([falls - 0.3, s[4] + 0.6]);
    slab(part, 420, 230, 90, color, {
      front: `${text(0, 72, 68, name, { css: middle })}<div style="position:absolute;left:36px;right:36px;bottom:34px;height:14px;border-radius:7px;background:${P.abyss};opacity:.25"></div>`,
    });
    gsap.set(part, { x: x * 1.4, y: -1700, z: 200, rotationZ: i % 2 ? 24 : -24 });
    const t = falls + i * 0.24;
    go(part, t, { x, y, z: 0, rotationZ: i % 2 ? 2 : -2 }, 0.5, 'power3.in');
    rings(t + 0.48, { x, y, z: -60, count: 1, size: 3, color: P.foam });
    return part;
  });
  const base = group([falls, s[4] + 0.6]);
  slab(base, 640, 130, 110, P.kelp, {
    radius: 65,
    front: text(0, 24, 66, 'Database', { color: P.foam, css: middle }),
  });
  gsap.set(base, { x: 0, y: 1500, z: 120 });
  go(base, cue(2, 'database') - 0.35, { y: 490 }, 0.6);

  const builder = robot({ x: 0, y: -1500, z: 230, scale: 0.6, armFront: 70, mood: 'happy' }, [
    [s[2] - 0.2, s[5] + 0.6],
  ]);
  go(builder, s[2] + 0.1, { y: -230 }, 0.7);
  go(builder, falls, { armFront: 150, armBack: 150 }, 0.4, soft);

  /* into the container with everything */
  const box = group([s[3] - 0.2, s[5] + 0.6]);
  slab(box, 900, 400, 200, P.lagoon, {
    side: P.reef,
    front: `${Array.from({ length: 11 }, (_, i) => `<div style="position:absolute;top:24px;bottom:24px;left:${40 + i * 76}px;width:34px;border-radius:12px;background:${P.reef};opacity:.45"></div>`).join('')}${text(0, 120, 128, 'Docker', { color: P.foam, css: middle })}`,
  });
  gsap.set(box, { x: 1500, y: 20, z: 0, rotationY: -50 });
  go(box, s[3] + 0.35, { x: 0, rotationY: -8 }, 1.1);
  go(comment, s[3] - 0.1, { y: 20, scale: 0.2, z: -40 }, 0.8, 'power2.in');
  parts.forEach((part, i) => {
    go(part, s[3] + 0.1 + i * 0.07, { x: 0, y: 20, z: -40, scale: 0.3, rotationZ: 0 }, 0.8);
  });
  go(base, s[3] + 0.3, { y: 20, z: -40, scale: 0.3 }, 0.8);
  const says = group([s[3], s[4] + 0.8]);
  slab(says, 860, 150, 34, P.foam, {
    radius: 60,
    side: P.sun,
    front: text(0, 42, 52, '"Yes, I\'d run it in Docker."', { css: middle }),
  });
  gsap.set(says, { x: 0, y: 1500, z: 160 });
  go(says, cue(3, 'Claude said') - 0.15, { y: 420 }, 0.75);
  go(builder, s[3] + 0.1, { x: -300, y: -260, armFront: 60, armBack: 20 }, 0.9);
  go(builder, cue(3, 'yes') - 0.1, { armFront: 165 }, 0.3, 'power2.out');
  const boss = human({ x: 1000, y: -180, z: 230, scale: 0.6, flip: true, armFront: 50 }, [
    [s[3], s[5] + 0.6],
  ]);
  go(boss, s[3] + 0.2, { x: 320 }, 0.9);

  /* typed in capitals */
  const admits = cue(4, 'Claude answered');
  const LINE = 'STOP AGREEING\nWITH ME';
  const chat = group([s[4] - 0.4, s[5] + 0.4]);
  slab(chat, 940, 440, 50, P.foam, {
    side: P.coral,
    front: `${head(P.coral, 110, 'Me')}<div class="type" style="position:absolute;left:46px;top:160px;font:700 100px/1.2 ${MONO};color:${P.abyss};white-space:pre"></div>`,
  });
  gsap.set(chat, { y: 1500, rotationX: 60, z: 120 });
  go(chat, s[4] - 0.3, { y: 220, rotationX: 4 }, 0.8);
  const typed = chat.querySelector('.type');
  extras.push((t) => {
    const from = cue(4, 'stop') - 0.25;
    const p = Math.min(1, Math.max(0, (t - from) / (admits - 0.45 - from)));
    const mark = Math.floor(t * 3) % 2 ? '' : `<span style="color:${P.coral}">▌</span>`;
    typed.innerHTML = LINE.slice(0, Math.floor(p * LINE.length)) + mark;
  });
  go(says, s[4] - 0.35, { y: 1500 }, 0.7, 'power2.in');
  go(box, s[4] - 0.2, { y: -170, z: -260, scale: 0.8, rotationY: 8 }, 0.9);
  put(boss, cue(4, 'stop') - 0.1, { mood: 'strain' });
  go(boss, cue(4, 'stop') - 0.2, { armFront: 120 }, 0.3, 'power2.out');
  put(builder, cue(4, 'agreeing'), { mood: 'strain' });
  go(builder, cue(4, 'agreeing'), { armFront: 20, armBack: -20, x: -350, tilt: -10 }, 0.4);
  go(chat, admits - 0.1, { y: 1500, rotationX: -40 }, 0.7, 'power2.in');

  /* it admits it, and the container goes down */
  const sorry = group([admits - 0.2, s[5] + 0.8]);
  slab(sorry, 900, 220, 50, P.foam, {
    radius: 70,
    side: P.orange,
    front: text(0, 58, 88, '"I overbuilt this."', { css: middle }),
  });
  gsap.set(sorry, { y: 1400, z: 120, rotationX: 40 });
  go(sorry, cue(4, 'I overbuilt') - 0.4, { y: 300, rotationX: 0 }, 0.6);
  go(box, cue(4, 'I overbuilt') - 0.1, { y: 1700, rotationZ: 38, rotationX: 40 }, 1.0, 'power2.in');
  go(builder, admits, { x: -60, y: -60, scale: 0.85, tilt: 0, armBack: 20 }, 0.8);
  put(boss, admits + 0.5, { mood: 'calm' });
  go(boss, admits, { armFront: 40, y: -230 }, 0.8);
  go(sorry, s[5] - 0.3, { y: 1500 }, 0.7, 'power2.in');
  go(builder, s[5] - 0.3, { x: -1000 }, 0.7, 'power2.in');
  go(boss, s[5] - 0.3, { x: 1000 }, 0.7, 'power2.in');

  /* the page we already had: the AI writes, a human sends */
  const page = group([s[5] - 0.4, s[6] + 0.8]);
  slab(page, 900, 700, 50, P.foam, {
    side: P.lagoon,
    front: `${head(P.shallow, 110, 'Our dashboard')}<div style="position:absolute;left:0;top:112px;width:100%">${remark('@viewer', 'How did you make this?')}</div><div style="position:absolute;left:44px;right:44px;top:310px;height:150px;border-radius:28px;border:6px solid ${P.shallow};box-sizing:border-box"></div><div class="draft" style="position:absolute;left:80px;top:352px;font:700 50px/1.2 ${MONO};color:${P.abyss};white-space:pre"></div>`,
  });
  gsap.set(page, { y: 1500, rotationX: 60 });
  go(page, s[5] - 0.15, { y: -40, rotationX: 4, rotationY: -6 }, 0.9);
  go(page, s[5] + 1, { rotationY: 6 }, end(5) - s[5] - 1.4, soft);
  const draft = page.querySelector('.draft');
  const writes = cue(5, 'writes') - 0.2;
  const clicks = cue(5, 'clicks') + 0.1;
  extras.push((t) => {
    const p = Math.min(1, Math.max(0, (t - writes) / (clicks - 0.5 - writes)));
    draft.textContent = ANSWER.slice(0, Math.round(p * ANSWER.length));
  });
  const button = group([s[5] - 0.4, s[6] + 0.8]);
  slab(button, 340, 130, 60, P.sun, {
    radius: 65,
    front: text(0, 26, 62, 'Send', { css: middle }),
  });
  gsap.set(button, { x: 60, y: 1700, z: 90 });
  go(button, s[5] - 0.05, { y: 225 }, 0.9);
  const writer = robot({ x: -900, y: 200, z: 200, scale: 0.72, armFront: 105 }, [
    [s[5] - 0.2, s[6] + 0.7],
  ]);
  go(writer, s[5], { x: -330, y: 300 }, 0.8);
  for (let t = writes; t < clicks - 0.5; t += 0.26) {
    go(writer, t, { armFront: 140 }, 0.12, soft);
    go(writer, t + 0.13, { armFront: 105 }, 0.12, soft);
  }
  const me = human({ x: 1000, y: 160, z: 220, scale: 0.66, flip: true, armFront: 100 }, [
    [s[5] - 0.2, s[6] + 0.7],
  ]);
  go(me, cue(5, 'and a human') - 0.4, { x: 375 }, 0.8);
  go(me, clicks - 0.15, { armFront: 62 }, 0.15, 'power2.in');
  go(button, clicks, { z: 34 }, 0.07, 'power1.in');
  go(button, clicks + 0.09, { z: 90 }, 0.2, 'power1.out');
  rings(clicks, { x: 60, y: 225, z: 150, size: 4 });
  put(me, clicks, { mood: 'happy' });
  put(writer, clicks, { mood: 'happy' });
  go(me, clicks + 0.25, { armFront: 140 }, 0.4);
  const had = group([s[5], s[6] + 0.8]);
  slab(had, 620, 130, 34, P.kelp, {
    radius: 30,
    front: text(0, 28, 60, 'We already had it', { color: P.foam, css: middle }),
  });
  const known = cue(5, 'already') - 0.1;
  gsap.set(had, { x: 0, y: -330, z: 700, scale: 1.4, opacity: 0, rotationZ: -14 });
  put(had, known, { opacity: 1 });
  go(had, known, { z: 120, scale: 1, rotationZ: -5 }, 0.28, 'power3.in');
  go(had, s[6] - 0.35, { x: -1300 }, 0.7, 'power2.in');
  go(page, s[6] - 0.35, { x: -1300, rotationY: 50 }, 0.8, 'power2.in');
  go(button, s[6] - 0.35, { y: 1500 }, 0.7, 'power2.in');
  go(writer, s[6] - 0.35, { x: -1100 }, 0.7, 'power2.in');
  go(me, s[6] - 0.35, { x: 1100 }, 0.7, 'power2.in');

  /* to copy */
  const copy = group([s[6] - 0.4, s[7] + 0.9]);
  slab(copy, 940, 640, 50, P.foam, {
    side: P.sun,
    front: `${head(P.sun, 124, 'Before you build an agent')}${text(0, 190, 112, 'What do we<br>already have?', { css: `${middle};line-height:1.1` })}<div style="position:absolute;left:0;right:0;bottom:0;height:104px;background:${P.abyss}"></div>${text(46, 562, 36, REPO, { font: MONO, color: P.sun })}`,
  });
  gsap.set(copy, { y: 1500, rotationX: 60, rotationY: -14 });
  go(copy, s[6] - 0.15, { y: 60, rotationX: 4, rotationY: -7 }, 1.0);
  go(copy, s[6] + 1, { rotationY: 7 }, end(6) - s[6] - 1.5, soft);
  go(copy, s[7] - 0.5, { y: 1700, rotationX: -50 }, 0.45, 'power2.in');

  /* back to the first picture */
  const back = L - s[7] + 0.1;
  put(question, s[7] - 0.55, { ...HOME.question, y: -1500 });
  put(reply, s[7] - 0.55, { ...HOME.reply, x: 1300 });
  put(send, s[7] - 0.55, { ...HOME.send, y: 1500 });
  put(maker, s[7] - 0.55, { ...HOME.maker, x: -1100, scale: 0.95, tilt: 0, mood: 'calm' });
  put(sender, s[7] - 0.55, { ...HOME.sender, x: 1100, mood: 'calm' });
  go(question, s[7] - 0.15, HOME.question, back);
  go(reply, s[7] - 0.15, HOME.reply, back);
  go(send, s[7] - 0.15, HOME.send, back);
  go(maker, s[7] - 0.15, HOME.maker, back);
  go(sender, s[7] - 0.15, HOME.sender, back);
  return f.pose;
}
