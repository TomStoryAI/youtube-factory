/** What every lit film needs: a stage with two lamps, a mirrored room, words on the picture and the hooks for render.mjs. */
import * as THREE from 'three';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';

export const [W, H] = [1080, 1920];
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** From one shot to another: { from, look, open, fov } with arrays or vectors. */
export const between = (a, b, k) => ({
  from: a.from.map((x, i) => lerp(x, b.from[i], k)),
  look: a.look.map((x, i) => lerp(x, b.look[i], k)),
  fov: lerp(a.fov, b.fov, k),
  open: lerp(a.open, b.open, k),
});

/** Big soft windows, seen only in what shines. */
export function room(renderer, { sky, soil, key = '#fff0dc', cool = '#dce8ff' }) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(sky);
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 5, 5, 4, key, 8],
    [7, 4, 4, 2, 6, cool, 5],
    [0, 9, 0, 6, 6, '#ffffff', 2.2],
    [0, -5, 2, 14, 14, soil, 0.7],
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
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
}

/** fine: 2 draws in 4K, but not for a preview. more: settings of the renderer. */
export function studio({ fine: wanted = 1, more } = {}) {
  const fine = window.draft ? 1 : wanted;
  if (fine > 1) window.fineFur = fine;
  const renderer = stage(W * fine, H * fine, more);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#ffe6c4', 2.4);
  const dome = new THREE.DirectionalLight('#c4d8ff', 0.9);
  for (const [light, size] of [
    [sun, 4096],
    [dome, 2048],
  ]) {
    light.castShadow = true;
    light.shadow.mapSize.set(size, size);
    light.shadow.bias = -0.0005;
    light.shadow.normalBias = 0.018;
  }
  return { renderer, scene, sun, dome, fine };
}

const FONT = '"Arial Black", Arial, sans-serif';
/** White letters with a dark edge; `pop` makes them jump for a moment. */
export function words(
  g,
  text,
  x,
  y,
  size,
  fill,
  { pop = 0, alpha = 1, turn = 0, wide = 1000 } = {},
) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px ${FONT}`;
  g.translate(x, y);
  g.rotate(turn);
  const fit = Math.min(1 + pop, wide / g.measureText(text).width);
  g.scale(fit, fit);
  g.lineWidth = size * 0.17;
  g.strokeStyle = '#1b1420';
  g.strokeText(text, 0, 0);
  g.fillStyle = fill;
  g.fillText(text, 0, 0);
  g.restore();
}
export const popped = (t, at) => (t < at ? 0 : 0.25 * Math.exp(-(t - at) * 11));

/** Turns a film on: `place(t)` moves everything and answers the camera, `over(g, t)` draws on the finished picture. */
export function show({
  studio: s,
  SECONDS,
  lights,
  place,
  over,
  cover = 0,
  samples = 16,
  ...rest
}) {
  const drawAll = lens({
    renderer: s.renderer,
    scene: s.scene,
    W: W * s.fine,
    H: H * s.fine,
    SECONDS,
    SAMPLES: samples,
    lights,
    place: (t) => {
      const c = place(t);
      const [from, look] = [c.from, c.look].map((p) => (p.isVector3 ? p : v(...p)));
      return { ...c, from, look, focus: c.focus ? v(...c.focus) : look };
    },
    ...rest,
  });
  const canvas = document.createElement('canvas');
  canvas.width = W * s.fine;
  canvas.height = H * s.fine;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  g.scale(s.fine, s.fine);
  const picture = (t) => {
    const t0 = drawAll(t);
    g.globalAlpha = 1;
    g.drawImage(s.renderer.domElement, 0, 0, W, H);
    over?.(g, t0);
  };
  window.seconds = SECONDS;
  window.piece = s.fine > 1 ? 120 : 240;
  window.still = (t) => {
    picture(t);
    return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
  };
  window.thumbnail = () => window.still(cover);
  recorder(canvas, picture);
  window.ready = true;
}
