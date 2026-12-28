// A cat and a dog inside twelve shining rings. Every ring that breaks belongs to the one who found its gap.
import { facer, INK } from './faces.js';
import { ease, frameAt, hash, pop, TAU, writer } from './kit.js';
import { FPS, RINGS } from './sim.mjs';

const CAT = '#FF9A3D';
const DOG = '#6FD0FF';
const NAME = ['CAT', 'DOG'];
const COLOR = [CAT, DOG];

export function catdog(show, c) {
  const face = facer(c);
  const write = writer(c, '"Rubik", "Arial Black", Arial, sans-serif');
  const breaks = show.events.filter((e) => e.kind === 'break');
  const over = show.events.find((e) => e.kind === 'win').t;
  const walls = show.events.filter((e) => e.kind === 'wall');
  const hue = (i) => (i / RINGS.many) * 300 + 330;

  function sky(t) {
    const g = c.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, '#170C45');
    g.addColorStop(0.55, '#3A1261');
    g.addColorStop(1, '#0B1540');
    c.fillStyle = g;
    c.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 130; i++) {
      c.fillStyle = `rgba(255,255,255,${0.2 + 0.5 * Math.abs(Math.sin(t * (0.6 + hash(i)) + i))})`;
      const s = 2 + hash(i * 3) * 4;
      c.fillRect(hash(i * 7) * 1080, (hash(i * 13) * 1920 + t * 14 * (1 + hash(i))) % 1920, s, s);
    }
  }

  function rings(frame, t) {
    frame.rings.forEach((ring, i) => {
      if (ring.broken !== null) return;
      const r = RINGS.first + i * RINGS.step;
      const inner = frame.rings.findIndex((o) => o.broken === null) === i;
      // The ring that was just touched lights up.
      const touch = inner ? walls.findLast((w) => w.t <= t) : null;
      const flash = touch ? Math.exp(-(t - touch.t) * 9) : 0;
      const [from, to] = [ring.angle + RINGS.gap / 2, ring.angle + TAU - RINGS.gap / 2];
      c.lineCap = 'round';
      for (const [width, alpha, light] of [
        [26 + flash * 16, 0.16 + flash * 0.25, 60],
        [11, 1, 62 + flash * 30],
        [4, 0.8, 86],
      ]) {
        c.strokeStyle = `hsla(${hue(i)},95%,${light}%,${alpha})`;
        c.lineWidth = width;
        c.beginPath();
        c.arc(0, 0, r, from, to);
        c.stroke();
      }
    });
  }

  function sparks(t) {
    breaks.forEach((e, n) => {
      const age = t - e.t;
      if (age < 0 || age > 1.1) return;
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * TAU + hash(i + n);
        const r = e.r + (120 + hash(i * 3 + n) * 420) * (1 - Math.exp(-age * 2.6)) * 0.8;
        c.fillStyle = `hsla(${hue(n)},95%,${65 + hash(i) * 25}%,${1 - ease(age / 1.1)})`;
        const s = 5 + hash(i * 5) * 11;
        c.fillRect(Math.cos(a) * r - s / 2, Math.sin(a) * r + 260 * age * age - s / 2, s, s);
      }
      c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - ease(age / 0.35))})`;
      c.lineWidth = 14;
      c.beginPath();
      c.arc(0, 0, e.r + age * 460, 0, TAU);
      c.stroke();
    });
  }

  return function paint(t) {
    sky(t);
    const frame = frameAt(show, t);
    const now = Math.round(t * FPS);
    const last = breaks.findLast((e) => e.t <= t);
    const shock = last ? Math.exp(-(t - last.t) * 9) * 12 : 0;
    c.save();
    c.translate(RINGS.x + Math.sin(t * 80) * shock, RINGS.y + Math.cos(t * 93) * shock);
    rings(frame, t);
    frame.balls.forEach((_, i) => {
      for (let k = 22; k > 0; k--) {
        const old = show.frames[now - k]?.balls[i];
        if (!old) continue;
        c.fillStyle = COLOR[i];
        c.globalAlpha = 0.3 * (1 - k / 23);
        c.beginPath();
        c.arc(old.x, old.y, RINGS.ball * (1 - k / 32), 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
    });
    frame.balls.forEach((b, i) => {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(Math.max(-0.5, Math.min(0.5, b.vx / 1400)));
      face(i, RINGS.ball, '', t);
      c.restore();
    });
    sparks(t);
    c.restore();

    const got = [0, 1].map((i) => breaks.filter((e) => e.who === i && e.t <= t).length);
    if (t > over + 0.25) {
      const k = pop((t - over - 0.25) / 0.45);
      c.save();
      c.translate(540, 1000);
      for (let i = 0; i < 18; i++) {
        c.rotate(TAU / 18);
        c.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.03)';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(1300, -120);
        c.lineTo(1300, 120);
        c.fill();
      }
      c.rotate(Math.sin(t * 7) * 0.09);
      face(show.winner, 250 * k, 'win', t);
      c.restore();
      write(`${NAME[show.winner]} ESCAPED!`, 540, 330, 150 * k, COLOR[show.winner], {
        width: 980,
        edge: INK,
      });
      write('Cat or dog? Be honest.', 540, 1410, 72, '#fff', { width: 900, edge: INK });
      return;
    }
    if (t < 3) {
      write('CAT or DOG?', 540, 190, 140, '#fff', { width: 980, edge: INK });
      write('Who escapes first?', 540, 318, 78, '#FFD84D', { edge: INK });
    } else {
      const left = RINGS.many - breaks.filter((e) => e.t <= t).length;
      const beat = last ? 1 + 0.35 * Math.exp(-(t - last.t) * 7) : 1;
      write(String(left), 540, 200, 170 * beat, '#fff', { edge: INK });
      write(left === 1 ? 'LAST RING!' : 'RINGS LEFT', 540, 322, 58, '#FFD84D', { edge: INK });
      [180, 900].forEach((x, i) => {
        const bump = last?.who === i ? Math.exp(-(t - last.t) * 6) * 0.3 : 0;
        c.save();
        c.translate(x, 210);
        face(i, 66 * (1 + bump), '', t);
        c.restore();
        write(String(got[i]), x, 340, 82 * (1 + bump), COLOR[i], { edge: INK });
      });
    }
  };
}
