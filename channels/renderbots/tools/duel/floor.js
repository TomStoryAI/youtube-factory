// 100 cats, a floor that breaks, and an abyss that has been waiting for them.
import { COATS, facer, INK } from './faces.js';
import { COLOURS, FLOOR, TILES } from './floor.mjs';
import { ease, FPS, hash, pop, TAU, writer } from './kit.js';

const TINT = ['#FF9A3D', '#A9B8D4', '#FFFFFF', '#8C7BFF'];
const DEEP = 34;

export function floor(show, c) {
  const write = writer(c, '"Rubik", "Arial Black", Arial, sans-serif');
  const face = facer(c);
  const sprites = COLOURS.map((coat) =>
    ['', 'win'].map((mood) => {
      const canvas = new OffscreenCanvas(220, 220);
      const pen = canvas.getContext('2d');
      pen.translate(110, 124);
      facer(pen)(0, 80, mood, 0, COATS[coat]);
      return canvas;
    }),
  );
  const over = show.events.find((e) => e.kind === 'win').t;
  const cracks = show.events.filter((e) => e.kind === 'crack');
  const hero = show.cats[show.winner];
  const half = FLOOR.tile / 2 - 3;

  function abyss(t) {
    c.fillStyle = '#12052E';
    c.fillRect(0, 0, 1080, 1920);
    c.save();
    c.translate(FLOOR.x, FLOOR.y);
    for (let i = 13; i > 0; i--) {
      const k = ((i - ((t * 1.1) % 1)) / 13) ** 1.7;
      c.save();
      c.rotate(t * 0.25 + i * 0.35);
      c.fillStyle = `hsl(${(285 + i * 17 + t * 25) % 360},85%,${10 + k * 36}%)`;
      c.beginPath();
      for (let p = 0; p < 16; p++) {
        const r = 1500 * k * (p % 2 ? 1 : 0.8);
        c.lineTo(Math.cos((p / 16) * TAU) * r, Math.sin((p / 16) * TAU) * r);
      }
      c.fill();
      c.restore();
    }
    c.restore();
  }

  function tile(x, y, i, warn, drop) {
    c.save();
    c.translate(x * FLOOR.tile, y * FLOOR.tile);
    if (drop) {
      c.scale(1 - drop * 0.75, 1 - drop * 0.75);
      c.rotate((hash(i) - 0.5) * 3 * drop);
      c.globalAlpha = 1 - drop;
    } else if (warn) c.translate(Math.sin(warn * 90 + i) * 5, Math.cos(warn * 77) * 4);
    const even = (x + y) % 2 === 0;
    c.fillStyle = warn ? '#8E1030' : even ? '#157A78' : '#A8791E';
    c.beginPath();
    c.roundRect(-half, -half + DEEP, half * 2, half * 2, 14);
    c.fill();
    const blink = warn && Math.sin(warn * 26) > 0;
    c.fillStyle = warn ? (blink ? '#FF2D55' : '#FF8FA3') : even ? '#3FE0D0' : '#FFD45C';
    c.beginPath();
    c.roundRect(-half, -half, half * 2, half * 2, 14);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)';
    c.beginPath();
    c.roundRect(-half + 8, -half + 7, half * 2 - 16, 13, 6);
    c.fill();
    if (warn) {
      c.strokeStyle = '#4A0418';
      c.lineWidth = 5;
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = hash(i + k) * TAU;
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * 22, Math.sin(a) * 18);
        c.lineTo(Math.cos(a + 0.4) * 42, Math.sin(a + 0.4) * 42);
      }
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
  }

  function cat(who, x, y, size, t, i, mood) {
    c.save();
    c.translate(x, y - Math.abs(Math.sin(t * 9 + i)) * 7);
    c.rotate(Math.sin(t * 9 + i * 1.7) * 0.13);
    c.drawImage(sprites[who][mood], -size / 2, -size * 0.6, size, size);
    c.restore();
  }

  return function paint(t) {
    abyss(t);
    const f = Math.min(show.frames.length - 1, Math.round(t * FPS));
    const now = show.frames[f];
    const big = 96;
    const crack = cracks.findLast((e) => e.t <= t);
    const shock = crack ? Math.exp(-(t - crack.t) * 12) * 7 : 0;
    c.save();
    c.translate(FLOOR.x + Math.sin(t * 91) * shock, FLOOR.y + Math.cos(t * 83) * shock);
    // Whoever has fallen is under the floor.
    show.cats.forEach(({ who, fell }, i) => {
      if (fell === null || t < fell) return;
      const age = (t - fell) / 1.1;
      if (age >= 1) return;
      const k = 1 - ease(age);
      c.save();
      c.translate(now[i * 2] * (1 - age * 0.35), now[i * 2 + 1] * (1 - age * 0.35) + age * 60);
      c.rotate(age * (hash(i) > 0.5 ? 7 : -7));
      c.globalAlpha = Math.min(1, k * 2);
      const s = big * (0.12 + 0.88 * k);
      c.drawImage(sprites[who][1], -s / 2, -s * 0.56, s, s);
      c.restore();
    });
    c.globalAlpha = 1;
    TILES.forEach(({ x, y, id }, i) => {
      const at = show.gone[id];
      if (at === undefined || t < at - FLOOR.warn) tile(x, y, i, 0, 0);
      else if (t < at) tile(x, y, i, t - at + FLOOR.warn + 0.01, 0);
      else if (t < at + 0.6) tile(x, y, i, 0, ease((t - at) / 0.6));
    });
    const alive = show.cats
      .map((o, i) => ({ who: o.who, i, y: now[i * 2 + 1], on: o.fell === null || t < o.fell }))
      .filter((o) => o.on)
      .sort((a, b) => a.y - b.y);
    for (const { who, i, y } of alive) {
      c.fillStyle = 'rgba(20,0,40,.28)';
      c.beginPath();
      c.ellipse(now[i * 2], y + 30, 32, 11, 0, 0, TAU);
      c.fill();
      cat(who, now[i * 2], y, big, t, i, 0);
    }
    c.restore();

    if (t > over + 0.3) {
      const k = pop((t - over - 0.3) / 0.45);
      c.fillStyle = `rgba(18,5,46,${0.72 * ease((t - over - 0.3) / 0.4)})`;
      c.fillRect(0, 0, 1080, 1920);
      c.save();
      c.translate(540, 1010);
      for (let i = 0; i < 18; i++) {
        c.rotate(TAU / 18);
        c.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.03)';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(1300, -120);
        c.lineTo(1300, 120);
        c.fill();
      }
      c.rotate(Math.sin(t * 7) * 0.09);
      face(0, 250 * k, 'win', t, COATS[COLOURS[hero.who]]);
      c.restore();
      write(`${COLOURS[hero.who].toUpperCase()} WINS`, 540, 270, 165 * k, TINT[hero.who], {
        width: 980,
        edge: INK,
      });
      write('99 fell. Did you pick right?', 540, 420, 72, '#fff', { width: 960, edge: INK });
      write('100 what next?', 540, 1500, 96 * k, '#FFE45C', { width: 900, edge: INK });
      return;
    }
    const falls = show.events.filter((e) => e.kind === 'fall' && e.t <= t);
    const lost = show.events.findLast((e) => e.kind === 'out' && e.t <= t);
    if (t < 2.4) {
      write('100 CATS', 540, 130, 160, '#fff', { width: 980, edge: INK });
      write('ONLY 1 STAYS. PICK A COLOR', 540, 262, 82, '#FFE45C', { width: 1000, edge: INK });
    } else if (lost && t - lost.t < 1.1) {
      write(
        `${COLOURS[lost.who].toUpperCase()} IS OUT`,
        540,
        185,
        140 * pop((t - lost.t) / 0.25),
        '#FF6A6A',
        {
          width: 980,
          edge: INK,
        },
      );
    } else {
      const last = falls.at(-1);
      const beat = last ? 1 + 0.18 * Math.exp(-(t - last.t) * 8) : 1;
      write(String(alive.length), 540, 150, 200 * beat, '#fff', { edge: INK });
      write('CATS LEFT', 540, 275, 62, '#FFE45C', { edge: INK });
    }
    COLOURS.forEach((name, who) => {
      const x = 145 + who * 263;
      const left = alive.filter((o) => o.who === who).length;
      c.globalAlpha = left ? 1 : 0.35;
      c.fillStyle = 'rgba(18,5,46,.82)';
      c.beginPath();
      c.roundRect(x - 122, 352, 244, 124, 26);
      c.fill();
      c.drawImage(sprites[who][0], x - 122, 348, 128, 128);
      write(name.toUpperCase(), x + 52, 386, 36, '#fff', { width: 130 });
      write(left ? String(left) : 'OUT', x + 52, 436, 62, TINT[who]);
      c.globalAlpha = 1;
    });
  };
}
