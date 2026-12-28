// One cat, a box, and a rule: every bounce adds a cat.
import { crowd, GOAL, isDog, STEP, sizeFor } from './crowd.mjs';
import { COATS, facer, INK } from './faces.js';
import { ease, hash, pop, TAU, writer } from './kit.js';

const LOOKS = ['orange', 'grey', 'white', 'black', 'orange', 'grey'];
const BIG = 256;

export function cats(show, c) {
  const write = writer(c, '"Rubik", "Arial Black", Arial, sans-serif');
  const face = facer(c);
  const sprite = (coat, dog, size) => {
    const canvas = new OffscreenCanvas(size, size);
    const pen = canvas.getContext('2d');
    pen.translate(size / 2, size * 0.56);
    facer(pen)(dog, size * 0.36, 'win', 0, COATS[coat]);
    return canvas;
  };
  // Small copies of their own: a big picture made tiny flickers.
  const sizes = [BIG, 96, 48];
  const set = (coat, dog) => sizes.map((s) => sprite(coat, dog, s));
  const looks = LOOKS.map((coat) => set(coat, 0));
  const dog = set('dog', 1);
  const full = show.events.at(-1).t;
  let world = crowd(show.seedOfWorld);
  const at = (t) => {
    if (world.t > t + STEP / 2) world = crowd(show.seedOfWorld);
    while (world.t + STEP / 2 < Math.min(t, full + STEP)) world.step();
    return world;
  };
  const commas = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

  function room(t, heat, shake) {
    const hue = 262 + heat * 100 + t * 4;
    const g = c.createLinearGradient(0, 0, 1080, 1920);
    g.addColorStop(0, `hsl(${hue},72%,${34 + heat * 14}%)`);
    g.addColorStop(1, `hsl(${hue + 55},80%,${22 + heat * 16}%)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 1080, 1920);
    c.save();
    c.translate(540, 1035);
    c.rotate(t * (0.12 + heat * 0.5));
    for (let i = 0; i < 16; i++) {
      c.rotate(TAU / 16);
      c.fillStyle = `rgba(255,255,255,${i % 2 ? 0.07 : 0.02})`;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(1500, -150);
      c.lineTo(1500, 150);
      c.fill();
    }
    c.restore();
    if (t > full) return;
    c.save();
    c.translate(shake, -shake);
    c.beginPath();
    c.roundRect(22, 422, 1036, 1226, 46);
    c.fillStyle = 'rgba(12,6,40,.5)';
    c.fill();
    c.lineWidth = 12;
    c.strokeStyle = `hsl(${hue + 180},95%,70%)`;
    c.stroke();
    c.restore();
  }

  return function paint(t) {
    const w = at(t);
    const count = w.x.length;
    const heat = Math.log(count) / Math.log(GOAL);
    const shake = t < full ? Math.sin(t * 90) * heat ** 3 * 9 : 0;
    room(t, heat, shake);
    const r = sizeFor(count);
    const age = Math.max(0, t - full);
    const width = (r / 0.36) * 1;
    const pick = width > 120 ? 0 : width > 60 ? 1 : 2;
    const place = (i, image) => {
      let [x, y, k] = [w.x[i], w.y[i], pop((t - w.born[i]) / 0.22)];
      if (age) {
        // The box is gone: everybody flies outwards and falls.
        const push = (200 + hash(i) * 900) * age;
        const way = hash(i * 3) * TAU;
        x += Math.cos(way) * push;
        y += Math.sin(way) * push - 700 * age + 2300 * age * age;
        if (y > 2000) return;
        k = 1 + age;
      }
      const s = width * Math.max(0.2, k);
      const squash = 1 + Math.sin(t * 11 + i) * 0.07;
      c.drawImage(
        image[k > 1.5 ? Math.max(0, pick - 1) : pick],
        x - (s * squash) / 2 + shake,
        y - (s * 0.56) / squash,
        s * squash,
        s / squash,
      );
    };
    // The rule stands behind the cats, so nobody hides the first ones.
    if (t < 3.4) {
      const k = 1 - ease((t - 3) / 0.4);
      c.globalAlpha = k;
      write('EVERY BOUNCE', 540, 1240, 118, '#fff', { width: 960, edge: INK });
      write('= +1 CAT', 540, 1375, 150, '#FFE45C', { width: 900, edge: INK });
      write('How long until 10,000?', 540, 1500, 66, '#fff', { width: 900, edge: INK });
      c.globalAlpha = 1;
    }
    for (let i = 0; i < count; i++) if (!isDog(i)) place(i, looks[i % looks.length]);
    for (let i = 0; i < count; i++) if (isDog(i) && !age) place(i, dog);

    if (t < full) {
      const last = w.born.at(-1);
      const beat = 1 + (count < 200 ? 0.22 * Math.exp(-(t - last) * 9) : 0.05 * Math.sin(t * 40));
      write(commas(count), 540, 190, 210 * beat, '#fff', { width: 900, edge: INK });
      write(count === 1 ? 'CAT' : 'CATS', 540, 318, 66, '#FFE45C', { edge: INK });
      if (t >= 3.4) write(`${t.toFixed(1)} s`, 540, 1725, 76, '#fff', { edge: INK });
      return;
    }
    const flash = 1 - ease(age / 0.3);
    if (flash > 0) {
      c.fillStyle = `rgba(255,255,255,${flash})`;
      c.fillRect(0, 0, 1080, 1920);
    }
    write('10,000 CATS', 540, 250, 150 * pop(age / 0.4), '#fff', { width: 980, edge: INK });
    write(`in ${full.toFixed(1)} seconds`, 540, 390, 86, '#FFE45C', { edge: INK });
    if (age > 0.9) {
      const k = pop((age - 0.9) / 0.4);
      c.save();
      c.translate(540, 940);
      c.rotate(Math.sin(t * 8) * 0.08);
      face(1, 250 * k, 'win', t);
      c.restore();
      write('ONE WAS A DOG.', 540, 1330, 118 * k, '#fff', { width: 960, edge: INK });
      write('Did you see it?', 540, 1465, 92 * k, '#FFE45C', { edge: INK });
    }
  };
}
