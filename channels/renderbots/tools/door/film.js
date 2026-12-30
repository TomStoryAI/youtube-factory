import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { doorCat } from './cat.js';
import { DOOR, HOLE, pose, SECONDS, smooth, WORDS } from './model.mjs';
import { act, FILM, ring, words } from './show.mjs';
import { view } from './view.mjs';

const [W, H] = [1080, 1920];
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { opening = 'a' } = await (await fetch('/show.json')).json();
/** The later drafts are close: a face fills the picture and nothing stands behind the words. */
const full = opening === 'full';
const near = full || 'def'.includes(opening);
const long = full ? FILM : SECONDS;
const renderer = stage(W, H);
const scene = new THREE.Scene();
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#8b97a6');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 5, 5, 3, '#fff0d8', 7],
    [7, 3, 6, 2, 6, '#dcecff', 4],
    [0, 9, 0, 6, 6, '#eef4ff', 2],
  ]) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
  scene.environmentIntensity = 0.5;
}
const std = (color, roughness = 0.7, more = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
  return o;
};
function painted(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

let narrow = () => {};
// The wall: one doorway, one hole.
const arch = (path, grow = 0) => {
  const r = (DOOR.right - DOOR.left) / 2 + grow;
  const x = (DOOR.right + DOOR.left) / 2;
  path.moveTo(x - r, -0.01);
  path.lineTo(x - r, DOOR.high - r + grow);
  path.absarc(x, DOOR.high - r + grow, r, Math.PI, 0, true);
  path.lineTo(x + r, -0.01);
  path.closePath();
  return path;
};
{
  const round = (DOOR.right - DOOR.left) / 2;
  const wall = new THREE.Shape()
    .moveTo(-9, 0)
    .lineTo(DOOR.left, 0)
    .lineTo(DOOR.left, DOOR.high - round)
    .absarc((DOOR.left + DOOR.right) / 2, DOOR.high - round, round, Math.PI, 0, true)
    .lineTo(DOOR.right, 0)
    .lineTo(9, 0)
    .lineTo(9, 9)
    .lineTo(-9, 9)
    .closePath();
  wall.holes.push(new THREE.Path().absarc(0, HOLE.y, HOLE.r + 0.02, 0, 7));
  const g = new THREE.ExtrudeGeometry(wall, {
    depth: 0.18,
    bevelEnabled: false,
    curveSegments: 96,
  });
  mesh(g, std(near ? '#3f97dc' : '#6fb6ee', 0.85), 0, 0, -0.09);
  const wood = std('#fff6e4', 0.45);
  // A wide white collar on both sides: from far away it says how small the hole is.
  const collar = new THREE.LatheGeometry(
    [
      [HOLE.r + 0.01, -0.15],
      [HOLE.r + 0.01, 0.1],
      [HOLE.r + 0.025, 0.135],
      [HOLE.r + 0.06, 0.15],
      [0.4, 0.15],
      [0.435, 0.135],
      [0.45, 0.1],
      [0.45, 0],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    120,
  );
  // The ring closes: its inner edge moves, its outer edge stays.
  const at = collar.attributes.position;
  const old = at.array.slice();
  let now = HOLE.r;
  narrow = (r) => {
    if (r === now) return;
    now = r;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [old[3 * i], old[3 * i + 2]];
      const far = Math.hypot(x, z);
      const k = far > 0.39 ? 1 : (r + (far - HOLE.r) * (r < 0.1 ? 0.6 : 1)) / far;
      at.setXYZ(i, x * k, old[3 * i + 1], z * k);
    }
    at.needsUpdate = true;
  };
  for (const side of [1, -1])
    mesh(collar, std('#fff6e4', 0.45, { side: THREE.DoubleSide }), 0, HOLE.y, 0).rotation.x =
      (side * Math.PI) / 2;
  const trim = arch(new THREE.Shape(), 0.13);
  trim.holes.push(arch(new THREE.Path(), 0.0));
  mesh(
    new THREE.ExtrudeGeometry(trim, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      curveSegments: 64,
    }),
    wood,
    0,
    0,
    0.08,
  );
  for (const [from, to] of [
    [-9, DOOR.left - 0.15],
    [DOOR.right + 0.15, 9],
  ])
    mesh(new RoundedBoxGeometry(to - from, 0.2, 0.06, 3, 0.02), wood, (from + to) / 2, 0.1, 0.11);
}
// Boards in front, a sunny room behind.
{
  const boards = painted(2048, 2048, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = ['#d9a066', '#cf945a', '#dda870', '#d39a60'][i % 4];
      g.fillRect(i * 256, 0, 256, 2048);
      for (let j = 0; j < 26; j++) {
        g.strokeStyle = `rgba(120,70,30,${0.05 + 0.06 * ((j * 7) % 3)})`;
        g.lineWidth = 2 + (j % 3);
        const x = i * 256 + ((j * 67) % 250);
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 14, 600, x - 14, 1300, x, 2048);
        g.stroke();
      }
      g.fillStyle = 'rgba(80,40,15,.55)';
      g.fillRect(i * 256, 0, 5, 2048);
      g.fillRect(i * 256, (i * 733) % 2048, 256, 5);
    }
  });
  boards.wrapS = boards.wrapT = THREE.RepeatWrapping;
  boards.repeat.set(5, 5);
  const floor = mesh(
    new THREE.PlaneGeometry(20, 20),
    std('#ffffff', 0.5, { map: boards }),
    0,
    0,
    0,
  );
  floor.rotation.x = -Math.PI / 2;
  mesh(
    new THREE.PlaneGeometry(20, 9),
    std('#ffc94d', 0.9, { emissive: '#ffb52e', emissiveIntensity: 0.35 }),
    0,
    4.5,
    -4.4,
  );
  // A bowl and a cushion say that the way through the door is a good one.
  const rug = mesh(
    new THREE.CylinderGeometry(1.35, 1.35, 0.03, 80),
    std('#ff6b57', 0.95),
    0.1,
    0.015,
    -2.6,
  );
  rug.receiveShadow = true;
}
// The leaf stands open into the room behind, so that nobody can say it was shut.
{
  const wide = DOOR.right - DOOR.left - 0.06;
  const leaf = new THREE.Group();
  const paint = std('#ff5447', 0.4);
  const board = new THREE.Mesh(
    new RoundedBoxGeometry(wide, DOOR.high - 0.12, 0.08, 4, 0.03),
    paint,
  );
  board.position.set(-wide / 2, (DOOR.high - 0.1) / 2, 0);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 32, 24),
    std('#ffd23c', 0.25, { metalness: 0.6 }),
  );
  knob.position.set(-wide + 0.16, 1.05, 0.09);
  leaf.add(board, knob);
  leaf.position.set(DOOR.right - 0.03, 0, -0.15);
  leaf.rotation.y = -1.72;
  leaf.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  scene.add(leaf);
}
// The sign over the door: a word and an arrow down.
if (!near) {
  const sign = painted(768, 320, (g) => {
    g.fillStyle = '#24c294';
    g.fillRect(0, 0, 768, 320);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 16;
    g.strokeRect(18, 18, 732, 284);
    g.fillStyle = '#ffffff';
    g.font = '900 150px "Arial Black", Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('CATS', 300, 170);
    g.beginPath();
    g.moveTo(560, 150);
    g.lineTo(710, 150);
    g.lineTo(635, 255);
    g.closePath();
    g.fill();
    g.fillRect(610, 70, 50, 90);
  });
  const x = (DOOR.left + DOOR.right) / 2;
  const box = mesh(
    new RoundedBoxGeometry(1.1, 0.47, 0.07, 3, 0.02),
    std('#1c9c76', 0.5),
    x,
    DOOR.high + 0.44,
    0.14,
  );
  box.castShadow = true;
  const front = mesh(
    new THREE.PlaneGeometry(1.04, 0.42),
    std('#ffffff', 0.5, { map: sign }),
    x,
    DOOR.high + 0.44,
    0.178,
  );
  front.castShadow = false;
}

const cat = doorCat();
scene.add(cat.group);

const key = new THREE.DirectionalLight('#ffe9c8', 2.5);
const dome = new THREE.DirectionalLight('#c8dcff', 0.8);
for (const [light, size] of [
  [key, 2048],
  [dome, 1024],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = light === dome ? 0.06 : 0.02;
}
// The room behind has its own lamp; a wall would keep the sun out.
const lamp = new THREE.PointLight('#fff0d0', 34, 0, 2);
lamp.position.set(1.2, 3.6, -2.4);
scene.add(lamp);
const lights = [
  { light: key, dir: v(0.55, 0.95, 0.9), wide: 0.12, centre: v(0.3, 0.9, 0), reach: 5 },
  { light: dome, dir: v(-0.5, 1, 0.7), wide: 0.3, centre: v(0.3, 0.9, 0), reach: 5 },
];

function place(t) {
  if (full) {
    const s = ((t % FILM) + FILM) % FILM;
    cat.show(act(s), s);
    narrow(ring(s));
    const { from, look, focus, open } = view(s);
    return { from: v(...from), look: v(...look), focus: v(...focus), fov: 33, open };
  }
  cat.show(pose(opening, t), t);
  // Pictures for Wan come from a camera that does not move at all.
  const k = window.wordless ? 0 : smooth(0, 2.2, t);
  // One locked shot; it only leans in by the width of a paw.
  const close = {
    d: [v(2.05, 1.05, 4.7), v(0.13, 0.98, 0.3), v(0, 0.8, 0.5)],
    e: [v(5.0, 2.1, 5.2), v(-0.05, 1.16, 0.12), v(0, 0.9, 0.3)],
  }[opening === 'f' ? 'd' : opening];
  if (close) {
    const [from, look, focus] = close;
    return { from: from.lerp(look, 0.04 * k), look, focus, fov: 33, open: 0.045 };
  }
  const focus = v(0, 0.95, opening === 'c' ? 0.5 : 0.9);
  return {
    from: v(6.35, 2.6, 6.35).lerp(v(6.2, 2.55, 6.2), k),
    look: v(-0.03, 1.5, 0.03),
    focus,
    fov: 33,
    open: 0.035,
  };
}
const drawAll = lens({
  renderer,
  scene,
  W,
  H,
  SECONDS: long,
  SAMPLES: 24,
  lights,
  place,
  near: 0.5,
  far: 60,
  soft: 0.3,
});
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');
function picture(t) {
  drawAll(t);
  g.drawImage(renderer.domElement, 0, 0);
  const [one, two, since] = full ? words(t) : [...WORDS[opening], -9];
  // A new size jumps in; the first and the last picture stay calm.
  const age = t - since;
  const jump = since > 0 && age < 0.3 ? 1 + 0.22 * Math.sin((Math.PI * age) / 0.3) : 1;
  [one, two].forEach((word, i) => {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.font = '900 122px "Arial Black", Arial';
    g.translate(W / 2, 215 + 140 * i);
    const fit = Math.min(1, 990 / g.measureText(word).width);
    const size = fit * (i ? 1 : jump);
    g.scale(size, size);
    g.lineWidth = 21;
    g.strokeStyle = '#0d1330';
    g.strokeText(word, 0, 0);
    g.fillStyle = i ? '#ffffff' : '#ffd23c';
    g.fillText(word, 0, 0);
    g.restore();
  });
}
window.seconds = long;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
recorder(canvas, picture);
window.ready = true;
