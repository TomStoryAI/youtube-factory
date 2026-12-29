// Plain Canvas 2D: paths, gradients, compositing, clip, filter blur and drawImage. Nothing else.
const TAU = Math.PI * 2;
const CX = 540, WATER = 1330, HORIZON = 1130, TILT = 0.24;
const DROP_Y = 600, DROP_R = 118, HOVER_Y = 1212;
const { sin, cos, min, max, abs, exp, hypot, floor } = Math;

const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * k * (k * (6 * k - 15) + 10); };
const bump = (a, b, c, d, v) => smooth(a, b, v) * (1 - smooth(c, d, v));
const backOut = (k) => { const q = k - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; };
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
const surface = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
};
const glowSprite = (rgb, size = 256) => {
  const [c, g] = surface(size, size);
  const f = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (let i = 0; i <= 12; i++) f.addColorStop(i / 12, `rgba(${rgb},${((1 - i / 12) ** 2.6).toFixed(4)})`);
  g.fillStyle = f; g.fillRect(0, 0, size, size);
  return c;
};

export async function setup({ width: W, height: H }) {
  const [canvas, ctx] = surface(W, H);
  const [lit, A] = surface(W, H);          // everything that shines and stands on the water
  const [mirror, R] = surface(W, H);       // the calm mirror picture, bent into waves later
  const [small, S1] = surface(W / 4, H / 4);
  const [tiny, S2] = surface(W / 8, H / 8);
  const [haze, Z] = surface(W / 4, H / 4);   // soft sky light needs few pixels
  const rnd = random(77);

  const gold = glowSprite('255,190,95'), rose = glowSprite('255,95,150'), teal = glowSprite('70,215,225');
  const white = glowSprite('255,246,220', 64), violet = glowSprite('140,90,255');
  const glow = (g, sprite, x, y, rx, a, ry = rx) => {
    if (a <= 0.002) return;
    g.globalAlpha = min(1, a);
    g.drawImage(sprite, x - rx, y - ry, rx * 2, ry * 2);
    g.globalAlpha = 1;
  };

  // ---------------------------------------------------------------- night: sky, stars, hills
  const [sky, K] = surface(W + 120, HORIZON + 40);
  {
    const f = K.createLinearGradient(0, 0, 0, HORIZON);
    [[0, '#040617'], [0.35, '#081333'], [0.65, '#0f2c52'], [0.88, '#1f5c76'], [1, '#3a8a92']].forEach((s) => f.addColorStop(...s));
    K.fillStyle = f; K.fillRect(0, 0, W + 120, HORIZON + 40);
    for (let i = 0; i < 520; i++) {
      const y = rnd() ** 1.5 * 900, r = 0.5 + rnd() ** 6 * 2;
      K.globalAlpha = (0.2 + rnd() * 0.7) * (1 - y / 950);
      K.fillStyle = rnd() < 0.2 ? '#ffd9b0' : '#cfe6ff';
      K.beginPath(); K.arc(rnd() * (W + 120), y, r, 0, TAU); K.fill();
    }
    K.globalAlpha = 1;
    const hills = [[905, 85, '#2b6a80', '#3d8d95'], [975, 62, '#1b4a63', '#327c88'], [1048, 42, '#0e2d45', '#245f70']];
    hills.forEach(([y0, amp, top, foot], n) => {
      const p = [rnd() * 9, rnd() * 9, rnd() * 9, rnd() * 9];
      const g = K.createLinearGradient(0, y0 - amp, 0, HORIZON);
      g.addColorStop(0, top); g.addColorStop(1, foot);
      K.fillStyle = g; K.beginPath(); K.moveTo(0, HORIZON + 40);
      for (let x = 0; x <= W + 120; x += 3) {
        const valley = 1 - 0.75 * exp(-(((x - 600) / 300) ** 2));
        const v = sin(x * 0.006 * (n + 1) + p[0]) * 0.5 + sin(x * 0.015 + p[1]) * 0.3 + sin(x * 0.041 + p[2]) * 0.12;
        const trees = n === 2 ? abs(sin(x * 0.16 + p[3]) * sin(x * 0.093)) * 13 : 0;
        K.lineTo(x, y0 + 40 - (v + 0.8) * amp * valley - trees);
      }
      K.lineTo(W + 120, HORIZON + 40); K.fill();
    });
    const mist = K.createLinearGradient(0, 1000, 0, HORIZON + 5);
    mist.addColorStop(0, 'rgba(120,205,205,0)'); mist.addColorStop(1, 'rgba(120,205,205,0.4)');
    K.fillStyle = mist; K.fillRect(0, 1000, W + 120, 170);
  }
  const twinkles = Array.from({ length: 60 }, () => ({ x: rnd() * W, y: rnd() ** 1.4 * 780, n: 2 + floor(rnd() * 5), p: rnd() * TAU, r: 5 + rnd() * 9 }));
  const [veil, V] = surface(48, 256);
  {
    const f = V.createLinearGradient(0, 0, 0, 256);
    [[0, 'rgba(90,110,255,0)'], [0.45, 'rgba(80,150,240,.35)'], [0.85, 'rgba(90,255,205,1)'], [1, 'rgba(90,255,205,0)']].forEach((s) => f.addColorStop(...s));
    V.fillStyle = f; V.fillRect(0, 0, 48, 256);
    V.globalCompositeOperation = 'destination-in';
    const s = V.createLinearGradient(0, 0, 48, 0);
    for (let i = 0; i <= 8; i++) s.addColorStop(i / 8, `rgba(0,0,0,${(0.5 - 0.5 * cos((i / 8) * TAU)).toFixed(3)})`);
    V.fillStyle = s; V.fillRect(0, 0, 48, 256);
  }
  // Fine grain against colour steps in the dark gradients.
  const [grain, G] = surface(256, 256);
  {
    const d = G.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd() < 0.5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = rnd() * 9; }
    G.putImageData(d, 0, 0);
  }
  const [shade, Q] = surface(W, H);
  const vignette = Q.createRadialGradient(CX, 900, 560, CX, 960, 1250);
  vignette.addColorStop(0, 'rgba(2,4,16,0)'); vignette.addColorStop(1, 'rgba(2,4,16,0.72)');
  Q.fillStyle = vignette; Q.fillRect(0, 0, W, H); Q.fillStyle = Q.createPattern(grain, 'repeat'); Q.fillRect(0, 0, W, H);

  // ---------------------------------------------------------------- the tree: a chain of joints
  const nodes = [], leaves = [];
  const plant = (seed) => {
    const r = random(seed);
    nodes.length = leaves.length = 0;
    const grow = (parent, dist, angle, len, wide, level, side) => {
      const steps = level === 0 ? 9 : max(3, 7 - level);
      const bend = level === 0 ? 0 : (-side * (0.35 + r() * 0.35)) / steps;
      let at = parent, d = dist, w = wide;
      const end = wide * (level === 0 ? 0.62 : 0.5);
      for (let i = 0; i < steps; i++) {
        const turn = (i === 0 ? angle : bend) + (level === 0 ? sin(i * 0.95 + 0.4) * 0.13 : (r() - 0.5) * 0.16);
        d += len / steps; w = lerp(wide, end, (i + 1) / steps);
        nodes.push({ parent: at, turn, len: len / steps, w, d, level, side, ph: r() * TAU });
        at = nodes.length - 1;
        if (level >= 3) {
          const many = level >= 5 ? 3 : 1;
          for (let k = 0; k < many; k++) leaves.push({ at, r: r() });
        }
        if (level > 0 && level < 5 && i > 0 && i < steps - 1 && r() < 0.5) {
          const s = r() < 0.5 ? -1 : 1;
          grow(at, d, s * (0.6 + r() * 0.4), len * (0.5 + r() * 0.18), w * 0.6, level + 1, s);
        }
      }
      if (level >= 5) return;
      const forks = level === 0 ? [-1.12, -0.62, -0.12, 0.42, 1.0] : level < 3 ? [-0.42, 0.36] : [-0.5, 0.44];
      for (const f of forks) grow(at, d, f + (r() - 0.5) * 0.24, len * (level === 0 ? 0.62 : 0.76) * (0.88 + r() * 0.24), end * (level === 0 ? 0.66 : 0.8), level + 1, f < 0 ? -1 : 1);
    };
    grow(-1, 0, 0, 330, 60, 0, 1);
  };
  // Many seeds, one tree: the one whose leaves fill an even, wide dome.
  {
    let best = 1, score = Infinity;
    for (let seed = 1; seed <= 60; seed++) {
      plant(seed);
      const at = [];
      for (const n of nodes) { const p = at[n.parent] || [0, 0, 0], a = p[2] + n.turn; at.push([p[0] + sin(a) * n.len, p[1] + cos(a) * n.len, a]); }
      const cells = new Set();
      let left = 0, right = 0, top = 0, low = 1e9, lean = 0;
      for (const l of leaves) { const [x, y] = at[l.at]; left = min(left, x); right = max(right, x); top = max(top, y); low = min(low, y); lean += x / leaves.length; }
      const mid = (top + low) / 2, rx = (right - left) / 2;
      let filled = 0;
      for (const l of leaves) { const [x, y] = at[l.at]; cells.add(floor((x / rx) * 7) + 100 * floor(((y - mid) / rx) * 7)); }
      filled = cells.size;
      const s = abs(left + right) / rx + (4 * abs(lean)) / rx - filled / 90 + abs((right - left) / (top - low) - 1.25) * 1.5 + max(0, 330 - low) / 150 + abs(leaves.length - 2600) / 3000;
      if (s < score) { score = s; best = seed; }
    }
    plant(best);
    leaves.splice(0, leaves.length, ...leaves.filter((_, i) => i % 3));
  }
  const N = nodes.length;
  const far = nodes.reduce((m, n) => max(m, n.d), 0);
  nodes.forEach((n) => { n.d /= far; });
  const px = new Float32Array(N), py = new Float32Array(N), pa = new Float32Array(N), pg = new Float32Array(N);
  let size = 1;
  /** Joint positions for a growth of 0..1 at time t. */
  const pose = (F, t) => {
    const all = (0.3 + 0.7 * F) * size;
    for (let i = 0; i < N; i++) {
      const n = nodes[i], p = n.parent;
      const g = smooth(0, 0.3, F * 1.3 - n.d);
      pg[i] = g;
      const wind = (sin(t * 1.5 - n.d * 5 + (p < 0 ? 0 : py[p] * 0.002)) + 0.5 * sin(t * 2.9 + n.ph)) * 0.0035 * (n.level + 0.4);
      const a = (p < 0 ? 0 : pa[p]) + n.turn * (0.45 + 0.55 * g) + wind + (1 - g) * n.side * 0.32;
      pa[i] = a;
      const l = n.len * all * g;
      px[i] = (p < 0 ? CX : px[p]) + sin(a) * l;
      py[i] = (p < 0 ? WATER - 22 : py[p]) - cos(a) * l;
    }
  };
  pose(1, 5.5);
  {
    let half = 0, high = 0;
    for (let i = 0; i < N; i++) { half = max(half, abs(px[i] - CX)); high = max(high, WATER - py[i]); }
    size = min(500 / half, 985 / high);
    pose(1, 5.5);
  }
  // Colour of a leaf: gold near the heart of the crown, then coral, magenta, violet.
  const ramp = [[255, 205, 95], [255, 172, 66], [252, 128, 66], [246, 88, 92], [240, 70, 140], [190, 70, 190], [120, 85, 225]];
  const mix = (k) => { const v = clamp(k) * (ramp.length - 1.001), i = floor(v); return ramp[i].map((c, j) => lerp(c, ramp[i + 1][j], v - i)); };
  const css = (c, m = 1, a = 1) => `rgba(${c.map((v) => floor(min(255, v * m))).join()},${a})`;
  const HUES = 14;
  const leafSprite = (k, shade, blossom) => {
    const [c, g] = surface(72, 72), col = mix(k);
    g.translate(36, 36);
    const petal = (len, wide) => {
      const f = g.createLinearGradient(0, 0, len, 0);
      f.addColorStop(0, css(col, 1.25 * shade)); f.addColorStop(0.6, css(col, shade)); f.addColorStop(1, css(col, 0.62 * shade));
      g.fillStyle = f; g.beginPath(); g.moveTo(0, 0);
      g.bezierCurveTo(len * 0.3, -wide, len * 0.8, -wide, len, 0);
      g.bezierCurveTo(len * 0.8, wide, len * 0.3, wide, 0, 0); g.fill();
    };
    if (blossom) {
      for (let i = 0; i < 5; i++) { g.save(); g.rotate((i * TAU) / 5); petal(31, 15); g.restore(); }
      g.fillStyle = css([255, 244, 190], shade); g.beginPath(); g.arc(0, 0, 5.5, 0, TAU); g.fill();
    } else {
      g.translate(-32, 0); petal(64, 19);
      g.strokeStyle = css(col, 1.5 * shade, 0.7); g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, 0); g.lineTo(58, 0); g.stroke();
    }
    return c;
  };
  const front = Array.from({ length: HUES }, (_, i) => leafSprite(i / (HUES - 1), 1, false));
  const back = Array.from({ length: HUES }, (_, i) => leafSprite(i / (HUES - 1), 0.55, false));
  const dim = Array.from({ length: HUES }, (_, i) => leafSprite(i / (HUES - 1), 0.78, false));
  const flower = Array.from({ length: HUES }, (_, i) => leafSprite(i / (HUES - 1), 1.12, true));
  {
    const r = random(5);
    for (const l of leaves) {
      const reach = hypot((px[l.at] - CX) / 500, (py[l.at] - 760) / 470);
      l.hue = clamp(floor((reach * 0.95 - 0.05 + (r() - 0.5) * 0.26) * HUES), 0, HUES - 1);
      l.behind = r() < 0.36; l.flower = !l.behind && r() < 0.16;
      l.size = (l.flower ? 0.56 : 0.47) + r() * 0.36;
      l.turn = (r() - 0.5) * 2.6; l.ph = r() * TAU;
      l.dim = r() < 0.3 + 0.5 * clamp((py[l.at] - 640) / 300);
      l.ox = (r() - 0.5) * 34; l.oy = (r() - 0.5) * 34;
      l.phi = r() * Math.PI; l.wait = (1 - nodes[l.at].d) * 0.7 + r() * 0.35; l.late = r() * 0.5;
    }
  }

  /** Everything loose is drawn into the drop on the same whirl. */
  const whirl = (x, y, phi, p) => {
    if (p <= 0) return [x, y];
    const c = cos(phi), rad = (x - CX) / (abs(c) < 0.6 ? (c < 0 ? -0.6 : 0.6) : c);
    const turn = p * p * 5.5, left = 1 - p;
    return [
      CX + (x - CX) * left * cos(turn) - rad * sin(phi) * sin(turn) * left,
      lerp(y, HOVER_Y, p * (0.35 + 0.65 * p)) + rad * 0.3 * (sin(phi + turn) - sin(phi)) * left,
    ];
  };

  const drawLeaves = (g, t, behind) => {
    const base = g.getTransform();
    for (const l of leaves) {
      if (l.behind !== behind) continue;
      const n = nodes[l.at];
      const born = t < 6 ? clamp((t - 1.7 - n.d * 1.7 - l.late) / 0.65) : 1;
      if (born <= 0) continue;
      const p = t > 7 ? smooth(0, 1, (t - 6.95 - l.wait * 0.55) / 1.15) : 0;
      if (p >= 0.995) continue;
      const gust = sin(t * 2.3 - px[l.at] * 0.006 + l.ph * 0.25);
      const flap = 0.72 + 0.28 * sin(t * 3.1 + l.ph) ;
      const [x, y] = whirl(px[l.at] + l.ox + gust * 3, py[l.at] + l.oy, l.phi, p);
      const s = l.size * backOut(born) * (1 - 0.72 * p), a = pa[l.at] - 1.57 + l.turn + gust * 0.16 + p * 7;
      const c = cos(a) * s, d = sin(a) * s, f = l.flower ? 1 : flap;
      g.setTransform(base.a * c, base.a * d, -base.a * d * f, base.a * c * f, base.a * x + base.e, base.a * y + base.f);
      g.drawImage((behind ? back : l.flower ? flower : l.dim ? dim : front)[p > 0 ? floor(l.hue * (1 - p)) : l.hue], -36, -36);
    }
    g.setTransform(base);
  };

  const drawBranches = (g, F, t) => {
    const thick = 0.1 + 0.9 * F;
    const paths = new Map(), rims = new Map(), pulse = new Path2D();
    const steps = 9;
    for (let i = 0; i < N; i++) {
      if (pg[i] < 0.004) continue;
      const n = nodes[i], p = n.parent;
      const x0 = p < 0 ? CX : px[p], y0 = p < 0 ? WATER - 10 : py[p];
      const w = max(0.7, n.w * size * thick * (0.25 + 0.75 * pg[i]));
      const key = Math.round(Math.log(w) * steps);
      if (!paths.has(key)) { paths.set(key, new Path2D()); rims.set(key, new Path2D()); }
      const path = paths.get(key); path.moveTo(x0, y0); path.lineTo(px[i], py[i]);
      if (w > 3) { const o = w * 0.29, rim = rims.get(key); rim.moveTo(x0 - o, y0); rim.lineTo(px[i] - o, py[i]); }
      const beat = (t * 0.55 - n.d + 9) % 1;
      if (beat < 0.1) { pulse.moveTo(x0, y0); pulse.lineTo(px[i], py[i]); }
    }
    g.lineCap = 'round';
    const wood = g.createLinearGradient(0, WATER, 0, 520);
    wood.addColorStop(0, '#24102f'); wood.addColorStop(0.35, '#5b2440'); wood.addColorStop(0.7, '#9c4438'); wood.addColorStop(1, '#7a2f55');
    const edge = g.createLinearGradient(0, WATER, 0, 560);
    edge.addColorStop(0, '#8a4a78'); edge.addColorStop(0.4, '#ff9d5e'); edge.addColorStop(1, '#ffd08a');
    g.strokeStyle = wood;
    for (const [k, p] of paths) { g.lineWidth = exp(k / steps); g.stroke(p); }
    g.strokeStyle = edge; g.globalAlpha = 0.75;
    for (const [k, p] of rims) { g.lineWidth = exp(k / steps) * 0.2; g.stroke(p); }
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = '#ffb45a';
    for (const [w, a] of [[9, 0.12], [4.5, 0.25], [1.8, 0.9]]) { g.lineWidth = w; g.globalAlpha = a * smooth(0.1, 0.6, F); g.stroke(pulse); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  };

  // ---------------------------------------------------------------- island with grass
  const blades = [];
  {
    const r = random(31);
    for (let i = 0; i < 260; i++) { const u = (r() + r() + r()) / 1.5 - 1; blades.push({ u, h: (34 + r() * 74) * (1 - 0.55 * abs(u)), lean: u * 0.7 + (r() - 0.5) * 0.7, ph: r() * TAU, w: 2 + r() * 3.4, k: r(), wait: r() * 0.7 }); }
  }
  const drawIsland = (g, t) => {
    const I = bump(1.55, 2.9, 7.5, 8.5, t);
    if (I <= 0.002) return;
    const w = 235 * I, h = 46 * I;
    const f = g.createLinearGradient(0, WATER - h, 0, WATER + 14);
    f.addColorStop(0, '#2c6b5c'); f.addColorStop(0.5, '#123b43'); f.addColorStop(1, '#071a28');
    g.fillStyle = f; g.beginPath(); g.moveTo(CX - w, WATER);
    g.bezierCurveTo(CX - w * 0.6, WATER - h * 1.2, CX + w * 0.6, WATER - h * 1.2, CX + w, WATER);
    g.bezierCurveTo(CX + w * 0.6, WATER + 16 * I, CX - w * 0.6, WATER + 16 * I, CX - w, WATER); g.fill();
    for (const b of blades) {
      const k = bump(1.8 + b.wait, 2.9 + b.wait, 7.2 + b.wait * 0.5, 8.0 + b.wait * 0.5, t);
      if (k <= 0) continue;
      const x = CX + b.u * w * 0.94, y = WATER - h * 0.86 * (1 - b.u * b.u) + 9 * b.k;
      const tip = b.lean * b.h + sin(t * 1.9 + b.ph * 0.3 + b.u * 3) * 8, hh = b.h * k;
      g.fillStyle = b.k < 0.33 ? '#1f6f63' : b.k < 0.66 ? '#36a085' : '#7fd6a0';
      g.beginPath(); g.moveTo(x - b.w, y);
      g.quadraticCurveTo(x - b.w * 0.3, y - hh * 0.6, x + tip * k, y - hh);
      g.quadraticCurveTo(x + b.w, y - hh * 0.5, x + b.w, y); g.fill();
    }
  };

  // ---------------------------------------------------------------- water lilies
  const lilies = [
    [205, 1432, 0.95, 2.7], [893, 1412, 0.86, 2.85], [352, 1560, 0.72, 3.05], [748, 1588, 1.02, 3.2], [92, 1262, 0.5, 3.1],
    [962, 1246, 0.46, 3.2], [150, 1735, 1.45, 3.35], [912, 1775, 1.5, 3.5], [268, 1238, 0.36, 3.25], [800, 1225, 0.34, 3.3],
  ].map(([x, y, s, at], i) => ({ x, y, s, at, i }));
  const drawLily = (g, l, t, flip) => {
    const k = backOut(clamp((t - l.at) / 1.1)) * (1 - smooth(7.15, 8.25, t + (l.i % 4) * 0.08));
    if (t < l.at || k <= 0.01) return;
    const p = smooth(7.1, 8.35, t), out = smooth(l.at - 0.5, l.at + 1.1, t);
    const a = p * 2.2, dx = (l.x - CX) * (1 - p) * lerp(0.75, 1, out), dy = (l.y - WATER) * (1 - p) * lerp(0.75, 1, out);
    const x = CX + dx * cos(a) - (dy / TILT) * sin(a), y = WATER + dy * cos(a) + dx * TILT * sin(a) + sin(t * 1.7 + l.i) * 3 * l.s;
    const open = smooth(l.at + 0.35, l.at + 1.9, t) * (1 - smooth(7, 7.8, t)), breath = sin(t * 1.4 + l.i * 1.3) * 0.03;
    g.save(); g.translate(x, y); g.scale(l.s * k, l.s * k * (flip ? -0.8 : 1)); g.rotate(sin(t * 1.3 + l.i * 2) * 0.03);
    if (!flip) {
      const f = g.createRadialGradient(0, 0, 5, 0, 0, 112);
      f.addColorStop(0, '#3a9a80'); f.addColorStop(0.75, '#14505a'); f.addColorStop(1, '#4cc7a8');
      g.save(); g.scale(1, 0.27); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 108, 0.5 + l.i, 0.5 + l.i + TAU - 0.42); g.fill(); g.restore();
    }
    for (const [count, len, wide, spread, shade] of [[7, 92, 23, 1.32, 0], [6, 80, 22, 0.98, 1], [5, 60, 19, 0.62, 2]]) {
      const f = g.createLinearGradient(0, 4, 0, -len);
      f.addColorStop(0, ['#b2317f', '#e0508f', '#ff9a86'][shade]); f.addColorStop(0.55, ['#ee6fb0', '#ff93b8', '#ffc3a6'][shade]); f.addColorStop(1, ['#ffc4e2', '#ffe0ec', '#fff3d8'][shade]);
      g.fillStyle = f;
      for (let i = 0; i < count; i++) {
        const j = i % 2 ? count - 1 - (i >> 1) : i >> 1;
        g.save(); g.rotate(((j / (count - 1)) * 2 - 1) * spread * (0.16 + 0.84 * open + breath));
        const L = len * (0.72 + 0.28 * open);
        g.beginPath(); g.moveTo(0, 5); g.bezierCurveTo(-wide, -L * 0.3, -wide * 0.8, -L * 0.75, 0, -L); g.bezierCurveTo(wide * 0.8, -L * 0.75, wide, -L * 0.3, 0, 5); g.fill();
        g.restore();
      }
    }
    g.globalCompositeOperation = 'lighter';
    glow(g, gold, 0, -30, 90, 0.75 * open);
    g.restore();
  };

  // ---------------------------------------------------------------- fish of light, under the surface
  const fish = [[300, 0.0, 0.62, 1], [395, 2.3, 0.5, 1], [345, 4.3, 0.56, 1.05], [560, 1.2, -0.4, 1.35], [620, 3.9, -0.37, 1.45]];
  const drawFish = (g, t) => {
    fish.forEach(([rad, a0, speed, s0], n) => {
      const s = s0 * (0.98 + 0.34 * sin(a0 + speed * t * 1.25));
      const on = bump(3 + n * 0.15, 4.3 + n * 0.15, 7.1, 8.2, t);
      if (on <= 0) return;
      const pull = lerp(0.35, 1, smooth(2.8, 4.6, t)) * (1 - 0.85 * smooth(7, 8.3, t));
      const spine = [];
      for (let i = 0; i <= 16; i++) {
        const a = a0 + speed * t * 1.25 - (i / 16) * ((170 * s) / rad) * Math.sign(speed);
        const r = rad * pull + sin(t * 5.5 + n * 2 - i * 0.42) * 11 * s * (i / 16) + sin(a * 3 + n) * 22;
        spine.push([CX + cos(a) * r, WATER + 128 + sin(a) * r * 0.36]);
      }
      const side = (i, w) => {
        const [x0, y0] = spine[max(0, i - 1)], [x1, y1] = spine[min(16, i + 1)], l = hypot(x1 - x0, y1 - y0) || 1;
        return [spine[i][0] - ((y1 - y0) / l) * w, spine[i][1] + ((x1 - x0) / l) * w * 0.75];
      };
      const wide = (i) => 21 * s * Math.sqrt(sin(Math.PI * clamp(i / 13 * 0.93 + 0.06))) * (i > 12 ? 0.5 : 1);
      g.globalAlpha = on * 0.9;
      const [hx, hy] = spine[0], [ex, ey] = spine[16];
      const f = g.createLinearGradient(hx, hy, ex, ey);
      f.addColorStop(0, '#fff2d0'); f.addColorStop(0.3, '#ffab52'); f.addColorStop(0.65, '#ff5a4a'); f.addColorStop(1, 'rgba(255,120,150,.15)');
      g.fillStyle = f;
      g.beginPath();
      for (let i = 0; i <= 13; i++) g.lineTo(...side(i, wide(i)));
      const f1 = side(16, 25 * s), f2 = side(16, -25 * s);
      g.quadraticCurveTo(...side(14, 6 * s), ...f1); g.quadraticCurveTo(...spine[14], ...f2); g.quadraticCurveTo(...side(14, -6 * s), ...side(13, -wide(13)));
      for (let i = 13; i >= 0; i--) g.lineTo(...side(i, -wide(i)));
      g.fill();
      g.globalAlpha = on * 0.5;
      for (const q of [1, -1]) { g.beginPath(); g.moveTo(...side(4, q * 14 * s)); g.quadraticCurveTo(...side(4, q * 46 * s), ...side(8, q * 40 * s)); g.quadraticCurveTo(...side(7, q * 22 * s), ...side(6, q * 14 * s)); g.fill(); }
      g.globalCompositeOperation = 'lighter';
      glow(g, gold, spine[5][0], spine[5][1], 130 * s, on * 0.4, 75 * s);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    });
  };

  // ---------------------------------------------------------------- butterflies
  const [wing, B] = surface(100, 120);
  {
    const f = B.createRadialGradient(2, 62, 4, 10, 60, 98);
    f.addColorStop(0, '#ffffff'); f.addColorStop(0.35, '#8ff5ff'); f.addColorStop(0.75, '#2f9dff'); f.addColorStop(1, '#3a3cd0');
    B.fillStyle = f;
    B.beginPath(); B.moveTo(0, 62); B.bezierCurveTo(12, 10, 70, -8, 94, 14); B.bezierCurveTo(98, 44, 62, 66, 0, 64); B.fill();
    B.beginPath(); B.moveTo(0, 62); B.bezierCurveTo(40, 62, 74, 78, 62, 104); B.bezierCurveTo(42, 122, 14, 98, 0, 66); B.fill();
    B.strokeStyle = 'rgba(8,20,80,.55)'; B.lineWidth = 1.8;
    for (const [x, y] of [[88, 16], [74, 38], [56, 52], [56, 100], [36, 106]]) { B.beginPath(); B.moveTo(2, 63); B.quadraticCurveTo(x * 0.5, y * 0.5 + 26, x, y); B.stroke(); }
    B.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y] of [[84, 20], [78, 34], [56, 94]]) { B.beginPath(); B.arc(x, y, 3.2, 0, TAU); B.fill(); }
  }
  const flies = Array.from({ length: 9 }, (_, i) => ({ a: (i * TAU) / 9, rx: 270 + rnd() * 200, y: 640 + (i % 5) * 125, s: 0.5 + rnd() * 0.45, ph: rnd() * TAU, v: (0.42 + rnd() * 0.3) * (i % 2 ? 1 : -1) }));
  const drawButterflies = (g, t) => flies.forEach((b, i) => {
    const on = smooth(3.7 + i * 0.12, 4.7 + i * 0.12, t);
    const p = smooth(7 + i * 0.05, 8.25 + i * 0.05, t);
    if (on <= 0 || p >= 0.99) return;
    const at = (q) => {
      const a = b.a + b.v * q * 1.4;
      return whirl(CX + cos(a) * b.rx * (0.4 + 0.6 * on), lerp(1000, b.y, on) + sin(a * 2 + b.ph) * 80 + sin(q * 4 + b.ph) * 14, b.ph, p);
    };
    const [x, y] = at(t), [x2] = at(t + 0.03);
    const flap = 0.2 + 0.8 * abs(sin(t * 9 + b.ph)), s = b.s * on * (1 - 0.8 * p);
    g.save(); g.translate(x, y); g.rotate(clamp((x2 - x) * 0.07, -0.6, 0.6)); 
    g.globalCompositeOperation = 'lighter'; glow(g, teal, 0, 0, 95 * s, 0.4); g.globalCompositeOperation = 'source-over';
    for (const m of [1, -1]) { g.save(); g.scale(m * flap * s, s); g.drawImage(wing, 0, -62); g.restore(); }
    g.fillStyle = '#10204a'; g.beginPath(); g.ellipse(0, 4 * s, 3.4 * s, 22 * s, 0, 0, TAU); g.fill();
    g.restore();
  });

  // ---------------------------------------------------------------- the drop
  const [inside, D] = surface(360, 360);
  {
    // A small picture of the grown world, upside down, as a lens shows it.
    pose(1, 6);
    D.translate(180, 180); D.scale(-0.31, -0.31); D.translate(-CX, -850);
    glow(D, gold, CX, 760, 620, 0.8);
    drawLeaves(D, 6, true); drawBranches(D, 1, 6); drawLeaves(D, 6, false); drawIsland(D, 6);
    D.setTransform(1, 0, 0, 1, 0, 0); D.globalCompositeOperation = 'destination-in';
    const f = D.createRadialGradient(180, 180, 110, 180, 180, 172);
    f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); D.fillStyle = f; D.fillRect(0, 0, 360, 360);
  }
  const drawDrop = (g, x, y, r, s, t) => {
    if (r < 1) return;
    const tail = abs(s), dir = s >= 0 ? -1 : 1, body = r * (1 - 0.1 * tail);
    const wob = 0.022 * sin((t * TAU * 12) / 10);
    const shape = new Path2D();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU, k = max(0, sin(a) * dir);
      shape.lineTo(x + cos(a) * body * (1 + wob) * (1 - 0.6 * tail * k ** 1.2), y + sin(a) * body * (1 - wob) * (1 + 1.0 * tail * k ** 2.6));
    }
    shape.closePath();
    g.globalCompositeOperation = 'lighter';
    glow(g, gold, x, y, r * 3.6, 0.55); glow(g, rose, x, y, r * 5.2, 0.22);
    g.globalCompositeOperation = 'source-over';
    g.save(); g.clip(shape);
    const f = g.createRadialGradient(x, y + r * 0.35, r * 0.05, x, y + dir * r * 0.4 * tail, r * (1.12 + 0.9 * tail));
    f.addColorStop(0, '#fff1b8'); f.addColorStop(0.35, '#ffb74a'); f.addColorStop(0.72, '#d9583c'); f.addColorStop(1, '#6d1f55');
    g.fillStyle = f; g.fillRect(x - r * 2, y - r * 3, r * 4, r * 6);
    g.save(); g.translate(x, y); g.rotate(sin((t * TAU * 2) / 10) * 0.08); g.drawImage(inside, -r * 1.12, -r * 1.12, r * 2.24, r * 2.24); g.restore();
    // Edge light, then the bright crescent where a lens collects the light.
    g.globalCompositeOperation = 'lighter';
    g.lineWidth = r * 0.16; g.strokeStyle = 'rgba(255,150,120,.4)'; g.stroke(shape);
    g.lineWidth = r * 0.06; g.strokeStyle = 'rgba(255,225,180,.85)'; g.stroke(shape);
    const c = g.createRadialGradient(x, y - r * 0.35, r * 0.85, x, y - r * 0.2, r * 1.25);
    c.addColorStop(0, 'rgba(255,220,130,0)'); c.addColorStop(1, 'rgba(255,240,190,.95)');
    g.globalAlpha = dir < 0 ? 1 : 1 - smooth(0, 0.5, tail); g.fillStyle = c; g.fillRect(x - r, y, r * 2, r * 1.3); g.globalAlpha = 1;
    g.restore();
    g.save(); g.translate(x - body * 0.42, y - body * 0.46); g.rotate(-0.7);
    const h = g.createLinearGradient(0, -r * 0.14, 0, r * 0.14);
    h.addColorStop(0, 'rgba(255,255,255,.98)'); h.addColorStop(1, 'rgba(255,255,255,.1)');
    g.fillStyle = h; g.beginPath(); g.ellipse(0, 0, body * 0.27, body * 0.13, 0, 0, TAU); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(x + body * 0.45, y + body * 0.5, r * 0.045, 0, TAU); g.fill();
  };
  const dropAt = (t) => {
    if (t < 1.35) return { y: DROP_Y + (WATER - 60 - DROP_Y) * t * t, r: DROP_R, s: smooth(0, 1, t * 1.05) * 0.85 };
    if (t < 7.6) return null;
    const p = clamp((t - 8.5) / 1.5), q = 1 - (1 - p) ** 1.5, k = q * q * (3 - 2 * q);
    return { y: lerp(HOVER_Y, DROP_Y, k), r: DROP_R * smooth(7.6, 8.65, t), s: -0.8 * bump(0.02, 0.3, 0.35, 0.95, p) };
  };

  // ---------------------------------------------------------------- splash
  const spray = Array.from({ length: 170 }, () => {
    const a = rnd() * TAU, v = 70 + rnd() * 430, up = 480 + rnd() ** 1.7 * 1250;
    return { a, v, up, r: 2 + rnd() ** 3 * 11, t0: 1.0 + rnd() * 0.12, warm: rnd() };
  });
  const FALL = 2500;
  const drawSpray = (g, t) => {
    g.lineCap = 'round';
    for (const d of spray) {
      const a = t - d.t0, end = (2 * d.up) / FALL;
      if (a <= 0 || a >= end) continue;
      const x = CX + cos(d.a) * (40 + d.v * a), y = WATER + sin(d.a) * TILT * (40 + d.v * a) - (d.up * a - 0.5 * FALL * a * a);
      const vy = -(d.up - FALL * a), vx = cos(d.a) * d.v;
      g.strokeStyle = d.warm < 0.6 ? '#ffc873' : d.warm < 0.85 ? '#fff0cc' : '#8ff0f0';
      g.lineWidth = d.r * 1.5 * smooth(0, 0.08, a);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - vx * 0.016, y - vy * 0.016); g.stroke();
      if (d.r > 5) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x - d.r * 0.25, y - d.r * 0.25, d.r * 0.22, 0, TAU); g.fill(); }
    }
  };
  const spikes = Array.from({ length: 22 }, () => 0.45 + rnd() * 0.55);
  const drawCrown = (g, t, half) => {
    const a = t - 0.95;
    if (a <= 0 || a >= 1) return;
    const r = 95 + 330 * (1 - exp(-a * 2.3)), h = 330 * sin(Math.PI * a ** 0.62) * (1 - a * 0.35), fade = 1 - smooth(0.55, 1, a);
    const M = 176, from = half ? Math.PI : 0;
    const foot = [], top = [];
    for (let i = 0; i <= M; i++) {
      const th = from + (i / M) * Math.PI, u = (th / TAU) * 22, n = floor(u) % 22, k = u - floor(u);
      const peak = exp(-(((k - 0.5) / 0.2) ** 2)) * spikes[n], base = 0.42 + 0.1 * sin(th * 5 + 1);
      const hh = h * (base + peak * 0.6), flare = 1.13 + 0.16 * peak;
      foot.push([CX + cos(th) * r, WATER + sin(th) * r * TILT]);
      top.push([CX + cos(th) * r * flare, WATER + sin(th) * r * flare * TILT - hh, peak]);
    }
    const f = g.createLinearGradient(0, WATER - h, 0, WATER + r * TILT);
    f.addColorStop(0, 'rgba(255,236,190,.85)'); f.addColorStop(0.45, 'rgba(255,160,90,.42)'); f.addColorStop(1, 'rgba(80,200,215,.12)');
    g.globalAlpha = fade * (half ? 0.65 : 0.9); g.fillStyle = f; g.beginPath();
    foot.forEach((p) => g.lineTo(p[0], p[1]));
    for (let i = M; i >= 0; i--) g.lineTo(top[i][0], top[i][1]);
    g.fill();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,215,150,.34)'; g.lineWidth = 1.6; g.beginPath();
    for (let i = 0; i <= M; i += 2) { const [x, y] = foot[i], [q, w] = top[i]; g.moveTo(x, y); g.quadraticCurveTo(x, lerp(y, w, 0.6), q, w); }
    g.stroke();
    g.strokeStyle = 'rgba(255,240,205,.9)'; g.lineWidth = 3.2; g.lineJoin = 'round'; g.beginPath(); top.forEach((p) => g.lineTo(p[0], p[1])); g.stroke();
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff2cf';
    for (let i = 4; i < M; i += 8) if (top[i][2] > 0.35) { g.beginPath(); g.arc(top[i][0], top[i][1] - 3, 4 + 7 * top[i][2], 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  };
  // The jet that shoots up in the middle, later the thread under the rising drop.
  const drawJet = (g, high, foot, neck) => {
    if (high < 2) return;
    const f = g.createLinearGradient(0, WATER, 0, WATER - high);
    f.addColorStop(0, 'rgba(255,130,90,.25)'); f.addColorStop(0.35, '#ff9d55'); f.addColorStop(1, '#fff0c0');
    g.fillStyle = f; g.beginPath(); g.moveTo(CX - foot, WATER + 4);
    g.bezierCurveTo(CX - foot * 0.3, WATER - 6, CX - neck, WATER - high * 0.35, CX - neck, WATER - high);
    g.lineTo(CX + neck, WATER - high);
    g.bezierCurveTo(CX + neck, WATER - high * 0.35, CX + foot * 0.3, WATER - 6, CX + foot, WATER + 4); g.fill();
  };

  // ---------------------------------------------------------------- rings: [start, life, reach, strength, inwards]
  const rings = [];
  [0, 0.09, 0.19, 0.31, 0.46, 0.66, 0.92, 1.22].forEach((d, i) => rings.push([0.98 + d, 2.7, 1050 - i * 40, 1 - i * 0.07, 0]));
  for (let i = 0; i < 7; i++) rings.push([2.7 + i * 0.62, 2.6, 800, 0.42, 0]);
  for (let i = 0; i < 7; i++) rings.push([6.9 + i * 0.16, 1.5 - i * 0.06, 820, 0.62, 1]);
  [0, 0.13, 0.28].forEach((d, i) => rings.push([8.62 + d, 1.36 - d, 460 - i * 90, 0.6, 0]));
  const splashRings = spray.filter((d) => d.r > 3).map((d) => { const e = (2 * d.up) / FALL, r = 40 + d.v * e; return { t0: d.t0 + e, x: CX + cos(d.a) * r, y: WATER + sin(d.a) * r * TILT, s: d.r }; });
  const ring = (g, x, y, r, w, a, colour) => {
    if (r < 3 || a < 0.004) return;
    const inner = max(0.1, r - w), oy = y + r * 0.05;
    g.globalAlpha = min(1, a); g.fillStyle = colour; g.beginPath();
    g.ellipse(x, oy, r, r * TILT, 0, 0, TAU); g.ellipse(x, oy - w * 0.12, inner, inner * TILT, 0, 0, TAU, true); g.fill('evenodd');
  };
  const drawRings = (g, t) => {
    const bright = g.createRadialGradient(CX, WATER, 20, CX, WATER, 900);
    bright.addColorStop(0, '#fff0c2'); bright.addColorStop(0.3, '#ffb36b'); bright.addColorStop(0.6, '#5cd6d6'); bright.addColorStop(1, '#2d8fae');
    for (const [t0, life, reach, power, inward] of rings) {
      const k = (t - t0) / life;
      if (k <= 0 || k >= 1) continue;
      const q = inward ? 1 - smooth(-0.25, 1, k) * 1.0 : 1 - (1 - k) ** 1.7;
      const r = reach * q, a = power * smooth(0, 0.12, k) * (inward ? 1 - smooth(0.85, 1, k) : (1 - k) ** 1.4), w = 7 + r * 0.045;
      g.globalCompositeOperation = 'source-over'; ring(g, CX, WATER, r - w * 0.8, w * 1.5, a * 0.42, '#020b1c');
      g.globalCompositeOperation = 'lighter'; ring(g, CX, WATER, r + w, w * 2.4, a * 0.16, bright); ring(g, CX, WATER, r, w * 0.62, a * 0.9, bright);
    }
    for (const s of splashRings) {
      const k = (t - s.t0) / 1.1;
      if (k <= 0 || k >= 1) continue;
      ring(g, s.x, s.y, (30 + s.s * 9) * (1 - (1 - k) ** 2), 3.4, (1 - k) ** 1.5 * 0.6 * smooth(0, 0.1, k), '#9fe9e4');
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  };
  const glints = Array.from({ length: 210 }, () => { const d = rnd() ** 1.5; return { x: rnd() * W, y: HORIZON + 6 + d * 780, w: 8 + d * 52, n: 3 + floor(rnd() * 7), p: rnd() * TAU, d }; });
  const motes = Array.from({ length: 90 }, () => ({ x: rnd() * W, y: 260 + rnd() * 1400, ax: 20 + rnd() * 70, ay: 20 + rnd() * 60, n: 1 + floor(rnd() * 2), m: 1 + floor(rnd() * 3), p: rnd() * TAU, q: rnd() * TAU, r: 5 + rnd() ** 3 * 17, warm: rnd() < 0.6 }));
  const petals = Array.from({ length: 46 }, () => ({ x: 130 + rnd() * 820, y: 520 + rnd() * 380, t0: 4.2 + rnd() * 2.6, v: 120 + rnd() * 90, ph: rnd() * TAU, s: 0.3 + rnd() * 0.28, hue: 2 + floor(rnd() * 8) }));

  // ================================================================ one picture
  function draw(time) {
    const t = ((time % 10) + 10) % 10, turn = (t * TAU) / 10;
    const world = bump(2.2, 4.8, 7.4, 8.6, t);
    const F = t < 6 ? smooth(0.55, 3.9, t) * smooth(1.15, 2.0, t) : 1 - smooth(7.3, 8.55, t);
    const drop = dropAt(t), flash = smooth(0.93, 1.05, t) * exp(-max(0, t - 1.05) * 2.2), seed = bump(1.0, 1.4, 2.4, 4.2, t);
    const zoom = 1 + 0.13 * bump(0.1, 1.15, 1.7, 4.2, t) + 0.045 * bump(4.2, 7, 7.2, 8.9, t);
    const cam = (g) => g.setTransform(zoom, 0, 0, zoom, CX * (1 - zoom), WATER * (1 - zoom));
    const flat = (g) => g.setTransform(1, 0, 0, 1, 0, 0);
    const lightY = drop ? drop.y : lerp(WATER - 40, 780, smooth(1.8, 4.4, t));
    const light = max(drop ? drop.r / DROP_R * (t < 1.35 ? 1 - smooth(1, 1.3, t) : 1) * 0.55 : 0, world, seed * 0.7, flash);

    // 1. The light layer.
    flat(A); A.clearRect(0, 0, W, H); cam(A);
    drawCrown(A, t, true);
    const jet = 330 * bump(1.25, 1.8, 1.8, 2.5, t);
    drawJet(A, jet, 90 * smooth(0, 200, jet), 13 * smooth(0, 220, jet));
    if (jet > 60) { A.fillStyle = '#fff2c8'; A.beginPath(); A.arc(CX, WATER - jet - 8, 21 * smooth(60, 250, jet), 0, TAU); A.fill(); }
    if (F > 0.002) {
      pose(1, t);
      const loose = t > 6.95;
      if (!loose) pose(F, t);
      drawLeaves(A, t, true);
      if (loose) pose(F, t);
      drawBranches(A, F, t);
      if (loose) pose(1, t);
      drawIsland(A, t);
      drawLeaves(A, t, false);
    } else if (t > 7) { pose(1, t); drawLeaves(A, t, true); drawLeaves(A, t, false); }
    for (const p of petals) {
      const a = t - p.t0, on = smooth(0, 0.5, a), pull = smooth(7 + p.s * 0.6, 8.2 + p.s * 0.6, t);
      if (a <= 0 || pull > 0.99) continue;
      const y0 = p.y + p.v * a, land = 1 - smooth(WATER - 60, WATER + 10, y0);
      if (land <= 0) continue;
      const [x, y] = whirl(p.x + sin(a * 2 + p.ph) * 46 + a * 16, y0, p.ph, pull);
      A.save(); A.translate(x, y); A.rotate(a * 2.2 + p.ph); A.scale(p.s * on * land, p.s * on * land * cos(a * 3.4 + p.ph)); A.drawImage(front[p.hue], -36, -36); A.restore();
    }
    drawButterflies(A, t);
    if (drop) {
      if (t > 8) {
        const high = WATER - drop.y - drop.r * 0.7, hold = 1 - smooth(8.7, 9.18, t);
        if (hold > 0) drawJet(A, high * smooth(7.9, 8.6, t), 95 * hold * smooth(7.9, 8.6, t), 17 * hold ** 1.4);
      }
      A.save(); A.beginPath(); A.rect(-200, -400, W + 400, WATER + 400 + 14); A.clip();
      drawDrop(A, CX, drop.y, drop.r, drop.s, t); A.restore();
    }
    drawSpray(A, t);
    drawCrown(A, t, false);

    // 2. The calm mirror: sky, light layer, lilies upside down, fish under the surface.
    const far2 = 1 + (zoom - 1) * 0.35;
    const placeSky = (g) => g.drawImage(sky, CX - (sky.width / 2) * far2, HORIZON - HORIZON * far2, sky.width * far2, sky.height * far2);
    flat(R); R.globalCompositeOperation = 'source-over'; R.globalAlpha = 1;
    R.save(); R.translate(0, HORIZON * 2); R.scale(1, -1); placeSky(R); R.restore();
    const deep = R.createLinearGradient(0, HORIZON, 0, H);
    deep.addColorStop(0, 'rgba(8,40,62,.15)'); deep.addColorStop(0.3, 'rgba(4,22,44,.62)'); deep.addColorStop(1, 'rgba(2,8,26,.86)');
    R.fillStyle = deep; R.fillRect(0, HORIZON, W, H - HORIZON);
    R.globalCompositeOperation = 'lighter';
    glow(R, gold, CX, WATER + 40, 620, light * 0.34, 260); glow(R, rose, CX, WATER + 330, 700, world * 0.3, 420);
    R.globalCompositeOperation = 'source-over';
    flat(R); R.save(); R.globalAlpha = 0.72 - 0.34 * bump(0.95, 1.1, 1.3, 2, t); R.translate(0, WATER); R.scale(1, -0.74); R.translate(0, -WATER); R.drawImage(lit, 0, 0); R.restore();
    cam(R); drawFish(R, t); R.globalAlpha = 0.5; for (const l of lilies) drawLily(R, l, t, true); R.globalAlpha = 1;

    // 3. Sky.
    flat(ctx); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    placeSky(ctx);
    flat(Z); Z.globalAlpha = 1; Z.globalCompositeOperation = 'source-over'; Z.fillStyle = '#000'; Z.fillRect(0, 0, W, H);
    Z.setTransform(0.25, 0, 0, 0.25, 0, 0); Z.globalCompositeOperation = 'lighter';
    for (const [y0, amp, a, n] of [[610, 70, 0.13, 1], [470, 95, 0.085, -1]]) {
      for (let i = 0; i <= 84; i++) {
        const x = i * 13.5 - 27, u = x / W;
        const y = y0 + sin(u * 5 + turn * n + y0) * amp + sin(u * 11 - turn * 2 * n) * amp * 0.35;
        const h = 330 + 90 * sin(u * 8 + turn * n * 2);
        Z.globalAlpha = a * (0.6 + 0.4 * sin(u * 19 + turn * 3 * n + y0));
        Z.drawImage(veil, x - 27, y - h, 54, h * 1.25);
      }
    }
    glow(Z, violet, CX, lightY, 900, light * 0.3); glow(Z, rose, CX, lightY, 720, light * 0.32); glow(Z, gold, CX, lightY, 460, light * 0.4);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.drawImage(haze, 0, 0, W, H);
    for (const s of twinkles) glow(ctx, white, s.x, s.y, s.r, 0.25 + 0.5 * (0.5 + 0.5 * sin(turn * s.n + s.p)) ** 3);
    

    // 4. The mirror, bent into waves strip by strip: the classic self-copy trick of Canvas 2D.
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const rough = bump(0.95, 1.25, 1.5, 4, t) + 0.35 * bump(7.4, 8.4, 8.7, 9.8, t);
    for (let y = HORIZON; y < H; y += 3) {
      const d = (y - HORIZON) / (H - HORIZON), z = 1 / (d + 0.13);
      const dx = (1 + 10 * d) * (sin(z * 10 + turn * 9) * 0.6 + sin(z * 23 - turn * 13) * 0.3 + sin(y * 0.021 + turn * 5) * 0.5) + rough * (3 + 15 * d) * sin(z * 11 + t * 11);
      const sy = clamp(y + (2 + 9 * d) * sin(z * 14 + turn * 11) * (0.7 + rough * 1.6), HORIZON, H - 4);
      ctx.drawImage(mirror, 0, sy, W, 3, dx - 40, y, W + 80, 3);
    }
    const shore = ctx.createLinearGradient(0, HORIZON - 34, 0, HORIZON + 46);
    shore.addColorStop(0, 'rgba(150,225,215,0)'); shore.addColorStop(0.45, 'rgba(150,225,215,.34)'); shore.addColorStop(1, 'rgba(150,225,215,0)');
    ctx.fillStyle = shore; ctx.fillRect(0, HORIZON - 34, W, 80);

    // 5. On the water.
    ctx.globalCompositeOperation = 'lighter';
    for (const g of glints) {
      const near = exp(-(((g.x - CX) / (190 + 420 * light * g.d + 120 * world)) ** 2));
      const a = (0.5 + 0.5 * sin(turn * g.n + g.p)) ** 4 * (0.1 + 0.75 * near * (0.35 + light));
      glow(ctx, near > 0.35 ? gold : teal, g.x + sin(turn * 2 + g.p) * 12, g.y, g.w, a, 2 + 3.5 * g.d);
    }
    cam(ctx);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, gold, CX, WATER, 140 + 620 * smooth(0.95, 1.7, t), flash * 0.9, 40 + 150 * smooth(0.95, 1.7, t));
    glow(ctx, gold, CX, WATER, 330, seed * 0.6, 85);
    if (drop && t < 1.3) { const near = smooth(500, 0, WATER - drop.y) ; glow(ctx, gold, CX, WATER, 330, near * 0.4 * (1 - smooth(1, 1.3, t)), 75); }
    drawRings(ctx, t);
    ctx.globalCompositeOperation = 'source-over';
    for (const l of lilies) if (l.y < WATER) drawLily(ctx, l, t, false);
    flat(ctx); ctx.drawImage(lit, 0, 0);
    cam(ctx);
    for (const l of lilies) if (l.y >= WATER) drawLily(ctx, l, t, false);
    if (t > 7.4 && t < 9.4) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, gold, CX, drop ? drop.y : HOVER_Y, 420, bump(7.4, 8.2, 8.3, 9.0, t) * 0.32); }

    // 6. Bloom from two shrunken, blurred copies of the light layer.
    for (const [g, c, blur, src] of [[S1, small, 5, lit], [S2, tiny, 9, small]]) {
      g.globalCompositeOperation = 'copy'; g.filter = `blur(${blur}px)`; g.drawImage(src, 0, 0, c.width, c.height); g.filter = 'none';
    }
    flat(ctx); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.34 - 0.2 * world; ctx.drawImage(small, 0, 0, W, H);
    ctx.globalAlpha = 0.42 - 0.2 * world; ctx.drawImage(tiny, 0, 0, W, H);

    // 7. Fireflies, edge shade, grain.
    for (const m of motes) {
      const a = (0.5 + 0.5 * sin(turn * (m.m + 2) + m.q)) ** 2 * (0.32 + 0.6 * world);
      const x = m.x + sin(turn * m.n + m.p) * m.ax, y = m.y + cos(turn * m.m + m.q) * m.ay;
      glow(ctx, m.warm ? gold : teal, x, y, m.r * 1.7, a * 0.7); glow(ctx, white, x, y, m.r * 0.5, a);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(shade, 0, 0);
  }
  return { canvas, draw };
}
