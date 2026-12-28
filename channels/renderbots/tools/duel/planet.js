// A planet that four elements fight over. The land is a grid; every element fills its cells with its own moving picture.
import { ease, hash, pop, TAU, writer } from './kit.js';
import {
  DEADLINES,
  DISC,
  ELEMENTS,
  FPS,
  firstOwner,
  GRID,
  LAND,
  SURGE,
  SURGES,
} from './planet.mjs';

const COLOR = ['#FF5A1F', '#1E9BFF', '#35C94A', '#D9F4FF'];
const EDGE = [
  [255, 226, 90],
  [170, 240, 255],
  [205, 255, 120],
  [255, 255, 255],
];
const INK = '#0A0620';
const HALF = 480;

/** Noise that repeats at the edges of a 256 tile. */
function noise(x, y, cells, salt) {
  const [gx, gy] = [(x / 256) * cells, (y / 256) * cells];
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
  const at = (a, b) => hash(((a + cells) % cells) + ((b + cells) % cells) * 57 + salt * 997);
  const [fx, fy] = [ease(gx - ix), ease(gy - iy)];
  const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx;
  const low = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx;
  return top * (1 - fy) + low * fy;
}
const mix = (stops, v) => {
  const k = Math.max(0, Math.min(0.999, v)) * (stops.length - 1);
  const [a, b] = [stops[Math.floor(k)], stops[Math.floor(k) + 1]];
  return a.map((x, i) => x + (b[i] - x) * (k % 1));
};
function tile(paint) {
  const canvas = new OffscreenCanvas(256, 256);
  const pen = canvas.getContext('2d');
  const image = pen.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) image.data.set([...paint(x, y), 255], (y * 256 + x) * 4);
  pen.putImageData(image, 0, 0);
  return canvas;
}
const cloud = (x, y, salt) =>
  noise(x, y, 6, salt) * 0.55 + noise(x, y, 14, salt + 1) * 0.3 + noise(x, y, 32, salt + 2) * 0.15;
const TILES = [
  tile((x, y) =>
    mix(
      [
        [70, 0, 10],
        [190, 20, 5],
        [255, 105, 10],
        [255, 200, 50],
        [255, 250, 190],
      ],
      cloud(x, y, 1) * 1.5 - 0.28,
    ),
  ),
  tile((x, y) => {
    const v = 1 - Math.abs(cloud(x, y, 5) - 0.5) * 7;
    return mix(
      [
        [4, 40, 130],
        [10, 95, 215],
        [40, 160, 250],
        [215, 250, 255],
      ],
      v * 0.75 + 0.12,
    );
  }),
  tile((x, y) => {
    const v = noise(x, y, 24, 9) * 0.65 + noise(x, y, 7, 10) * 0.5;
    return mix(
      [
        [5, 45, 25],
        [15, 95, 40],
        [50, 160, 50],
        [165, 225, 70],
      ],
      Math.round((v * 1.2 - 0.12) * 7) / 7,
    );
  }),
  tile((x, y) => {
    const v = Math.abs(noise(x, y, 9, 14) - noise(x, y, 11, 15)) * 3;
    return mix(
      [
        [255, 255, 255],
        [205, 238, 255],
        [140, 205, 245],
        [95, 160, 225],
      ],
      v * 0.7,
    );
  }),
];
/** How each picture drifts: two layers with their own speed. */
const DRIFT = [
  [
    [10, -150],
    [-26, -90],
  ],
  [
    [46, 14],
    [-34, 22],
  ],
  [
    [5, 2],
    [-4, 5],
  ],
  [
    [14, 9],
    [-9, -6],
  ],
];

export function planet(show, c) {
  const write = writer(c, '"Rubik", "Arial Black", Arial, sans-serif');
  const land = new Int8Array(GRID * GRID).fill(-1);
  let done = 0;
  const reset = () => {
    for (const n of LAND) land[n] = firstOwner(n);
    done = 0;
  };
  reset();
  const forward = (f) => {
    if (done > 0 && show.flips[done - 3] > f) reset();
    while (done < show.flips.length && show.flips[done] <= f) {
      land[show.flips[done + 1]] = show.flips[done + 2];
      done += 3;
    }
  };
  const sheet = (size) => {
    const canvas = new OffscreenCanvas(size, size);
    return [canvas, canvas.getContext('2d')];
  };
  const masks = COLOR.map(() => sheet(GRID));
  const [layer, pen] = sheet(HALF);
  const [borders, border] = sheet(GRID);
  const surges = show.events.filter((e) => e.kind === 'surge');
  const outs = show.events.filter((e) => e.kind === 'out');
  const over = show.events.find((e) => e.kind === 'win').t;

  function icon(kind, r) {
    c.save();
    c.scale(r / 50, r / 50);
    c.lineJoin = 'round';
    c.lineWidth = 9;
    c.strokeStyle = INK;
    c.fillStyle = COLOR[kind];
    c.beginPath();
    if (kind === 0) {
      c.moveTo(0, -56);
      c.bezierCurveTo(12, -22, 46, -14, 38, 22);
      c.bezierCurveTo(30, 58, -32, 58, -38, 20);
      c.bezierCurveTo(-42, -4, -22, -10, -18, -30);
      c.bezierCurveTo(-6, -22, -4, -36, 0, -56);
    } else if (kind === 1) {
      c.moveTo(0, -56);
      c.bezierCurveTo(16, -22, 40, 0, 38, 20);
      c.arc(0, 18, 38, 0, Math.PI);
      c.bezierCurveTo(-40, 0, -16, -22, 0, -56);
    } else if (kind === 2) {
      c.moveTo(-40, 44);
      c.bezierCurveTo(-52, -30, 0, -54, 48, -46);
      c.bezierCurveTo(54, 8, 20, 48, -26, 32);
      c.closePath();
    } else
      for (let i = 0; i < 12; i++) {
        const [a, d] = [(i / 12) * TAU, i % 2 ? 22 : 54];
        c[i ? 'lineTo' : 'moveTo'](Math.sin(a) * d, -Math.cos(a) * d);
      }
    c.closePath();
    c.stroke();
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath();
    c.ellipse(kind === 3 ? 0 : -8, 16, 11, 15, 0.3, 0, TAU);
    c.fill();
    c.restore();
  }

  function globe(t) {
    for (const [, m] of masks) m.clearRect(0, 0, GRID, GRID);
    const images = masks.map(([, m]) => m.createImageData(GRID, GRID));
    const edges = border.createImageData(GRID, GRID);
    for (const n of LAND) {
      const who = land[n];
      images[who].data[n * 4 + 3] = 255;
      const foreign = [1, -1, GRID, -GRID].some((s) => land[n + s] >= 0 && land[n + s] !== who);
      if (foreign) edges.data.set([...EDGE[who], 235], n * 4);
    }
    masks.forEach(([, m], i) => {
      m.putImageData(images[i], 0, 0);
    });
    border.putImageData(edges, 0, 0);
    TILES.forEach((picture, who) => {
      if (!images[who].data.some((v) => v)) return;
      pen.globalCompositeOperation = 'source-over';
      pen.globalAlpha = 1;
      pen.clearRect(0, 0, HALF, HALF);
      DRIFT[who].forEach(([vx, vy], k) => {
        pen.globalAlpha = k ? 0.5 : 1;
        const [ox, oy] = [(((vx * t) % 256) + 256) % 256, (((vy * t) % 256) + 256) % 256];
        for (let x = ox - 256; x < HALF; x += 256)
          for (let y = oy - 256; y < HALF; y += 256) pen.drawImage(picture, x, y);
      });
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = 'destination-in';
      pen.imageSmoothingEnabled = true;
      pen.drawImage(masks[who][0], 0, 0, HALF, HALF);
      c.drawImage(layer, -DISC.r, -DISC.r, DISC.r * 2, DISC.r * 2);
    });
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.75;
    c.drawImage(borders, -DISC.r, -DISC.r, DISC.r * 2, DISC.r * 2);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  function space(t, leader) {
    c.fillStyle = '#070416';
    c.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 190; i++) {
      c.fillStyle = `rgba(255,255,255,${0.2 + 0.6 * Math.abs(Math.sin(t * (0.5 + hash(i)) + i))})`;
      const s = 2 + hash(i * 3) * 4;
      c.fillRect((hash(i * 7) * 1080 + t * 9 * (1 + hash(i))) % 1080, hash(i * 13) * 1920, s, s);
    }
    const g = c.createRadialGradient(DISC.x, DISC.y, 420, DISC.x, DISC.y, 760);
    g.addColorStop(0, `${COLOR[leader]}CC`);
    g.addColorStop(0.25, `${COLOR[leader]}55`);
    g.addColorStop(1, `${COLOR[leader]}00`);
    c.fillStyle = g;
    c.fillRect(0, 0, 1080, 1920);
  }

  return function paint(t) {
    const f = Math.min(show.frames.length - 1, Math.round(t * FPS));
    forward(f);
    const share = show.shares[Math.min(show.shares.length - 1, Math.floor(f / 6))];
    const leader = share.indexOf(Math.max(...share));
    space(t, leader);
    const surge = surges.findLast((e) => e.t <= t);
    const since = surge ? t - surge.t : 9;
    const fallen = outs.findLast((e) => e.t <= t);
    const lost = fallen ? t - fallen.t : 9;
    const shock = Math.exp(-since * 5) * 16 + Math.exp(-lost * 5) * 26;
    const won = ease((t - over - 0.3) / 0.6);
    c.save();
    c.translate(DISC.x + Math.sin(t * 83) * shock, DISC.y + Math.cos(t * 71) * shock);
    c.scale(1 + Math.sin(t * 2) * 0.006, 1 + Math.sin(t * 2) * 0.006);
    c.save();
    c.beginPath();
    c.arc(0, 0, DISC.r - 5, 0, TAU);
    c.clip();
    globe(t);
    if (surge && since < SURGE.seconds + 0.5) {
      const r = surge.r * ease(since / SURGE.seconds);
      const [cr, cg, cb] = EDGE[surge.who];
      c.strokeStyle = `rgba(${cr},${cg},${cb},${1 - ease(since / (SURGE.seconds + 0.5))})`;
      for (const [k, w] of [
        [1, 26],
        [1.25, 12],
        [1.5, 6],
      ]) {
        c.lineWidth = w;
        c.beginPath();
        c.arc(surge.x, surge.y, r * k, 0, TAU);
        c.stroke();
      }
    }
    // The sparks with a short tail.
    if (!won) {
      const now = show.frames[f];
      for (let i = 0; i < now.length; i += 3) {
        const [who, x, y] = [now[i], now[i + 1], now[i + 2]];
        c.fillStyle = 'rgba(255,255,255,.25)';
        c.beginPath();
        c.arc(x, y, 27, 0, TAU);
        c.fill();
        c.save();
        c.translate(x, y);
        icon(who, 21);
        c.restore();
      }
    }
    // Light from the upper left makes a ball of the disc.
    const light = c.createRadialGradient(-190, -210, 60, -60, -70, 590);
    light.addColorStop(0, 'rgba(255,255,255,.30)');
    light.addColorStop(0.35, 'rgba(255,255,255,0)');
    light.addColorStop(0.72, 'rgba(5,0,30,.22)');
    light.addColorStop(1, 'rgba(5,0,30,.86)');
    c.fillStyle = light;
    c.fillRect(-500, -500, 1000, 1000);
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, DISC.r - 4, 0, TAU);
    c.stroke();
    c.restore();

    if (won > 0) {
      const k = pop((t - over - 0.3) / 0.5);
      c.save();
      c.translate(540, 1010);
      icon(show.winner, 230 * k);
      c.restore();
      write(`${ELEMENTS[show.winner]} WINS`, 540, 245, 170 * k, COLOR[show.winner], {
        width: 980,
        edge: INK,
      });
      write('Did you pick right?', 540, 390, 82, '#fff', { edge: INK });
      write('Who should fight next?', 540, 1640, 76, '#fff', { width: 900, edge: INK });
      return;
    }
    const next = DEADLINES[outs.filter((e) => e.t <= t).length];
    const left = next === undefined ? 9 : next - t;
    if (t < 2.6) {
      write('WHO TAKES', 540, 120, 128, '#fff', { width: 980, edge: INK });
      write('THE PLANET?', 540, 250, 128, '#FFE45C', { width: 980, edge: INK });
    } else if (lost < 1.5) {
      write(`${ELEMENTS[fallen.who]} IS GONE`, 540, 185, 124 * pop(lost / 0.25), '#FF6A6A', {
        width: 980,
        edge: INK,
      });
    } else if (left < 3) {
      const beat = 1 + 0.3 * Math.exp(-(1 - (left % 1)) * 7);
      write('SMALLEST IS OUT IN', 540, 110, 80, '#FF8A7A', { width: 960, edge: INK });
      write(String(Math.ceil(left)), 540, 245, 170 * beat, '#fff', { edge: INK });
    } else if (since < 1.6) {
      write(SURGES[surge.who], 540, 185, 140 * pop(since / 0.25), COLOR[surge.who], {
        width: 980,
        edge: INK,
      });
    } else write('PICK YOUR ELEMENT', 540, 185, 90, '#fff', { width: 960, edge: INK });

    ELEMENTS.forEach((name, i) => {
      const x = 145 + i * 263;
      const dead = outs.some((e) => e.who === i && e.t <= t);
      const danger = !dead && left < 3 && share[i] === Math.min(...share.filter((s) => s > 0));
      c.globalAlpha = dead ? 0.35 : 1;
      c.fillStyle = danger ? `rgba(200,20,40,${0.6 + 0.3 * Math.sin(t * 20)})` : 'rgba(10,6,32,.8)';
      c.beginPath();
      c.roundRect(x - 122, 358, 244, 132, 26);
      c.fill();
      if (i === leader && !dead) {
        c.lineWidth = 6;
        c.strokeStyle = '#FFE45C';
        c.stroke();
      }
      c.save();
      c.translate(x - 74, 424);
      icon(i, 36);
      c.restore();
      write(name, x + 34, 396, 38, '#fff', { width: 150 });
      write(dead ? 'OUT' : `${Math.round(share[i] * 100)}%`, x + 34, 446, 56, COLOR[i]);
      c.globalAlpha = 1;
    });
  };
}
