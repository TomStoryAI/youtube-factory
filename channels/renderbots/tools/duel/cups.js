// Follow the cat: cups change places in front of a pattern that tries to make you dizzy.
import { ASK, DOWN } from './cups.mjs';
import { COATS, facer, INK } from './faces.js';
import { ease, hash, pop, TAU, writer } from './kit.js';

const TABLE = 1130;
const HUES = [
  [285, 330, '#FF3D81'],
  [205, 175, '#FFC21A'],
  [350, 30, '#7B3DFF'],
];
const LEVEL = ['EASY', 'HARD', 'INSANE'];

export function cups(show, c) {
  const write = writer(c, '"Rubik", "Arial Black", Arial, sans-serif');
  const face = facer(c);
  const over = show.rounds.at(-1).end;

  function dizzy(t, n, calm) {
    const [h1, h2] = HUES[n];
    c.fillStyle = `hsl(${h1},75%,20%)`;
    c.fillRect(0, 0, 1080, 1920);
    c.save();
    c.translate(540, 860);
    const turn = t * (0.25 + n * 0.45) * calm;
    // Spiral arms of blocks: the faster the round, the stronger the pull.
    for (let ring = 0; ring < 15; ring++) {
      const [r0, r1] = [60 * 1.28 ** ring * 0.5, 60 * 1.28 ** (ring + 1) * 0.5];
      const spin = turn * (ring % 2 ? -1 : 1) + ring * 0.22;
      for (let i = 0; i < 12; i += 1) {
        c.fillStyle = `hsl(${i % 2 ? h1 : h2},78%,${i % 2 ? 27 : 40 - ring}%)`;
        const a = spin + (i / 12) * TAU;
        c.beginPath();
        c.arc(0, 0, r1, a, a + TAU / 12 + 0.01);
        c.arc(0, 0, r0, a + TAU / 12 + 0.01, a, true);
        c.fill();
      }
    }
    c.restore();
    const g = c.createRadialGradient(540, 900, 200, 540, 900, 1100);
    g.addColorStop(0, 'rgba(8,2,30,.05)');
    g.addColorStop(1, 'rgba(8,2,30,.8)');
    c.fillStyle = g;
    c.fillRect(0, 0, 1080, 1920);
    // The table.
    c.fillStyle = `hsl(${h2},60%,24%)`;
    c.beginPath();
    c.ellipse(540, TABLE + 60, 660, 215, 0, 0, TAU);
    c.fill();
    c.fillStyle = `hsl(${h2},62%,46%)`;
    c.beginPath();
    c.ellipse(540, TABLE + 24, 660, 215, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)';
    c.lineWidth = 8;
    c.beginPath();
    c.ellipse(540, TABLE + 24, 610, 185, 0, 0, TAU);
    c.stroke();
  }

  const spot = (i, many) =>
    540 + (i - (many - 1) / 2) * (many === 3 ? 320 : many === 4 ? 250 : 205);

  function cup(x, y, size, lift, tilt, color) {
    const [w, h] = [116 * size, 270 * size];
    c.fillStyle = `rgba(5,0,25,${0.4 - Math.min(0.25, lift / 900)})`;
    c.beginPath();
    c.ellipse(x, y + 12, w * 1.12, 30 * size, 0, 0, TAU);
    c.fill();
    c.save();
    c.translate(x, y - lift);
    c.rotate(tilt);
    const side = c.createLinearGradient(-w, 0, w, 0);
    side.addColorStop(0, '#1b0b33');
    side.addColorStop(0.18, color);
    side.addColorStop(0.42, '#fff');
    side.addColorStop(0.56, color);
    side.addColorStop(1, '#1b0b33');
    const body = () => {
      c.beginPath();
      c.moveTo(-w, 0);
      c.lineTo(-w * 0.7, -h);
      c.quadraticCurveTo(0, -h - 34 * size, w * 0.7, -h);
      c.lineTo(w, 0);
      c.quadraticCurveTo(0, 46 * size, -w, 0);
      c.closePath();
    };
    body();
    c.fillStyle = color;
    c.fill();
    c.globalAlpha = 0.55;
    c.fillStyle = side;
    c.fill();
    c.globalAlpha = 1;
    c.save();
    body();
    c.clip();
    c.strokeStyle = 'rgba(255,255,255,.9)';
    c.lineWidth = 30 * size;
    for (const k of [0.3, 0.62]) {
      c.beginPath();
      c.moveTo(-w * 1.1, -h * k);
      c.quadraticCurveTo(0, -h * k + 40 * size, w * 1.1, -h * k);
      c.stroke();
    }
    c.restore();
    body();
    c.strokeStyle = INK;
    c.lineWidth = 9 * size;
    c.stroke();
    c.restore();
  }

  function game(round, n, t) {
    const color = HUES[n][2];
    const many = round.cups;
    const size = many === 3 ? 1.12 : many === 4 ? 0.95 : 0.8;
    // Cups are told apart by where they started.
    const where = Array.from({ length: many }, (_, i) => i);
    const list = where.map((i) => ({ x: spot(i, many), y: TABLE, z: 0, k: 1, tilt: 0 }));
    for (const s of round.swaps) {
      const p = (t - s.t) / (round.step * 0.94);
      if (p <= 0) break;
      const [one, two] = [where.indexOf(s.a), where.indexOf(s.b)];
      if (p >= 1) {
        where[one] = s.b;
        where[two] = s.a;
        list[one].x = spot(s.b, many);
        list[two].x = spot(s.a, many);
        continue;
      }
      const e = ease(p);
      for (const [who, from, to, front] of [
        [one, s.a, s.b, s.over ? 1 : -1],
        [two, s.b, s.a, s.over ? -1 : 1],
      ]) {
        const arc = Math.sin(e * Math.PI) * front;
        list[who].x = spot(from, many) + (spot(to, many) - spot(from, many)) * e;
        list[who].y = TABLE + arc * 105;
        list[who].z = arc;
        list[who].k = 1 + arc * 0.13;
        list[who].tilt = Math.sin(p * TAU) * 0.1 * Math.sign(to - from);
      }
    }
    const down = ease((t - round.start - round.show) / DOWN);
    const up = pop((t - round.reveal) / 0.35);
    const shown = t >= round.reveal;
    const cat = list[round.first];
    const peek = shown ? up : 1 - down;
    if (peek > 0.02) {
      const jump = shown ? Math.abs(Math.sin((t - round.reveal) * 9)) * 34 : 0;
      c.save();
      c.translate(cat.x, TABLE - 74 * size - jump);
      face(0, 76 * size, 'win', t, COATS.orange);
      c.restore();
    }
    list
      .map((o, i) => ({ ...o, i }))
      .sort((a, b) => a.z - b.z)
      .forEach((o) => {
        const lift = o.i === round.first ? peek * 330 * size : 0;
        cup(o.x, o.y, size * o.k, lift, o.tilt + (lift ? 0.16 * peek : 0), color);
      });
    if (t >= round.ask)
      for (let i = 0; i < many; i++) {
        const right = shown && i === round.cat;
        const k = pop((t - round.ask - i * 0.05) / 0.25);
        const x = spot(i, many);
        c.globalAlpha = shown && !right ? 0.35 : 1;
        c.fillStyle = right ? '#2EDB6A' : '#fff';
        c.beginPath();
        c.arc(x, TABLE + 190, 68 * Math.max(0, k) * (right ? 1.25 : 1), 0, TAU);
        c.fill();
        write(String(i + 1), x, TABLE + 194, 92 * k, INK);
        c.globalAlpha = 1;
      }
  }

  return function paint(t) {
    const last = Math.min(show.rounds.length - 1, show.rounds.filter((r) => r.end <= t).length);
    const round = show.rounds[last];
    dizzy(t, last, 1);
    if (t >= over) {
      const k = pop((t - over) / 0.4);
      for (let i = 0; i < 46; i++) {
        c.save();
        c.translate(
          hash(i) * 1080,
          ((hash(i * 7) * 2100 + (t - over) * (300 + hash(i * 3) * 700)) % 2100) - 90,
        );
        c.rotate(Math.sin(t * 4 + i) * 0.5);
        const coats = Object.values(COATS);
        face(0, 38 + hash(i * 5) * 46, 'win', t, coats[i % 4]);
        c.restore();
      }
      write('HOW MANY', 540, 700, 170 * k, '#fff', { width: 980, edge: INK });
      write('DID YOU GET?', 540, 880, 150 * k, '#FFE45C', { width: 980, edge: INK });
      write('0   1   2   3', 540, 1080, 150 * k, '#fff', { width: 900, edge: INK });
      return;
    }
    game(round, last, t);
    const since = t - round.start;
    if (t >= round.reveal) {
      write(`IT WAS ${round.cat + 1}!`, 540, 330, 170 * pop((t - round.reveal) / 0.3), '#2EDB6A', {
        edge: INK,
      });
    } else if (t >= round.ask) {
      const left = Math.ceil(3 - ((t - round.ask) / ASK) * 3);
      write('WHERE IS THE CAT?', 540, 250, 104, '#fff', { width: 980, edge: INK });
      const beat = ((t - round.ask) / (ASK / 3)) % 1;
      write(String(Math.max(1, left)), 540, 440, 220 * (1 + 0.3 * Math.exp(-beat * 8)), '#FFE45C', {
        edge: INK,
      });
    } else {
      write('FOLLOW THE CAT', 540, 250, 120, '#fff', { width: 980, edge: INK });
      write(
        `LEVEL ${last + 1}: ${LEVEL[last]}`,
        540,
        390,
        84 * (last ? pop(since / 0.3) : 1),
        '#FFE45C',
        {
          width: 900,
          edge: INK,
        },
      );
    }
  };
}
