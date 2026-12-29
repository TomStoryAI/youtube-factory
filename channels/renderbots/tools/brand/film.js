/** The faces of the channel, no film: 0 banner, 1 avatar, 2 thumbnail of the domino film. `render.mjs brand stills 0,1,2` */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeDominoes } from '/domino/stone.js';
import { lens, stage } from '/last/lens.js';
import { sittingCat } from '/table/cat.js';
import { WOOD } from '/table/things.js';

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
const CAT = 4;
const table = new THREE.Mesh(new RoundedBoxGeometry(60, 0.5, 14, 5, 0.12), WOOD());
table.position.set(0, -0.25, -2);
table.receiveShadow = true;
scene.add(table);
const cat = sittingCat();
cat.holder.scale.setScalar(CAT);
scene.add(cat.holder);
const row = new THREE.Group();
row.add(...makeDominoes(13));
scene.add(row);

/** [width, height, camera, look, sharp, opening, field of view, cat, dominoes, words] */
const SHOTS = [
  {
    size: [2560, 1440],
    // YouTube shows a computer only the middle strip, y 508 to 931: the ears have to be in it.
    from: v(-0.4, 6.75, 25),
    look: v(-0.4, 6.4, 0),
    open: 0.12,
    fov: 34,
    cat: { x: -5.6, at: [0.62, 0.62, 0.35], press: 0.2, look: [0.32, 0.02], lid: 0.12, tilt: 0.05 },
    row: { x: -2.5, z: 1.3, k: 55, leave: 10 },
  },
  {
    size: [1024, 1024],
    from: v(-1.3, 6.1, 13),
    look: v(-1.36, 5.95, -3),
    open: 0.12,
    fov: 25,
    cat: { x: 0, at: [0.3, 0.1, 0.2], press: 0, look: [0, 0.02], lid: 0.14, tilt: 0.07 },
  },
  {
    size: [1080, 1920],
    from: v(-1.0, 4.4, 20),
    look: v(-0.75, 5.2, -2),
    open: 0.16,
    fov: 36,
    cat: { x: -0.7, at: [0.16, 0.42, 0.75], press: 0.3, look: [0.18, -0.12], lid: 0, tilt: -0.05 },
    row: { x: -1.0, z: 3.0, k: 104, leave: 9 },
  },
];
const g2 = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
function words(g, text, x, y, big, colour, align = 'center') {
  g.font = `900 ${big}px "Arial Black", Arial`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = big * 0.18;
  g.strokeStyle = '#141a33';
  g.shadowColor = 'rgba(0,0,0,.4)';
  g.shadowBlur = big * 0.2;
  g.strokeText(text, x, y);
  g.shadowBlur = 0;
  g.fillStyle = colour;
  g.fillText(text, x, y);
}
window.still = (n) => {
  const s = SHOTS[n];
  const [W, H] = s.size;
  renderer.setSize(W, H, false);
  cat.holder.position.x = s.cat.x;
  cat.pose({ t: 0, bob: 0, ...s.cat });
  row.visible = !!s.row;
  if (s.row) {
    row.scale.setScalar(s.row.k);
    row.position.set(s.row.x, 0, s.row.z);
    row.children.forEach((m, i) => {
      m.visible = i < s.row.leave;
    });
  }
  const draw = lens({
    renderer,
    scene,
    W,
    H,
    SECONDS: 10,
    SAMPLES: 64,
    lights,
    place: () => ({
      from: s.from.clone(),
      look: s.look.clone(),
      focus: v(s.cat.x - 0.3, 5, -1.5),
      open: s.open,
      fov: s.fov,
    }),
  });
  draw(0);
  const [c, g] = g2(W, H);
  g.drawImage(renderer.domElement, 0, 0);
  if (n === 0) {
    words(g, 'CLANKER STUDIO', 1470, 690, 94, '#ffffff');
    words(g, 'AI builds it. The cat ruins it.', 1470, 790, 46, '#ffd23c');
  }
  if (n === 2) {
    words(g, 'ONE TAP', W / 2, 330, 150, '#ffffff');
    words(g, '29 DOMINOES', W / 2, 480, 122, '#ffd23c');
  }
  return c.toDataURL('image/jpeg', 0.94).split(',')[1];
};
window.seconds = 3;
window.ready = true;
