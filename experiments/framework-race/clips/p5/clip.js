import p5 from 'p5';
import { blurFrag, finishFrag, growFrag, growVert, screenVert, worldFrag } from './shaders.js';

const TOP = 7; // the drop hangs here at t = 0 and t = 10
const FALL = 2 * TOP; // so that it hits the water after one second
const NEST = 2.9; // where the world gathers into the drop
const smooth = (from, to, t) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Height and speed of the drop: free fall, then a rise that ends exactly like the fall begins. */
function flight(t) {
  if (t < 5) return [TOP - (FALL / 2) * t * t, -FALL * t];
  const from = 8.2, T = 10 - from, s = Math.max(0, (t - from) / T);
  const a = -FALL * T * T * 0.5;
  const y = NEST + (TOP - NEST) * (10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5) + a * (s ** 3 - 2 * s ** 4 + s ** 5);
  const v = ((TOP - NEST) * (30 * s ** 2 - 60 * s ** 3 + 30 * s ** 4) + a * (3 * s ** 2 - 8 * s ** 3 + 5 * s ** 4)) / T;
  return [y, v];
}

/** Grows the whole garden once with p5's noise, random and colour tools. */
function plant(p) {
  const garden = new p5.Geometry(1, 1);
  const splash = new p5.Geometry(1, 1);
  const TAU = p.TWO_PI, GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const table = (stops) => Array.from({ length: 256 }, (_, i) => {
    const c = p.paletteLerp(stops, i / 255);
    return [p.red(c), p.green(c), p.blue(c)].map((x) => (x / 255) ** 2.0);
  });
  const treeColors = table([['#0a5f86', 0], ['#14c9bd', 0.3], ['#4a6bff', 0.52], ['#b34dff', 0.68], ['#ff4f9a', 0.84], ['#ffc070', 1]]);
  const grassColors = table([['#04485a', 0], ['#0fb59a', 0.5], ['#a8ffb0', 1]]);
  const petalColors = table([['#1746c9', 0], ['#a53dff', 0.45], ['#ff5fae', 0.8], ['#ffd9a0', 1]]);
  const pick = (t, x) => t[Math.min(255, Math.max(0, Math.round(x * 255)))];

  const put = (g, pos, n, u, v, c, gain, info) => {
    g.vertices.push(new p5.Vector(pos[0], pos[1], pos[2]));
    g.vertexNormals.push(new p5.Vector(n[0], n[1], n[2]));
    g.uvs.push(u, v);
    g.vertexColors.push(c[0] * gain, c[1] * gain, c[2] * gain, 1);
    g.vertexProperty('aInfo', info);
    return g.vertices.length - 1;
  };
  const strand = (path, color, shine, delay, width, seed, glow = () => 1) => {
    const N = path.length - 1;
    path.forEach((at, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(N, i + 1)];
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
      const u = i / N, info = [0, delay, width * (1 - 0.72 * u), seed];
      const n = d.map((x) => x / l), c = color(u), gain = shine * glow(u);
      const k = put(garden, at, n, u, -1, c, gain, info);
      put(garden, at, n, u, 1, c, gain, info);
      if (i < N) garden.faces.push([k, k + 1, k + 2], [k + 1, k + 3, k + 2]);
    });
  };
  const quad = (at, n, c, gain, info) => {
    const k = put(garden, at, n, -1, -1, c, gain, info);
    put(garden, at, n, 1, -1, c, gain, info);
    put(garden, at, n, -1, 1, c, gain, info);
    put(garden, at, n, 1, 1, c, gain, info);
    garden.faces.push([k, k + 1, k + 2], [k + 1, k + 3, k + 2]);
  };
  const swirl = (x, y, z, o) => p.noise(x * 0.75 + o, y * 0.75 + 20, z * 0.75 + 40) - 0.5;

  // The tree: 1500 threads run up one trunk and part into boughs, branches and twigs.
  const BOUGHS = 15, STEPS = 46;
  const boughs = Array.from({ length: BOUGHS }, (_, i) => {
    const lift = 0.22 + 1.05 * ((i + 0.5) / BOUGHS);
    return { a: i * GOLDEN, lift, part: 0.24 + 0.17 * ((i * 7) % BOUGHS) / BOUGHS, tint: p.random(-0.13, 0.13),
      twigs: Array.from({ length: 6 }, () => [p.random(-0.75, 0.75), p.random(-0.55, 0.6)]) };
  });
  for (let i = 0; i < 1500; i++) {
    const bough = boughs[i % BOUGHS], twig = bough.twigs[Math.floor(p.random(6))];
    const a0 = bough.a + p.randomGaussian(0, 0.5), r0 = 0.16 * Math.sqrt(p.random()) + 0.05;
    const fine = [p.randomGaussian(0, 0.15), p.randomGaussian(0, 0.13)];
    const length = 6.9 * p.random(0.84, 1.03) * (0.86 + 0.12 * bough.lift), ds = length / STEPS;
    const root = 0.75 * p.random(0.3, 1) ** 2;
    let y = 0.0, turn = a0, dir = null, at = null;
    const path = [];
    for (let s = 0; s <= STEPS; s++) {
      const u = s / STEPS;
      if (u < bough.part) {
        const r = r0 * (1 + 0.5 * u) + root * Math.exp(-y * 3.4);
        const next = [Math.cos(turn) * r, y, Math.sin(turn) * r];
        if (at) dir = next.map((x, j) => (x - at[j]) / ds);
        at = next;
        y += ds * 0.95; turn += 0.075;
      } else {
        const w2 = smooth(bough.part + 0.1, bough.part + 0.32, u), w3 = smooth(0.62, 0.95, u);
        const az = bough.a + 0.075 * bough.part * STEPS + twig[0] * w2 + fine[0] * (0.3 + w3 * 2.2);
        const el = bough.lift + twig[1] * w2 + fine[1] * (0.3 + w3 * 1.6) - 1.05 * w3 * (1.25 - bough.lift);
        const goal = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
        const push = 1.7 * (0.3 + u);
        goal[0] += push * swirl(...at, 0); goal[1] += push * 0.7 * swirl(...at, 60); goal[2] += push * swirl(...at, 120);
        dir = dir.map((x, j) => x + (goal[j] - x) * 0.17);
        const l = Math.hypot(...dir) || 1;
        dir = dir.map((x) => x / l);
        at = at.map((x, j) => x + dir[j] * ds);
      }
      path.push(at);
    }
    const seed = p.random(), delay = 1.32 + 0.5 * seed + 0.35 * p.random(), tint = bough.tint;
    strand(path, (u) => pick(treeColors, u * 0.93 + tint * u + 0.05 * seed), p.random(0.10, 0.30), delay, p.random(0.007, 0.018), seed, (u) => (0.045 + 0.10 * p.noise(seed * 90)) + 0.9 * smooth(0.16, 0.66, u) - 0.35 * smooth(0.75, 1, u));
    for (let n = 0; n < 4; n++) {
      const j = Math.round(STEPS * (1 - 0.34 * p.random() ** 1.6)), spot = path[j].map((x) => x + p.randomGaussian(0, 0.05));
      const big = p.random() < 0.1;
      quad(spot, [1 - j / STEPS, 0, 0], pick(treeColors, 0.62 + 0.4 * p.random() + tint), big ? 0.6 : p.random(0.2, 0.75),
        [1, 3.75 + 1.5 * p.random() + 0.4 * (j / STEPS - 0.7), big ? p.random(0.07, 0.115) : p.random(0.018, 0.055), p.random()]);
    }
  }

  // Grass stands on the rings of the splash, denser where the noise is high.
  [1.35, 1.95, 2.65, 3.35, 4.1].forEach((ring, k) => {
    for (let i = 0; i < 300 + 60 * k; i++) {
      const a = p.random(TAU), r = ring + p.randomGaussian(0, 0.07);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const lush = p.noise(x * 0.9 + 9, z * 0.9 + 9);
      if (lush < 0.42) continue;
      const tall = (0.25 + 2.3 * (lush - 0.4)) * p.random(0.5, 1.15), lean = p.random(0.1, 0.5) * tall, side = a + p.randomGaussian(0, 0.9);
      const path = Array.from({ length: 19 }, (_, s) => {
        const u = s / 18;
        return [x + Math.cos(side) * lean * u * u, tall * (u - 0.18 * u * u * u), z + Math.sin(side) * lean * u * u];
      });
      const seed = p.random(), delay = 1.6 + ring * 0.34 + 0.5 * seed;
      strand(path, (u) => pick(grassColors, u), p.random(0.16, 0.42), delay, p.random(0.012, 0.022), seed);
      if (p.random() < 0.35) quad(path[18], [0.5, 0, 0], pick(grassColors, 1), 0.8, [1, delay + 1.5, p.random(0.02, 0.045), seed]);
    }
  });

  // Water lilies by the golden angle; the biggest one holds the tree.
  const lily = (cx, cz, size, petals, delay) => {
    for (let i = 0; i < petals; i++) {
      const f = (i + 0.5) / petals, a = i * GOLDEN, long = size * (0.55 + 0.45 * Math.sqrt(f)), up = 1.25 * (1 - f) + 0.12;
      const wide = long * 0.30, seed = p.random();
      const U = 10, V = 4, first = garden.vertices.length;
      for (let m = 0; m <= U; m++) for (let n = 0; n <= V; n++) {
        const u = m / U, v = (n / V) * 2 - 1;
        const w = wide * Math.sin(Math.PI * u ** 0.75) ** 0.75 * v, bend = up * (0.55 + 0.75 * u);
        const out = 0.06 * size + long * u * Math.cos(bend * 0.8), high = 0.03 + long * u * Math.sin(bend * 0.8) + 0.5 * wide * v * v * Math.sin(Math.PI * u);
        const c = pick(petalColors, 0.15 + 0.7 * u + 0.15 * seed);
        put(garden, [cx + Math.cos(a) * out - Math.sin(a) * w, high, cz + Math.sin(a) * out + Math.cos(a) * w], [cx, 0, cz], u, v, c, 0.42,
          [2, delay + 0.75 * (1 - f) + 0.1 * seed, 0, 1 - f]);
        if (m < U && n < V) {
          const k = first + m * (V + 1) + n;
          garden.faces.push([k, k + 1, k + V + 1], [k + 1, k + V + 2, k + V + 1]);
        }
      }
    }
  };
  lily(0, 0, 1.5, 34, 1.75);
  for (let i = 0; i < 15; i++) {
    const a = i * GOLDEN + 0.6, r = 1.75 + 0.62 * Math.sqrt(i) * 1.05;
    lily(Math.cos(a) * r, Math.sin(a) * r, p.random(0.30, 0.52), 17, 2.3 + 0.32 * r + p.random(0.4));
  }

  // Fireflies
  for (let i = 0; i < 420; i++) {
    const a = p.random(TAU), r = 0.6 + 3.2 * Math.sqrt(p.random());
    quad([Math.cos(a) * r, p.random(0.2, 6.4), Math.sin(a) * r], [0, 0, 0], p.random() < 0.6 ? [1, 0.62, 0.22] : [0.35, 1, 0.8], 1.1,
      [4, 3 + 2.2 * p.random(), p.random(0.025, 0.07), p.random()]);
  }

  // Splash: threads of water on ballistic paths, a crown with 16 spikes and a column in the middle.
  for (let i = 0; i < 1500; i++) {
    const a = p.random(TAU), spike = 0.5 + 0.5 * Math.cos(a * 16 + 5 * p.noise(Math.cos(a) + 3, Math.sin(a) + 3));
    const kind = p.random(), trail = kind < 0.72 ? 0.34 : 0.075;
    let out, up, r = 0.42, delay = 0.09 * p.random();
    if (kind < 0.72) { out = p.random(0.9, 2.0) + 1.1 * spike; up = (2.4 + 5.4 * spike ** 2) * p.random(0.55, 1.04); }
    else if (kind < 0.88) { out = p.random(1.6, 3.4); up = p.random(1.2, 5.6); }
    else { out = p.random(0, 0.22); up = p.random(3, 10); r = 0.1 * p.random(); delay = 0.2 + 0.25 * p.random(); }
    const at = [Math.cos(a) * r, 0, Math.sin(a) * r], v = [Math.cos(a) * out, up, Math.sin(a) * out];
    const info = [3, delay, p.random(0.010, 0.042) * (kind < 0.72 ? 0.7 : 1), trail], c = p.random() < 0.8 ? [0.22, 0.72, 0.9] : [0.55, 0.45, 1];
    if (p.random() < 0.55) {
      const size = 0.014 + 0.06 * p.random() ** 3, bead = [5, delay, size, trail], n = splash.vertices.length;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => put(splash, at, v, x, y, c, 0.9, bead));
      splash.faces.push([n, n + 1, n + 2], [n + 1, n + 3, n + 2]);
    }
    for (let s = 0; s <= 14; s++) {
      const k = put(splash, at, v, s / 14, -1, c, 0.2, info);
      put(splash, at, v, s / 14, 1, c, 0.2, info);
      if (s < 14) splash.faces.push([k, k + 1, k + 2], [k + 1, k + 3, k + 2]);
    }
  }
  const screen = new p5.Geometry(1, 1);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => {
    screen.vertices.push(new p5.Vector(x, y, 0));
    screen.vertexNormals.push(new p5.Vector(0, 0, 1));
    screen.uvs.push(x / 2 + 0.5, y / 2 + 0.5);
  });
  screen.faces.push([0, 1, 2], [1, 3, 2]);
  return { garden, splash, screen };
}

export async function setup({ width, height }) {
  p5.disableFriendlyErrors = true;
  const p = await new Promise((ready) => {
    new p5((sketch) => {
      sketch.setup = () => {
        sketch.pixelDensity(1);
        sketch.createCanvas(width, height, sketch.WEBGL); // keeps its drawing buffer by default
        sketch.noLoop();
        ready(sketch);
      };
    });
  });
  p.randomSeed(11);
  p.noiseSeed(5);
  p.noiseDetail(3, 0.5);
  p.noStroke();
  p.fill(255);
  const { garden, splash, screen } = plant(p);

  const grow = p.createShader(growVert, growFrag);
  const world = p.createShader(screenVert, worldFrag);
  const blur = p.createShader(screenVert, blurFrag);
  const finish = p.createShader(screenVert, finishFrag);
  const buffer = (w, h) => p.createFramebuffer({ width: w, height: h, density: 1, format: p.HALF_FLOAT, depth: false, antialias: false, textureFiltering: p.LINEAR });
  const mirror = buffer(540, 960), scene = buffer(1080, 1920);
  const near = [buffer(270, 480), buffer(270, 480)], wide = [buffer(136, 240), buffer(136, 240)];
  p.drawingContext.disable(p.drawingContext.DEPTH_TEST);

  const pass = (shader, uniforms, geometry = screen) => {
    p.shader(shader);
    for (const [name, value] of Object.entries(uniforms)) shader.setUniform(name, value);
    p.model(geometry);
  };
  const into = (target, paint) => {
    target.begin();
    p.drawingContext.disable(p.drawingContext.DEPTH_TEST);
    p.clear();
    p.noStroke();
    paint();
    target.end();
  };
  const soften = (from, [a, b], w, h, reach) => {
    into(a, () => pass(blur, { uImage: from, uSize: [w, h], uStep: [reach / w, 0] }));
    into(b, () => pass(blur, { uImage: a, uSize: [w, h], uStep: [0, reach / h] }));
  };

  function draw(time) {
    const t = ((time % 10) + 10) % 10;
    const alive = smooth(2, 5, t) * (1 - smooth(7.1, 8.6, t));
    const distance = 8.6 - 0.75 * smooth(1.6, 5.4, t) * (1 - smooth(6.6, 9.4, t));
    const cam = [1200, distance, 2.27, 1040];
    const [y, v] = flight(t);
    const drop = t < 5 ? 1 - smooth(1.0, 1.09, t) : smooth(7.25, 8.3, t);
    const radius = 0.72 * (t < 5 ? 1 : smooth(7.2, 8.8, t));
    const at = (h) => [540, cam[3] - (cam[0] * (h - cam[2])) / distance];
    const close = Math.exp(-Math.max(0, y) * 0.55) * drop;
    const flash = t > 0.94 && t < 3 ? smooth(0.94, 1.03, t) * Math.exp(-(t - 0.94) * 3.2) * (1 - smooth(2, 3, t)) : 0;
    const hit = t < 5 ? smooth(0.9, 1.1, t) * (1 - smooth(1.4, 4.5, t)) : 0;
    const pool = 0.55 * close + 0.95 * hit + 0.55 * alive;
    const shared = { uT: t, uCam: cam };

    const things = (sign, water) => {
      p.blendMode(p.ADD);
      const look = { ...shared, uMirror: sign, uOrb: t < 5 ? NEST : y, uGain: 1 };
      if (t > 1.2 && t < 9.3) pass(grow, look, garden);
      if (t > 0.94 && t < 2.8) pass(grow, { ...look, uGain: water }, splash);
      p.blendMode(p.BLEND);
    };
    into(mirror, () => things(-1, 0.45));
    into(scene, () => {
      pass(world, { ...shared, uDropR: radius, uDropV: v, uDrop: drop, uPool: pool, uWorld: alive, uFlash: flash,
        uDropAt: at(y), uDropMirror: at(-y), uReflection: mirror });
      things(1, 1);
    });
    soften(scene, near, 270, 480, 1);
    soften(near[1], wide, 136, 240, 1.6);
    p.drawingContext.disable(p.drawingContext.DEPTH_TEST);
    pass(finish, { uImage: scene, uNear: near[1], uWide: wide[1] });
  }
  draw(4);
  return { canvas: p.canvas ?? p.drawingContext.canvas, draw };
}
