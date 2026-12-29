import {
  BlurFilter, Container, Geometry, GlProgram, Mesh, MeshPlane, MeshRope, Particle, ParticleContainer,
  PerspectiveMesh, Point, RenderTexture, Shader, Sprite, WebGLRenderer,
} from 'pixi.js';
import * as art from './art.js';
import { dropFragment, quadVertex, waterFragment } from './shaders.js';

const TAU = Math.PI * 2;
const { sin, cos, exp, min, max, abs, hypot, atan2 } = Math;
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
/** Quick start, very long soft landing, with a soft first moment. */
const bloomIn = (a, d, t) => { const x = clamp((t - a) / d); return smooth(0, 1, 1 - (1 - x) ** 2.2); };
/** Fixed grid for all numbers that go to the GPU: hides last-digit differences of the JS engine. */
const px = (x) => Math.round(x * 64) / 64;
const fine = (x) => Math.round(x * 8192) / 8192;
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

// One pinhole camera for everything: X right, h up, z towards the viewer; the water is h = 0.
const HORIZON = 980, CAMERA = 290, DISTANCE = 1208, BASE = HORIZON + CAMERA;
const depth = (z) => DISTANCE / (DISTANCE - z);

const TOP = 850; // height of the drop at the turning point (t = 0)
const HEART = 118; // where the world gathers again
const RISE = Math.sqrt((3 * (TOP - HEART)) / TOP); // so that the pull at the top equals the fall
const dropHeight = (t) => {
  if (t < 2) return TOP * (1 - t * t);
  const u = clamp((10 - t) / RISE);
  return TOP - (TOP - HEART) * u * u * (3 - 2 * u);
};

const abgr = (r, g, b, a) => ((clamp(a) * 255) << 24 | (min(b, 1) * 255) << 16 | (min(g, 1) * 255) << 8 | (min(r, 1) * 255)) >>> 0;
const PALETTE = [[1, 0.86, 0.5], [1, 0.56, 0.38], [1, 0.36, 0.6], [0.66, 0.42, 1], [0.28, 0.66, 1], [0.35, 1, 0.92]];
const palette = (x, out) => {
  const p = clamp(x) * (PALETTE.length - 1.001), i = p | 0, k = p - i;
  for (let c = 0; c < 3; c++) out[c] = mix(PALETTE[i][c], PALETTE[i + 1][c], k);
};

export async function setup({ width, height }) {
  const renderer = new WebGLRenderer();
  await renderer.init({ width, height, resolution: 1, antialias: true, preserveDrawingBuffer: true, backgroundColor: 0, clearBeforeRender: true });
  const rnd = random(20);
  const glowTexture = art.glow();

  // ---- pictures between the passes
  const worldRT = RenderTexture.create({ width, height, antialias: true });
  const mirrorRT = RenderTexture.create({ width, height, resolution: 0.5 });
  const bloomRT = RenderTexture.create({ width: width / 4, height: height / 4 });

  const quad = (x, y, w, h) => new Geometry({
    attributes: { aPosition: [x, y, x + w, y, x + w, y + h, x, y + h], aUV: [0, 0, 1, 0, 1, 1, 0, 1] }, indexBuffer: [0, 1, 2, 0, 2, 3],
  });
  const f32 = (names) => Object.fromEntries(names.map((n) => [n, { value: 0, type: 'f32' }]));
  const waterShader = new Shader({
    glProgram: GlProgram.from({ vertex: quadVertex, fragment: waterFragment, name: 'water' }),
    resources: { water: f32(['uTime', 'uWorld']), uRefl: mirrorRT.source, uReflSampler: mirrorRT.source.style },
  });
  const water = new Mesh({ geometry: quad(0, 0, width, height), shader: waterShader });
  const dropShader = new Shader({
    glProgram: GlProgram.from({ vertex: quadVertex, fragment: dropFragment, name: 'drop' }),
    resources: { drop: f32(['uTime', 'uWorld', 'uTail', 'uWobble', 'uCut', 'uFlash']) },
  });
  const drop = new Mesh({ geometry: quad(-1.5, -2.4, 3, 4.8), shader: dropShader });

  // ---- layers of the world, back to front
  const world = new Container();
  const all = { position: true, vertex: true, rotation: true, color: true, uvs: true };
  const swarm = (texture, blendMode = 'normal') => new ParticleContainer({ texture, dynamicProperties: all, blendMode });
  const poses = art.fishPoses();
  const halo = new Sprite({ texture: glowTexture, anchor: 0.5, blendMode: 'add' });
  const dropHalo = new Sprite({ texture: glowTexture, anchor: 0.5, blendMode: 'add' });
  const heart = new Sprite({ texture: glowTexture, anchor: 0.5, blendMode: 'add' });
  const fishBack = swarm(poses[0]), fishFront = swarm(poses[0]), sparks = swarm(glowTexture, 'add');
  const koiBack = new Container({ sortableChildren: true }), koiFront = new Container({ sortableChildren: true });
  const lotus = new Container({ sortableChildren: true });
  const still = (mesh) => { mesh.geometry.batchMode = 'no-batch'; return mesh; };
  const crown = still(new MeshPlane({ texture: art.crown(), verticesX: 161, verticesY: 9 }));
  crown.blendMode = 'add';
  world.addChild(halo, fishBack, koiBack, crown, lotus, heart, dropHalo, drop, koiFront, fishFront, sparks);

  // ---- fish: a tree of light, trunk and crown
  const fish = Array.from({ length: 3600 }, (_, i) => {
    const trunk = i < 850;
    return {
      p: new Particle({ texture: poses[0], anchorX: 0.5, anchorY: 0.5 }), trunk, z: 0,
      a: rnd() * TAU, s: rnd(), q: trunk ? rnd() : 0.42 + 0.58 * rnd() ** 0.7,
      size: mix(0.25, 0.52, rnd() ** 2), beat: rnd() * TAU, tone: rnd(), rate: trunk ? 0.3 + rnd() * 0.08 : 0.085 + rnd() * 0.05,
      born: trunk ? 2.35 + rnd() * 1.1 : 2.9 + rnd() * 1.6, home: 6.95 + rnd() * 0.75,
    };
  });
  const spot = [0, 0, 0, 1];
  const fishAt = (f, t) => {
    const e = bloomIn(f.born, 1.9, t) * (1 - smooth(f.home, f.home + 1.2, t));
    let rho, h, a, show = 1;
    if (f.trunk) {
      const s = (f.s + f.rate * t) % 1;
      rho = 16 + 40 * f.q + 120 * (1 - s) ** 5 * f.q + 250 * s ** 3.4 * (0.35 + f.q);
      h = 90 + 560 * s;
      a = f.a + s * 4.2 + t * 0.55;
      show = smooth(0, 0.12, s) * (1 - smooth(0.82, 1, s));
    } else {
      const y = (f.s + f.rate * t) * TAU;
      a = f.a + t * 0.34 + 0.35 * sin(y);
      const lobe = 1 + 0.13 * sin(3 * a + f.s * 2) + 0.06 * sin(5 * a - t * 0.6);
      rho = (232 - 205 * f.q * cos(y)) * lobe;
      h = 690 + 235 * f.q * sin(y) * (1 + 0.12 * sin(2 * a + 1)) - 0.00055 * rho * rho + 22 * sin(a * 2 + t * 0.9);
    }
    a += (1 - e) * 2.6;
    const core = t < 5 ? HEART : dropHeight(t);
    rho *= e;
    spot[0] = rho * cos(a); spot[1] = mix(core, h, e); spot[2] = rho * sin(a); spot[3] = show * smooth(0.02, 0.3, e);
    return e;
  };
  const tint = [0, 0, 0];
  const drawFish = (t) => {
    const back = [], front = [];
    if (t > 2.3 && t < 8.95) {
      for (const f of fish) {
        const e = fishAt(f, t);
        if (spot[3] < 0.01) continue;
        const [x, h, z, show] = spot;
        const k = depth(z), sx = width / 2 + x * k, sy = HORIZON + (CAMERA - h) * k;
        fishAt(f, t + 0.02);
        const k2 = depth(spot[2]);
        const dx = width / 2 + spot[0] * k2 - sx, dy = HORIZON + (CAMERA - spot[1]) * k2 - sy;
        const way = hypot(spot[0] - x, spot[1] - h, spot[2] - z) * k + 1e-4;
        const p = f.p, size = f.size * k * mix(0.35, 1, e);
        const light = clamp(0.5 + (z + 260) / 700);
        palette(f.trunk ? 0.02 + 0.32 * (h / 600) + f.tone * 0.12 : 0.16 + 0.62 * clamp((hypot(x, z) - 40) / 400) + 0.24 * f.tone, tint);
        p.x = px(sx); p.y = px(sy); p.z = fine(z);
        p.scaleX = fine(size * mix(0.55, 1, min(1, hypot(dx, dy) / way))); p.scaleY = fine(size);
        p.rotation = fine(atan2(dy, dx));
        p.texture = poses[(((f.beat + t * (9 + f.tone * 5)) / TAU) * 16 | 0) % 16];
        p.color = abgr(tint[0] * mix(0.28, 1.05, light), tint[1] * mix(0.3, 1.05, light), tint[2] * mix(0.5, 1.05, light), show);
        (z < 0 ? back : front).push(p);
      }
      const far = (a, b) => a.z - b.z;
      back.sort(far); front.sort(far);
    }
    fishBack.particleChildren = back; fishBack.update();
    fishFront.particleChildren = front; fishFront.update();
  };

  // ---- koi: MeshRope, one texture bent along the path
  const coats = [art.koi('#ff4a1c', '#fff3e6'), art.koi('#ff8a1a', '#fff8d8'), art.koi('#e8214f', '#ffeef2')];
  const JOINTS = 26;
  const kois = Array.from({ length: 7 }, (_, i) => {
    const points = Array.from({ length: JOINTS }, () => new Point());
    const rope = still(new MeshRope({ texture: coats[i % 3], points }));
    return { rope, points, a: (i / 7) * TAU * 3 + 0.4, r: 330 + 34 * (i % 3), h: 175 + ((i * 3) % 7) * 46, v: 0.86 + 0.05 * (i % 2), size: 0.46 + 0.07 * ((i * 2) % 3), born: 2.5 + i * 0.16, home: 6.95 + i * 0.1 };
  });
  const drawKoi = (t) => {
    for (const k of kois) {
      const at = (time) => {
        const e = bloomIn(k.born, 2, time) * (1 - smooth(k.home, k.home + 1.35, time));
        const a = k.a + k.v * time + (1 - e) * 2.2, r = k.r * e + 26 * sin(time * 1.3 + k.a) * e;
        return [r * cos(a), mix(dropHeight(max(time, 5)), k.h + 38 * sin(time * 1.1 + k.a * 2), e), r * sin(a), e];
      };
      const m = at(t - 0.32), e = m[3];
      k.rope.visible = e > 0.004;
      if (!k.rope.visible) continue;
      const scale = k.size * depth(m[2]) * e ** 0.6;
      const cx = width / 2 + m[0] * depth(m[2]), cy = HORIZON + (CAMERA - m[1]) * depth(m[2]);
      const line = [];
      for (let j = 0; j < JOINTS; j++) {
        const b = 1 - j / (JOINTS - 1); // 0 head, 1 tail
        const p = at(t - b * 0.86 * (k.size / 0.5));
        const d = depth(p[2]);
        line.push([width / 2 + p[0] * d, HORIZON + (CAMERA - p[1]) * d]);
      }
      let long = 1;
      for (let j = 1; j < JOINTS; j++) long += hypot(line[j][0] - line[j - 1][0], line[j][1] - line[j - 1][1]);
      const fit = 1 / (1 + (long / (720 * scale)) ** 8) ** 0.125, mid = line[JOINTS >> 1];
      for (const q of line) { q[0] = mid[0] + (q[0] - mid[0]) * fit; q[1] = mid[1] + (q[1] - mid[1]) * fit; }
      for (let j = 0; j < JOINTS; j++) {
        const b = 1 - j / (JOINTS - 1), n = line[min(j + 1, JOINTS - 1)], l = line[max(j - 1, 0)];
        const dx = n[0] - l[0], dy = n[1] - l[1], len = hypot(dx, dy) + 0.5;
        const wag = sin(t * 6.4 + k.a * 5 - (1 - b) * -5.2) * (3 + 26 * b * b) * scale * 1.5;
        k.points[j].set(px((line[j][0] - (dy / len) * wag - cx) / scale), px((line[j][1] + (dx / len) * wag - cy) / scale));
      }
      k.rope.zIndex = fine(m[2]);
      k.rope.position.set(px(cx), px(cy));
      k.rope.scale.set(fine(scale));
      const light = clamp(0.62 + m[2] / 900);
      k.rope.tint = (mix(95, 255, light) << 16) | (mix(95, 255, light) << 8) | mix(150, 255, light);
      const home = m[2] < 0 ? koiBack : koiFront;
      if (k.rope.parent !== home) home.addChild(k.rope);
    }
  };

  // ---- lotus: MeshPlane petals, bent in space
  const petalTexture = art.petal();
  const [PX, PY] = [7, 13];
  const petals = [];
  for (const [count, length, wide, open, curl, late] of [[11, 335, 150, 0.1, 0.62, 0], [10, 290, 146, 0.42, 0.62, 0.14], [8, 235, 126, 0.8, 0.5, 0.28], [6, 170, 96, 1.1, 0.36, 0.42]]) {
    for (let i = 0; i < count; i++) {
      const mesh = still(new MeshPlane({ texture: petalTexture, verticesX: PX, verticesY: PY }));
      petals.push({ mesh, a: ((i + late * 3.6) / count) * TAU, length: length * (0.94 + 0.12 * rnd()), wide, open, curl, late, off: rnd() });
      lotus.addChild(mesh);
    }
  }
  const drawLotus = (t) => {
    const grown = bloomIn(1.7, 1.6, t) * (1 - smooth(7.85, 8.75, t));
    lotus.visible = grown > 0.002;
    if (!lotus.visible) return;
    const lift = 60 * smooth(7.7, 8.5, t);
    for (const p of petals) {
      const open = bloomIn(2.35 + p.late * 1.3 + p.off * 0.15, 2.1, t) * (1 - smooth(7.25 + (0.42 - p.late) * 0.7, 8.35 + (0.42 - p.late) * 0.4, t));
      const a = p.a + 0.16 * sin((t / 10) * TAU) + (1 - open) * 0.5;
      const breathe = 0.035 * sin((t / 10) * TAU * 4 + p.off * 5);
      const lean = mix(1.2, p.open + breathe, open), curl = mix(0.92, p.curl, open);
      const ca = cos(a), sa = sin(a), v = p.mesh.geometry.positions;
      let r = mix(30, 26, open) * grown, h = 8 * grown + lift;
      const step = (p.length * grown) / (PY - 1);
      for (let y = 0; y < PY; y++) {
        const f = y / (PY - 1), angle = lean + curl * (f * 1.5 - 0.35) - 0.55 * open * f ** 5;
        for (let x = 0; x < PX; x++) {
          const u = (x / (PX - 1)) * 2 - 1;
          const side = u * p.wide * 0.5 * grown * mix(0.72, 1, open), cup = u * u * 30 * grown * sin(Math.PI * min(1, f * 1.1));
          const rr = r - cup * sin(angle), hh = h + cup * cos(angle);
          const z = rr * sa + side * ca, k = depth(z), n = (y * PX + x) * 2;
          v[n] = px(width / 2 + (rr * ca - side * sa) * k);
          v[n + 1] = px(HORIZON + (CAMERA - hh) * k);
        }
        r += cos(angle) * step; h += sin(angle) * step;
      }
      p.mesh.geometry.getBuffer('aPosition').update();
      const front = clamp(0.5 + 0.5 * sa), inner = p.late / 0.42;
      p.mesh.zIndex = fine(sa * (p.length * cos(lean + 0.2) + 30));
      p.mesh.tint = (mix(255, 236, front) << 16) | (mix(mix(196, 244, inner), 188, front) << 8) | mix(236, 226, front);
      p.mesh.alpha = smooth(0, 0.15, grown);
    }
  };

  // ---- splash crown: one plane rolled into a ring
  const drawCrown = (t) => {
    const x = (t - 0.95) / 0.95;
    crown.visible = x > 0 && x < 1;
    if (!crown.visible) return;
    const tall = 400 * (1 - (1 - min(1, x * 1.05)) ** 2.4) * (1 - x) ** 1.1 * 1.9, R = 58 + 250 * (1 - (1 - x) ** 2);
    const v = crown.geometry.positions;
    for (let y = 0; y < 9; y++) {
      const f = 1 - y / 8;
      for (let i = 0; i < 161; i++) {
        const a = (i / 160) * TAU;
        const spike = 0.66 + 0.34 * (0.5 + 0.5 * cos(a * 15 + sin(a * 3) * 1.4)) ** 1.5 * (0.7 + 0.3 * sin(a * 4 + 1));
        const h = tall * f * mix(1, spike, f * f), r = R * (0.74 + 0.42 * f * f) + 10 * sin(a * 4) * f;
        const z = r * sin(a), k = depth(z), n = (y * 161 + i) * 2;
        v[n] = px(width / 2 + r * cos(a) * k); v[n + 1] = px(HORIZON + (CAMERA - h) * k);
      }
    }
    crown.geometry.getBuffer('aPosition').update();
    crown.alpha = smooth(0, 0.08, x) * (1 - smooth(0.45, 1, x)) * 0.9;
  };

  // ---- sparks: spray, pollen, dust, tail of the drop
  const spark = (more) => ({ p: new Particle({ texture: glowTexture, anchorX: 0.5, anchorY: 0.5 }), ...more });
  const spray = Array.from({ length: 1100 }, () => {
    const jet = rnd() < 0.3;
    return spark({ a: rnd() * TAU, r: jet ? 10 : 70 + rnd() * 60, out: jet ? rnd() * 70 : 130 + rnd() * 380, up: (jet ? 950 : 480) + rnd() * (jet ? 900 : 820), at: 0.95 + (jet ? 0.12 + rnd() * 0.25 : rnd() * 0.16), size: 0.05 + 0.16 * rnd() ** 3, warm: rnd() });
  });
  const pollen = Array.from({ length: 900 }, () => spark({ a: rnd() * TAU, r: 40 + rnd() ** 0.6 * 520, s: rnd(), n: 1 + (rnd() * 3 | 0), size: 0.05 + 0.13 * rnd() ** 3, born: 2.3 + rnd() * 2, warm: rnd(), w: rnd() * TAU }));
  const dust = Array.from({ length: 130 }, () => spark({ x: (rnd() - 0.5) * 1300, z: rnd() * 700 - 500, h: 20 + rnd() * 1000, w: rnd() * TAU, n: 1 + (rnd() * 3 | 0), size: 0.06 + 0.1 * rnd() ** 2, warm: rnd() }));
  const tail = Array.from({ length: 220 }, () => spark({ s: rnd(), x: (rnd() + rnd() - 1), w: rnd() * TAU, size: 0.05 + 0.14 * rnd() ** 2, n: 14 + (rnd() * 8 | 0) }));
  const drawSparks = (t) => {
    const list = [];
    const put = (p, x, h, z, size, r, g, b, a, dir = 0, long = 1) => {
      if (a < 0.004) return;
      const k = depth(z);
      p.x = px(width / 2 + x * k); p.y = px(HORIZON + (CAMERA - h) * k);
      p.scaleX = fine(size * k * long); p.scaleY = fine(size * k); p.rotation = fine(dir);
      p.color = abgr(r, g, b, a);
      list.push(p);
    };
    const beat = (t / 10) * TAU;
    for (const d of dust) put(d.p, d.x + 40 * sin(beat * d.n + d.w), d.h + 50 * sin(beat * d.n + d.w * 3), d.z, d.size, mix(0.4, 1, d.warm), 0.9, mix(1, 0.6, d.warm), 0.28 + 0.24 * sin(beat * (d.n + 2) + d.w * 2));
    if (t > 0.95 && t < 3.7) for (const d of spray) {
      const u = t - d.at;
      if (u <= 0) continue;
      const h = 20 + d.up * u - 850 * u * u, r = d.r + d.out * u, vy = d.up - 1700 * u;
      if (h < 0) continue;
      const vx = d.out * cos(d.a);
      put(d.p, r * cos(d.a), h, r * sin(d.a), d.size, mix(0.55, 1, d.warm), mix(1, 0.75, d.warm), mix(1, 0.8, d.warm), smooth(0, 0.06, u) * smooth(0, 50, h), atan2(-vy, vx), 1 + min(2.4, hypot(vx, vy) / 420));
    }
    if (t > 2.3 && t < 8.9) for (const d of pollen) {
      const e = bloomIn(d.born, 1.6, t) * (1 - smooth(7 + d.s * 0.7, 8.1 + d.s * 0.7, t));
      const s = (d.s + (d.n * t) / 20) % 1, a = d.a + t * 0.3 + (1 - e) * 3, r = d.r * e;
      put(d.p, r * cos(a) + 18 * sin(beat * 3 + d.w), mix(dropHeight(max(t, 5)), 10 + 1010 * s, e), r * sin(a), d.size, 1, mix(0.62, 0.95, d.warm), mix(0.45, 0.8, d.warm), smooth(0, 0.15, e) * sin(Math.PI * s) * (0.65 + 0.35 * sin(beat * 9 + d.w)));
    }
    // sparks that trail the drop: under it while it rises, over it while it falls
    const speed = t < 1 ? t : -smooth(8.45, 9.1, t) * (1 - smooth(9.3, 10, t));
    if (abs(speed) > 0.001 && t < 1.05 || t > 8.4) for (const d of tail) {
      const s = (d.s + (d.n * t) / 10) % 1, y = dropHeight(t) + (speed > 0 ? 1 : -1) * (60 + s * 420 * abs(speed));
      if (y < 0) continue;
      put(d.p, d.x * 62 * (1 - 0.55 * s) + 10 * sin(beat * 7 + d.w), y, 0, d.size, 0.75, 0.95, 1, abs(speed) * sin(Math.PI * s) * 0.9);
    }
    sparks.particleChildren = list; sparks.update();
  };

  // ---- shore: ferns that uncurl (MeshRope) and lily pads (PerspectiveMesh), with true mirror images
  const shore = new Container(), shoreMirror = new Container(), pads = new Container();
  const fibreTexture = art.fibre(), padTexture = art.pad();
  const SEGMENTS = 30;
  const colours = [0x4ff2d8, 0x6cb8ff, 0xb58cff, 0xff8cc8, 0xffc978];
  const ferns = [];
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, z = mix(-620, 210, (i + rnd() * 0.8) / 26);
    const x = side * (mix(330, 500, rnd()) / depth(z)) * (z < 0 ? mix(0.75, 1.02, rnd()) : 1.02);
    const colour = colours[(rnd() * 5) | 0];
    const make = (parent, up) => {
      const points = Array.from({ length: SEGMENTS }, () => new Point());
      const rope = still(new MeshRope({ texture: fibreTexture, points }));
      const bud = new Sprite({ texture: glowTexture, anchor: 0.5, blendMode: 'add', tint: colour });
      const core = new Sprite({ texture: glowTexture, anchor: 0.5, blendMode: 'add' });
      rope.tint = colour;
      parent.addChild(rope, bud, core);
      return { points, rope, bud, core, up };
    };
    ferns.push({ x, z, side, long: mix(250, 560, rnd()), w: rnd() * TAU, born: 2.5 + (1 - (z + 620) / 830) * 0.8 + rnd() * 0.5, home: 6.9 + rnd() * 0.5, both: [make(shore, 1), make(shoreMirror, -1)] });
  }
  const padList = Array.from({ length: 17 }, (_, i) => {
    const a = i * 2.4 + 0.3, r = 390 + 36 * ((i * 5) % 11), size = 52 + rnd() * 52;
    const mesh = still(new PerspectiveMesh({ texture: padTexture, verticesX: 10, verticesY: 10, x0: 0, y0: 0, x1: 1, y1: 0, x2: 1, y2: 1, x3: 0, y3: 1 }));
    pads.addChild(mesh);
    return { mesh, x: r * cos(a) * 0.95, z: r * sin(a) * 1.1 - 60, size, turn: rnd() * TAU, w: rnd() * TAU, born: 2.1 + r / 700, home: 7 + rnd() * 0.4 };
  });
  const drawShore = (t) => {
    const beat = (t / 10) * TAU;
    for (const f of ferns) {
      const e = bloomIn(f.born, 2.3, t) * (1 - smooth(f.home, f.home + 1.15, t));
      const k = depth(f.z), long = f.long * e;
      for (const m of f.both) {
        m.rope.visible = m.bud.visible = m.core.visible = e > 0.004;
        if (!m.rope.visible) continue;
        let x = width / 2 + f.x * k, y = HORIZON + CAMERA * k, angle = Math.PI / 2 + f.side * 0.12;
        const sway = 0.055 * sin(beat * 3 + f.w) + 0.03 * sin(beat * 5 + f.w * 2), step = (long * k) / SEGMENTS;
        const roll = mix(0.62, 0.17, bloomIn(f.born + 0.7, 2.4, t) * (1 - smooth(f.home - 0.1, f.home + 0.8, t)));
        for (let i = 0; i < SEGMENTS; i++) {
          const s = i / (SEGMENTS - 1);
          m.points[i].set(px(x), px(y));
          angle += (f.side * roll * s ** 2.6 + sway * s * 0.25) * 1.25;
          x += cos(angle) * step; y -= m.up * sin(angle) * step;
        }
        const pulse = 0.85 + 0.15 * sin(beat * 6 + f.w), fade = clamp(0.35 + (f.z + 650) / 700) * (m.up > 0 ? 1 : 0.6);
        m.rope.alpha = fade * smooth(0, 0.1, e);
        m.bud.position.set(px(x), px(y)); m.core.position.set(px(x), px(y));
        m.bud.scale.set(1.15 * k * e * pulse); m.core.scale.set(0.34 * k * e);
        m.bud.alpha = m.core.alpha = fade;
      }
    }
    for (const p of padList) {
      const e = bloomIn(p.born, 1.1, t) * (1 - smooth(p.home, p.home + 1, t));
      p.mesh.visible = e > 0.004;
      if (!p.mesh.visible) continue;
      const turn = p.turn + 0.2 * sin(beat + p.w), R = p.size * e * 1.41, pull = 0.55 + 0.45 * e, corner = [];
      for (let i = 0; i < 4; i++) {
        const a = turn + (i * Math.PI) / 2, z = min(p.z * pull + R * sin(a), 700), k = depth(z);
        corner.push(width / 2 + (p.x * pull + R * cos(a)) * k, HORIZON + (CAMERA - 3 * sin(beat * 4 + p.w)) * k);
      }
      p.mesh.setCorners(...corner.map(px));
      p.mesh.alpha = clamp(0.5 + (p.z + 500) / 700) * smooth(0, 0.2, e);
    }
  };

  // ---- passes: world, bloom, mirror, final picture
  const mirror = new Container();
  const flipped = new Sprite(worldRT);
  flipped.scale.y = -1; flipped.y = 2 * BASE;
  mirror.addChild(flipped, shoreMirror);
  const bloomSource = new Container();
  const small = new Sprite(worldRT);
  small.scale.set(0.25);
  small.filters = [new BlurFilter({ strength: 9, quality: 4, kernelSize: 9 })];
  bloomSource.addChild(small);
  const bloom = new Sprite(bloomRT);
  bloom.scale.set(4); bloom.blendMode = 'add'; bloom.alpha = 0.62;
  const stage = new Container();
  stage.addChild(water, pads, shore, new Sprite(worldRT), bloom);

  const draw = (t) => {
    const alive = smooth(1.4, 3.8, t) * (1 - smooth(7.2, 8.8, t));
    const h = dropHeight(t), y = BASE - h;
    const size = t < 5 ? 1 : smooth(7.5, 8.75, t);
    drop.visible = size > 0.002 && (t < 1.12 || t > 5);
    const speed = t < 2 ? t : smooth(8.4, 9, t) * (1 - smooth(9.05, 10, t)) * 0.75;
    const wobble = (0.035 * sin((t / 10) * TAU * 14) + 0.02 * sin((t / 10) * TAU * 9)) * (1 - speed * 0.6);
    drop.position.set(width / 2, y);
    drop.scale.set(116 * size);
    for (const [shader, name] of [[dropShader, 'drop'], [waterShader, 'water']]) {
      const u = shader.resources[name].uniforms;
      u.uTime = t; u.uWorld = alive;
    }
    const u = dropShader.resources.drop.uniforms;
    u.uTail = 0.1 + 0.85 * smooth(0, 1.1, speed); u.uWobble = wobble - 0.06 * speed;
    const flash = exp(-(((t - 8.55) / 0.35) ** 2));
    u.uFlash = flash * 1.2;
    u.uCut = t < 5 ? 0.5 + (BASE + 8 - y) / (116 * 4.8) : 2;
    const wet = t < 5 ? 1 - smooth(0.93, 1.1, t) : size;
    dropHalo.position.set(width / 2, y);
    dropHalo.scale.set((7 + 0.25 * sin((t / 10) * TAU * 6) + 3 * flash) * max(size, 0.01)); dropHalo.tint = 0x3fc4e8; dropHalo.alpha = 0.62 * wet;
    halo.position.set(width / 2, 600); halo.scale.set(10, 9); halo.tint = 0xa03c86; halo.alpha = 0.34 * alive;
    const burst = exp(-(((t - 1.08) / 0.16) ** 2));
    const warm = bloomIn(1.6, 1.6, t) * (1 - smooth(7.9, 8.8, t));
    heart.position.set(width / 2, px(BASE - mix(20, 105, warm))); heart.scale.set(fine(5.2 * warm + 7 * burst), fine(4.6 * warm + 4 * burst));
    heart.tint = burst > warm ? 0x8ff0ff : 0xffb45e; heart.alpha = fine(max(burst, warm * (0.5 + 0.06 * sin((t / 10) * TAU * 8))));

    drawFish(t); drawKoi(t); drawLotus(t); drawCrown(t); drawSparks(t); drawShore(t);
    renderer.render({ container: world, target: worldRT, clear: true, clearColor: [0, 0, 0, 0] });
    renderer.render({ container: bloomSource, target: bloomRT, clear: true, clearColor: [0, 0, 0, 0] });
    renderer.render({ container: mirror, target: mirrorRT, clear: true, clearColor: [0, 0, 0, 0] });
    renderer.render({ container: stage });
  };
  // Warm up: give every particle buffer its full size once, then compile and upload everything,
  // so that the first picture is made exactly like all later ones.
  fishBack.particleChildren = fishFront.particleChildren = fish.map((f) => f.p);
  sparks.particleChildren = [...spray, ...pollen, ...dust, ...tail].map((d) => d.p);
  for (const layer of [fishBack, fishFront, sparks]) layer.update();
  renderer.render({ container: world, target: worldRT, clear: true, clearColor: [0, 0, 0, 0] });
  for (const t of [0, 1.3, 3.5, 5, 8.6]) draw(t);
  renderer.gl.finish();
  return { canvas: renderer.canvas, draw };
}
