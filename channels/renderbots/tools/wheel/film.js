/** Film 022: the cat, the hamster and his wheel. For now single looks: 0 the scene, 1 him from the front, 2 him from the side. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lens, stage } from '/last/lens.js';
import { sittingCat } from '/table/cat.js';
import { WOOD } from '/table/things.js';
import { makeHamster } from './hamster.js';
import { makeWheel } from './wheel.js';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = stage(64, 64);
const scene = new THREE.Scene();
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#41506e');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 5, 5, 4, '#fff0d8', 8],
    [7, 4, 4, 2, 6, '#cfe4ff', 5],
    [0, 9, 0, 6, 6, '#ffe9cf', 2.5],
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
  scene.environmentIntensity = 0.7;
}
{
  // The blue of the channel, lighter behind the cat.
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const f = g.createRadialGradient(256, 250, 20, 256, 256, 360);
  f.addColorStop(0, '#6fb0ff');
  f.addColorStop(0.5, '#3a7bf0');
  f.addColorStop(1, '#1d46a8');
  g.fillStyle = f;
  g.fillRect(0, 0, 512, 512);
  scene.background = new THREE.CanvasTexture(c);
  scene.background.colorSpace = THREE.SRGBColorSpace;
}
const key = new THREE.DirectionalLight('#ffe9c6', 2.5);
const cool = new THREE.DirectionalLight('#9fc0ff', 1.3);
for (const light of [key, cool]) {
  light.castShadow = true;
  light.shadow.mapSize.set(4096, 4096);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.03;
}
const lights = [
  { light: key, dir: v(-0.6, 0.8, 0.9), wide: 0.2, centre: v(0, 3, 0), reach: 14 },
  { light: cool, dir: v(0.9, 0.7, 0.1), wide: 0.5, centre: v(0, 3, 0), reach: 14 },
];
const [W, H] = [1080, 1920];
// Light that comes back from the table, otherwise chins turn grey.
scene.add(new THREE.HemisphereLight('#dfeaff', '#ffcf9f', 0.6));
const CAT = 5;
const table = new THREE.Mesh(new RoundedBoxGeometry(60, 0.5, 14, 5, 0.12), WOOD());
table.position.set(0, -0.25, -2);
table.receiveShadow = true;
const cat = sittingCat();
cat.holder.scale.setScalar(CAT);
cat.holder.position.set(0.9, 0, -2.2);
const WHEEL = 2.15;
const wheel = makeWheel();
wheel.holder.scale.setScalar(WHEEL);
wheel.holder.position.set(0.5, wheel.height * WHEEL, 2.1);
const hamster = makeHamster();
const SIZE = 2.08;
hamster.holder.scale.setScalar(SIZE);
hamster.holder.rotation.y = -Math.PI / 2;
hamster.holder.position.set(0.5, (wheel.height - 0.985) * WHEEL, 2.1);
scene.add(table, cat.holder, wheel.holder, hamster.holder);

const SHOTS = [
  {
    from: v(0.1, 4.6, 21),
    look: v(-0.05, 5.0, 0),
    focus: v(0, 3, 2.6),
    open: 0.12,
    fov: 33,
    ham: { stride: 0.1, run: 0.5, turn: [0.95, 0.08], tilt: 0.06 },
  },
  {
    from: v(0.3, 2.4, 13),
    look: v(0.3, 1.2, 2),
    focus: v(0.3, 2, 3),
    open: 0.05,
    fov: 26,
    ham: { turn: [0, 0.03], tilt: 0.08 },
    front: true,
  },
  {
    from: v(0.3, 2.6, 14),
    look: v(0.2, 2.3, 2),
    focus: v(0.3, 2, 2.8),
    open: 0.05,
    fov: 31,
    ham: { stride: 0.35, run: 1, turn: [0.5, 0.05] },
  },
];
window.still = (n) => {
  const s = SHOTS[n];
  renderer.setSize(W, H, false);
  cat.holder.visible = !s.front;
  wheel.holder.visible = !s.front;
  hamster.holder.rotation.y = s.front ? 0.25 : -Math.PI / 2;
  cat.pose({ at: [-0.61, 0.8, 0.86], press: 0.4, look: [0.16, -0.32], lid: 0.12, tilt: 0.05 });
  hamster.pose(s.ham);
  lens({
    renderer,
    scene,
    W,
    H,
    SECONDS: 10,
    SAMPLES: 48,
    lights,
    place: () => ({
      from: s.from.clone(),
      look: s.look.clone(),
      focus: s.focus,
      open: s.open,
      fov: s.fov,
    }),
  })(0);
  return renderer.domElement.toDataURL('image/jpeg', 0.94).split(',')[1];
};
window.seconds = 3;
window.ready = true;
