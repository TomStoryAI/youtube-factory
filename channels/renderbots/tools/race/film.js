// Draws a baked show, any picture at any time: 3D in Three.js, boards and names on a flat canvas above it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { recorder } from './encode.js';
import { flag } from './flags.js';
import { place } from './physics.mjs';

const FPS = 60;
const HALF = 8;
const INK = '#1B2140';
const CREAM = '#FBF5E6';
const LOOKS = [
  { sky: '#8CC7FA', wall: '#5aa7ec', bar: '#FF5447', pin: '#FBF5E6' },
  { sky: '#a5e3c8', wall: '#4fc59d', bar: '#3D80FF', pin: '#FBF5E6' },
  { sky: '#ffc9de', wall: '#f58ab5', bar: '#7a4be0', pin: '#FBF5E6' },
  { sky: '#ffe09a', wall: '#ffbe45', bar: '#24a884', pin: '#FBF5E6' },
  { sky: '#c9c3ff', wall: '#8f86ee', bar: '#FF8a2b', pin: '#FBF5E6' },
  { sky: '#2a3566', wall: '#1d2650', bar: '#FFB829', pin: '#FBF5E6' },
];

const show = await (await fetch('/show.json')).json();
const data = new Float32Array(await (await fetch('/show.bin')).arrayBuffer());
const [W, H] = show.size;
const tall = H > W;

const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
canvas.style.height = '100vh';
document.body.append(canvas);
const c = canvas.getContext('2d', { alpha: false });
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.8;
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const flags = show.teams.map((team) => flag(team.code));
const maxAniso = renderer.capabilities.getMaxAnisotropy();
const ball = new THREE.SphereGeometry(0.5, 40, 28);
{
  // The flag is laid on the marble from the front, so it stays readable while the marble rolls.
  const [p, uv] = [ball.attributes.position, ball.attributes.uv];
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
}
const skins = flags.map((image) => {
  const map = new THREE.CanvasTexture(image);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  return new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.5,
  });
});

/** One scene per round: the track is still, only motion parts, marbles, camera and light move. */
const stages = show.rounds.map((round, index) => {
  const look = round.look ?? LOOKS[round.keep === 1 && !tall ? 5 : index % 5];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(look.sky);
  scene.environment = env;
  scene.environmentIntensity = look.dark ? 0.12 : 0.55;
  const { track } = round;
  const deep = 8 - track.bottom;
  const paint = (color, o = {}) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.35,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      ...o,
    });
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(HALF * 2 + 1.2, deep + 1, 0.6),
    paint(look.wall, { roughness: 0.75, clearcoat: 0 }),
  );
  wall.position.set(0, 8 - deep / 2, -1.1);
  wall.receiveShadow = true;
  scene.add(wall);
  // Lines on the wall make the speed visible.
  const rungs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(HALF * 2, 0.07, 0.02),
    new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.13 }),
    Math.ceil(deep / 4),
  );
  const m = new THREE.Matrix4();
  for (let i = 0; i < rungs.count; i++)
    rungs.setMatrixAt(i, m.makeTranslation(0, 6 - i * 4, -0.78));
  scene.add(rungs);

  const paints = {
    bar: paint(look.bar),
    wall: paint(INK),
    pin: paint(look.pin),
    gate: paint('#FFB829'),
    spinner: paint('#FF5447'),
    slider: paint('#24C294', {
      clippingPlanes: [
        new THREE.Plane(new THREE.Vector3(1, 0, 0), HALF + 0.1),
        new THREE.Plane(new THREE.Vector3(-1, 0, 0), HALF + 0.1),
      ],
      clipShadows: true,
    }),
    bumper: paint('#FFB829', { emissive: '#ff8a00', emissiveIntensity: 0.25 }),
    hammer: paint('#2b2f45', { metalness: 0.6, roughness: 0.3 }),
  };
  if (look.bar === '#FF5447') paints.spinner = paint('#3D80FF');
  const moving = [];
  const pegs = new Map();
  for (const part of track.parts) {
    const length = Math.hypot(part.bx - part.ax, part.by - part.ay);
    const material = paints[part.kind] ?? paints.bar;
    if (length === 0 && !part.motion) {
      const key = `${part.kind}${part.r}`;
      if (!pegs.has(key)) pegs.set(key, { material, r: part.r, list: [] });
      pegs.get(key).list.push(part);
      continue;
    }
    const mesh = new THREE.Mesh(
      length
        ? new RoundedBoxGeometry(length + part.r * 2, part.r * 2, 1.5, 3, part.r * 0.95)
        : new THREE.CylinderGeometry(part.r, part.r, 1.5, 36).rotateX(Math.PI / 2),
      material,
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    put(mesh, part);
    scene.add(mesh);
    if (part.motion) moving.push([mesh, part]);
    if (
      part.kind === 'spinner' &&
      part ===
        track.parts.find((p) => p.motion?.cx === part.motion.cx && p.motion?.cy === part.motion.cy)
    ) {
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.7, 28).rotateX(Math.PI / 2),
        paints.gate,
      );
      hub.position.set(part.motion.cx, part.motion.cy, 0);
      hub.castShadow = true;
      scene.add(hub);
    }
  }
  const lit = [];
  for (const { material, r, list } of pegs.values()) {
    const mesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(r, r, 1.5, r > 0.5 ? 40 : 18).rotateX(Math.PI / 2),
      material,
      list.length,
    );
    list.forEach((part, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(part.ax, part.ay, 0));
      if (r > 0.5) lit.push(part);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  // Finish: chequered band on the wall.
  const check = document.createElement('canvas');
  check.width = 512;
  check.height = 64;
  const k = check.getContext('2d');
  for (let y = 0; y < 2; y++)
    for (let x = 0; x < 16; x++) {
      k.fillStyle = (x + y) % 2 ? '#fff' : '#111';
      k.fillRect(x * 32, y * 32, 32, 32);
    }
  const band = new THREE.CanvasTexture(check);
  band.colorSpace = THREE.SRGBColorSpace;
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF * 2, 2),
    new THREE.MeshStandardMaterial({ map: band, roughness: 0.7 }),
  );
  line.position.set(0, track.finish, -0.77);
  line.receiveShadow = true;
  scene.add(line);

  const marbles = round.starters.map((team) => {
    const mesh = new THREE.Mesh(ball, skins[team]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  });
  // Flash rings where a bumper was hit.
  const rings = Array.from({ length: 10 }, () => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.1, 10, 44),
      new THREE.MeshBasicMaterial({ color: '#fff', transparent: true }),
    );
    scene.add(ring);
    return ring;
  });
  const bumps = round.hits.filter((h) => h[4] === 'bumper');
  const sun = new THREE.DirectionalLight('#fff6e6', look.dark ? 0.12 : 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    top: 20,
    bottom: -20,
    near: 1,
    far: 60,
  });
  scene.add(sun, sun.target);
  // In the dark one lamp follows the front of the race.
  const lamp = look.dark ? new THREE.PointLight('#ffb066', 260, 17, 1.6) : null;
  if (lamp) scene.add(lamp);
  return {
    scene,
    round,
    moving,
    marbles,
    rings,
    bumps,
    lit,
    sun,
    look,
    lamp,
    sky: weather(scene, round),
  };
});

/** Snow, leaves and the rest: every flake's place is a formula of the time, so any picture can be drawn alone. */
function weather(scene, round) {
  const kind = {
    snow: { many: 130, size: 0.13, color: '#ffffff', fall: 3.2, sway: 0.7, round: true },
    hearts: { many: 46, size: 0.24, color: '#ff4f7d', fall: 1.6, sway: 0.9 },
    wind: { many: 60, size: 0.09, long: 14, color: '#ffffff', fall: 0.6, sway: 0.2, blow: 16 },
    rain: { many: 120, size: 0.05, tall: 11, color: '#4d8fe0', fall: 26, sway: 0 },
    petals: { many: 60, size: 0.2, color: '#ff7fb2', fall: 1.9, sway: 1.5 },
    sparks: { many: 46, size: 0.12, color: '#ffffff', fall: -1.4, sway: 0.6, round: true },
    leaves: { many: 60, size: 0.27, color: '#d9621e', fall: 2.4, sway: 1.9 },
    embers: { many: 60, size: 0.09, color: '#ff8a2b', fall: -2.2, sway: 0.8, round: true },
  }[round.weather];
  if (!kind) return null;
  const mesh = new THREE.InstancedMesh(
    kind.round ? new THREE.SphereGeometry(1, 10, 8) : new THREE.BoxGeometry(2, 2, 0.4),
    new THREE.MeshBasicMaterial({ color: kind.color, transparent: true, opacity: 0.8 }),
    kind.many,
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, kind, wind: round.wind };
}
const flake = new THREE.Object3D();
const wrap = (v, size) => ((v % size) + size) % size;
function blow({ mesh, kind, wind }, t, lookY) {
  for (let i = 0; i < kind.many; i++) {
    const [a, b, d] = [(i * 0.618034) % 1, (i * 0.377003) % 1, (i * 0.731059) % 1];
    // The wind on screen is the wind of the physics: it turns when the push turns.
    const drift = wind ? kind.blow * -Math.cos(t * 1.1) : 0;
    const x = wrap(a * 44 + drift + Math.sin(t * (0.8 + b) + i) * kind.sway, 44) - 22;
    const y = lookY + 16 - wrap(d * 32 + t * kind.fall * (0.7 + b * 0.6) + lookY, 32);
    const inside = Math.abs(x) < HALF + 0.6;
    flake.position.set(x, y, inside ? -0.55 : -1.5 + b * 4);
    flake.rotation.set(0, 0, kind.long || kind.tall ? 0 : t * (b - 0.5) * 3 + i);
    const s = kind.size * (0.7 + d * 0.6);
    flake.scale.set(s * (kind.long ?? 1), s * (kind.tall ?? 1), s);
    flake.updateMatrix();
    mesh.setMatrixAt(i, flake.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function put(mesh, part) {
  mesh.position.set((part.ax + part.bx) / 2, (part.ay + part.by) / 2, 0);
  mesh.rotation.z = Math.atan2(part.by - part.ay, part.bx - part.ax);
}

const eye = new THREE.PerspectiveCamera(30, W / H, 1, 200);
const far = tall ? 58 : 49;

function drawRace(stage, t, lookY, sway = 0, away = far) {
  const { round } = stage;
  const f = Math.max(0, Math.min(round.count - 1.001, t * FPS));
  const [f0, part] = [Math.floor(f), f % 1];
  const n = round.starters.length;
  const read = (i, j) => {
    const a = data[round.at.frames + (f0 * n + i) * 3 + j];
    return a + (data[round.at.frames + ((f0 + 1) * n + i) * 3 + j] - a) * part;
  };
  stage.marbles.forEach((mesh, i) => {
    mesh.position.set(read(i, 0), read(i, 1), 0);
    mesh.rotation.z = read(i, 2);
  });
  for (const [mesh, item] of stage.moving) {
    const now = place(item, t);
    mesh.visible = !!now;
    if (now) put(mesh, now);
  }
  stage.rings.forEach((ring) => {
    ring.visible = false;
  });
  let used = 0;
  for (const [at, x, y] of stage.bumps) {
    const age = t - at;
    if (age < 0 || age > 0.35 || used >= stage.rings.length) continue;
    const ring = stage.rings[used++];
    const home = stage.lit.reduce((a, b) =>
      Math.hypot(a.ax - x, a.ay - y) < Math.hypot(b.ax - x, b.ay - y) ? a : b,
    );
    ring.visible = true;
    ring.position.set(home.ax, home.ay, 0.8);
    ring.scale.setScalar(1 + age * 2.6);
    ring.material.opacity = 1 - age / 0.35;
  }
  eye.position.set(sway, lookY + 2.2 * (away / far), away);
  eye.lookAt(sway * 0.3, lookY, 0);
  stage.sun.position.set(-7, lookY + 15, 22);
  stage.sun.target.position.set(0, lookY, 0);
  if (stage.lamp) stage.lamp.position.set(0, lookY + 1, 6.5);
  if (stage.sky) blow(stage.sky, t, lookY);
  renderer.render(stage.scene, eye);
  c.drawImage(renderer.domElement, 0, 0);
}

const font = (size, weight = 900) =>
  `${weight} ${size}px "Rubik", "Arial Black", Arial, sans-serif`;
const ease = (x) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};
function box(x, y, w, h, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function text(value, x, y, size, color, align = 'left', weight = 900) {
  c.font = font(size, weight);
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(value, x, y);
}
function badge(team, x, y, r) {
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.clip();
  c.drawImage(flags[team], x - r, y - r, r * 2, r * 2);
  c.restore();
  c.strokeStyle = '#fff';
  c.lineWidth = Math.max(2, r * 0.12);
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.stroke();
}
function shrink(value, size, width) {
  c.font = font(size);
  const wide = c.measureText(value).width;
  return wide > width ? (size * width) / wide : size;
}

function ladder(round, t) {
  const f = Math.max(0, Math.min(round.count - 1, Math.round(t * FPS)));
  const n = round.starters.length;
  const row = Math.min(54, 936 / n);
  const [x, y, w] = [36, 540 - (n * row) / 2, 372];
  box(x - 12, y - 12, w + 24, n * row + 24, 22, 'rgba(27,33,64,.86)');
  const done = new Map(round.order.map((o) => [o.team, o.t]));
  round.starters.forEach((team, i) => {
    const place = data[round.at.rows + f * n + i];
    const top = y + place * row;
    const safe = Math.round(place) < round.keep;
    const at = done.get(team);
    const home = at !== undefined && at <= t;
    box(
      x,
      top + 2,
      w,
      row - 4,
      9,
      home ? '#24C294' : safe ? 'rgba(255,255,255,.13)' : 'rgba(255,84,71,.55)',
    );
    const size = Math.min(25, row * 0.62);
    text(String(Math.round(place) + 1), x + 38, top + row / 2 + 1, size, CREAM, 'right');
    badge(team, x + 66, top + row / 2, row * 0.38);
    text(show.teams[team].name, x + 94, top + row / 2 + 1, size, '#fff', 'left', 800);
    if (home) text(at.toFixed(2), x + w - 12, top + row / 2 + 1, size * 0.86, '#fff', 'right', 700);
  });
  if (round.keep < n) {
    c.fillStyle = '#FFB829';
    c.fillRect(x - 12, y + round.keep * row - 2, w + 24, 4);
  }
}

function map(round, t) {
  const f = Math.max(0, Math.min(round.count - 1, Math.round(t * FPS)));
  const n = round.starters.length;
  const [x, y, h] = [W - 78, 210, 660];
  box(x - 26, y - 34, 52, h + 68, 26, 'rgba(27,33,64,.86)');
  box(x - 3, y, 6, h, 3, 'rgba(255,255,255,.3)');
  box(x - 18, y + h - 3, 36, 6, 3, '#fff');
  for (let i = n - 1; i >= 0; i--) {
    const depth = data[round.at.frames + (f * n + i) * 3 + 1];
    const k = Math.max(0, Math.min(1, depth / round.track.finish));
    badge(round.starters[i], x, y + k * h, 13);
  }
  box(W - 330, 36, 294, 104, 22, 'rgba(27,33,64,.86)');
  if (show.year) months(show.rounds.indexOf(round));
  text(
    show.year
      ? round.name.toUpperCase()
      : `ROUND ${show.rounds.indexOf(round) + 1} OF ${show.rounds.length}`,
    W - 183,
    66,
    22,
    '#FFB829',
    'center',
  );
  text(`${Math.max(0, t - round.track.opens).toFixed(1)} s`, W - 183, 107, 42, '#fff', 'center');
}

/** The year as twelve boxes on top: what is done, what runs, what is still to come. */
function months(now) {
  const [w, x0] = [86, 1010 - 6 * 86];
  box(x0 - 10, 20, 12 * w + 20, 54, 18, 'rgba(27,33,64,.86)');
  show.rounds.forEach((r, i) => {
    if (i <= now) box(x0 + i * w + 3, 28, w - 6, 38, 10, i === now ? '#FFB829' : '#24C294');
    const color = i === now ? INK : i < now ? '#fff' : 'rgba(255,255,255,.55)';
    text(r.name.slice(0, 3).toUpperCase(), x0 + (i + 0.5) * w, 48, 24, color, 'center');
  });
}

/** Shorts: the flags in their order of the moment, the leader on the left. */
function podiumRow(round, t) {
  const f = Math.max(0, Math.min(round.count - 1, Math.round(t * FPS)));
  const n = round.starters.length;
  const step = 104;
  const left = W / 2 - ((n - 1) * step) / 2;
  box(left - 66, 214, (n - 1) * step + 132, 132, 66, 'rgba(27,33,64,.86)');
  text('1st', left, 372, 34, '#FFB829', 'center');
  round.starters.forEach((team, i) => {
    const place = data[round.at.rows + f * n + i];
    badge(team, left + place * step, 280, place < 0.5 ? 50 : 40);
  });
}

function call(round, t, y, width) {
  const line = round.lines.findLast((l) => l.t <= t && t < l.t + 3.4);
  if (!line) return;
  const age = t - line.t;
  const k = ease(age / 0.22) * ease((3.4 - age) / 0.25);
  const size = shrink(line.text, tall ? 60 : 50, width - 190);
  c.font = font(size);
  const w = c.measureText(line.text).width + 170;
  const x = tall ? W / 2 : 1010;
  c.save();
  c.globalAlpha = k;
  c.translate(x, y + (1 - k) * 40);
  box(-w / 2, -50, w, 100, 50, show.teams[line.team].color);
  box(-w / 2 + 5, -45, w - 10, 90, 45, INK);
  badge(line.team, -w / 2 + 58, 0, 34);
  text(line.text, 46, 3, size, '#fff', 'center');
  c.restore();
}

function count(t, opens) {
  const left = opens - t;
  if (left > 3 || left < -0.8) return;
  const word = left > 0 ? String(Math.ceil(left)) : 'GO!';
  const age = left > 0 ? 1 - (left % 1 || 1) : -left;
  c.save();
  c.translate(tall ? W / 2 : 1010, H * 0.6);
  c.scale(1.35 - ease(age * 4) * 0.35, 1.35 - ease(age * 4) * 0.35);
  c.globalAlpha = left > 0 ? 1 : 1 - ease(age * 1.5);
  c.lineJoin = 'round';
  c.lineWidth = 34;
  c.strokeStyle = INK;
  c.font = font(300);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.strokeText(word, 0, 0);
  text(word, 0, 0, 300, left > 0 ? '#fff' : '#FFB829', 'center');
  c.restore();
}

function lookAt(round, t) {
  const f = Math.max(0, Math.min(round.count - 1.001, t * FPS));
  const [a, b] = [data[round.at.camera + Math.floor(f)], data[round.at.camera + Math.floor(f) + 1]];
  return Math.abs(b - a) > 2 ? a : a + (b - a) * (f % 1);
}

function loud(value, x, y, size, color) {
  c.font = font(size);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.24;
  c.strokeStyle = INK;
  c.strokeText(value, x, y);
  text(value, x, y, size, color, 'center');
}

function paintRace(part, t) {
  const stage = stages[part.round];
  const { round } = stage;
  drawRace(stage, t, lookAt(round, t));
  if (tall) {
    if (t < round.track.opens + 1.6)
      loud(show.hook, W / 2, 330, shrink(show.hook, 118, 900), '#fff');
    else podiumRow(round, t);
    count(t, round.track.opens);
    call(round, t, 1400, 900);
    const over = t - (round.order[0].t + 1.1);
    if (over > 0) {
      c.globalAlpha = ease(over / 0.3);
      loud(show.end, W / 2, 1540, shrink(show.end, 60, 900), '#FFB829');
      c.globalAlpha = 1;
    }
    return;
  }
  ladder(round, t);
  map(round, t);
  count(t, round.track.opens);
  call(round, t, 985, 1080);
}

function paintIntro(part, t) {
  // From the finish back up to the start, over the whole track.
  const stage = stages[part.round];
  const { round } = stage;
  const k = ease(t / (part.seconds - 0.5));
  const from = round.track.finish + 6;
  if (part.round === 0 || show.year) {
    // Close to the marbles first, then the whole width of the track.
    const back = ease((t - 0.8) / (part.seconds - 1.2));
    drawRace(stage, 0, 0.2 - 4.2 * back, 3 * (1 - back) * Math.cos(t), 19 + (far - 19) * back);
  } else drawRace(stage, 0, from + (-4 - from) * k, Math.sin(k * Math.PI) * 3);
  const last = part.round === show.rounds.length - 1;
  const n = round.starters.length;
  // No fade at the very start: the first picture is the hook.
  const pop = (part.round === 0 ? 1 : ease(t / 0.3)) * ease((part.seconds - t) / 0.35);
  c.save();
  c.globalAlpha = pop;
  if (part.round === 0) {
    const [a, b, d] = show.title ?? [`${n} COUNTRIES`, 'ONLY 1 SURVIVES', 'Pick yours now'];
    if (show.year && t > 3.2) {
      loud(round.name.toUpperCase(), W / 2, 640, 210, '#fff');
      loud(round.rule, W / 2, 830, 92, '#FFB829');
    } else {
      loud(a, W / 2, 680, 160, '#fff');
      loud(b, W / 2, 850, shrink(b, 124, 1700), '#FFB829');
      if (t > 1.8) loud(d, W / 2, 985, 70, '#fff');
    }
  } else if (show.year) {
    loud(round.name.toUpperCase(), W / 2, 400, 210, '#fff');
    loud(round.rule, W / 2, 590, shrink(round.rule, 92, 1700), '#FFB829');
    if (!last)
      loud(
        n - round.keep > 1 ? `The last ${n - round.keep} are out.` : 'The last one is out.',
        W / 2,
        730,
        64,
        '#fff',
      );
  } else {
    loud(last ? 'LAST ROUND' : `ROUND ${part.round + 1}`, W / 2, 370, 96, '#FFB829');
    loud(round.name.toUpperCase(), W / 2, 530, 160, '#fff');
    loud(
      last ? `${n} left. 1 cup.` : `${n} start. The last ${n - round.keep} are out.`,
      W / 2,
      700,
      70,
      '#fff',
    );
  }
  c.restore();
}

function tile(team, x, y, size, out, k) {
  c.save();
  c.globalAlpha = k;
  c.translate(x, y + (1 - k) * 30);
  if (out) c.filter = 'grayscale(.75)';
  badge(team, 0, 0, size);
  c.filter = 'none';
  if (out) {
    c.strokeStyle = '#FF5447';
    c.lineWidth = size * 0.2;
    c.beginPath();
    c.moveTo(-size * 0.6, -size * 0.6);
    c.lineTo(size * 0.6, size * 0.6);
    c.moveTo(size * 0.6, -size * 0.6);
    c.lineTo(-size * 0.6, size * 0.6);
    c.stroke();
  }
  const name = show.teams[team].name;
  text(name, 0, size + 28, shrink(name, 27, size * 2.7), '#fff', 'center', 800);
  c.restore();
}

/** The year has no time for a long board: who is out, how many are left, on. */
function paintOut(round, t) {
  c.globalAlpha = ease(t / 0.2) * 0.72;
  c.fillStyle = INK;
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;
  const n = round.out.length;
  text(`${round.name.toUpperCase()} TAKES`, W / 2, 190, 84, '#fff', 'center');
  round.out.forEach((team, i) => {
    const k = ease((t - 0.15 - i * 0.2) / 0.22);
    tile(team, W / 2 + (i - (n - 1) / 2) * 460, 470, 160, true, k);
  });
  if (t > 1) loud(`${round.through.length} LEFT`, W / 2, 860, 150, '#24C294');
}

function paintBoard(part, t) {
  const stage = stages[part.round];
  const { round } = stage;
  drawRace(stage, round.seconds, lookAt(round, round.seconds));
  if (show.year) {
    paintOut(round, t);
    return;
  }
  c.globalAlpha = ease(t / 0.3) * 0.88;
  c.fillStyle = INK;
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;
  const n = round.out.length;
  text('OUT', W / 2, 96, 92, '#FF5447', 'center');
  round.out.forEach((team, i) => {
    tile(team, W / 2 + (i - (n - 1) / 2) * 250, 250, 78, true, ease((t - 0.25 - i * 0.22) / 0.25));
  });
  if (t < 1.5) return;
  text(`${round.through.length} GO ON`, W / 2, 480, 74, '#24C294', 'center');
  const cols = Math.min(10, round.through.length);
  round.through.forEach((team, i) => {
    const rowSize = Math.min(cols, round.through.length - Math.floor(i / cols) * cols);
    const x = W / 2 + ((i % cols) - (rowSize - 1) / 2) * 172;
    tile(team, x, 640 + Math.floor(i / cols) * 200, 56, false, ease((t - 1.6 - i * 0.05) / 0.2));
  });
}

function paintPodium(part, t) {
  const stage = stages[part.round];
  const { round } = stage;
  drawRace(stage, round.seconds, lookAt(round, round.seconds));
  c.globalAlpha = ease(t / 0.4) * 0.9;
  c.fillStyle = INK;
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;
  const places = round.order.map((o) => o.team);
  const winner = places[0];
  for (let i = 0; i < 110; i++) {
    // Confetti, the same in every rendering.
    const [a, b, d] = [(i * 0.618) % 1, (i * 0.377) % 1, (i * 0.731) % 1];
    const y = ((t * (170 + b * 190) + d * 1300) % 1300) - 100;
    c.save();
    c.translate(a * W + Math.sin(t * 2 + i) * 26, y);
    c.rotate(t * 3 + i);
    c.fillStyle = ['#FF5447', '#FFB829', '#24C294', '#3D80FF', show.teams[winner].color][i % 5];
    c.fillRect(-9, -5, 18, 10);
    c.restore();
  }
  text(show.champion ?? 'CHAMPION', W / 2, 110, 84, '#FFB829', 'center');
  const k = ease(t / 0.5);
  badge(winner, W / 2, 340, Math.max(0, 150 * k + Math.sin(t * 3) * 4));
  text(show.teams[winner].name.toUpperCase(), W / 2, 570, 110, '#fff', 'center');
  places.slice(1, 4).forEach((team, i) => {
    tile(
      team,
      W / 2 + (i - (Math.min(3, places.length - 1) - 1) / 2) * 260,
      725,
      58,
      false,
      ease((t - 1.2 - i * 0.3) / 0.3),
    );
    if (t > 1.2 + i * 0.3)
      text(['2nd', '3rd', '4th'][i], W / 2 + (i - 1) * 260 - 104, 725, 32, '#FFB829', 'center');
  });
  if (t > 3)
    text(
      show.ask ?? 'Who takes the next cup? Write your country below.',
      W / 2,
      930,
      52,
      '#fff',
      'center',
    );
  text(
    'Simulated physics. Nobody picks the winner.',
    W / 2,
    1010,
    30,
    'rgba(255,255,255,.65)',
    'center',
    700,
  );
}

const PAINT = { race: paintRace, intro: paintIntro, board: paintBoard, podium: paintPodium };
function picture(t) {
  const part = show.parts.findLast((p) => p.start <= t + 1e-6) ?? show.parts[0];
  PAINT[part.kind](part, t - part.start + part.from);
}

window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
};

/** The preview picture: the marbles at the gate, close, with four words. */
window.thumbnail = () => {
  if (show.year) {
    // Four months side by side: the promise is that every one is another world.
    const strips = [0, 3, 8, 9].map((i) => {
      const t = stages[i].round.track.opens + 3.4;
      drawRace(stages[i], t, lookAt(stages[i].round, t) + 1, 0, 25);
      const copy = document.createElement('canvas');
      [copy.width, copy.height] = [W / 4, H];
      copy.getContext('2d').drawImage(canvas, -W * 0.375, 0);
      return copy;
    });
    strips.forEach((strip, i) => {
      c.drawImage(strip, (i * W) / 4, 0);
      if (i) box((i * W) / 4 - 6, 0, 12, H, 0, '#fff');
    });
  } else drawRace(stages[0], 0, 0.9, -1.2, 17.5);
  const [a, b] = show.preview ?? [`${show.teams.length} COUNTRIES`, '1 SURVIVES'];
  loud(a, W / 2, 760, shrink(a, 190, 1700), '#fff');
  loud(b, W / 2, 960, shrink(b, 190, 1760), '#FFB829');
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};

recorder(canvas, picture);
window.seconds = show.seconds;
if (new URLSearchParams(location.search).has('play')) {
  const start = performance.now();
  const loop = () => {
    picture(((performance.now() - start) / 1000) % show.seconds);
    requestAnimationFrame(loop);
  };
  loop();
}
window.ready = true;
