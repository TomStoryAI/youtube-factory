// Big party text in front of the camera. Every letter is its own card, so that words can dance and fall apart.
import * as THREE from 'three';
import { mix, rand, smooth, spring } from './kit.js';

const COLOURS = ['#ffffff', '#ffe600', '#ff2fa0', '#28f0ff', '#7dff2a'];
const FONT = '900 260px Impact, "Arial Black", sans-serif';
const letters = new Map();

function letter(sign) {
  if (letters.has(sign)) return letters.get(sign);
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 384;
  const pen = canvas.getContext('2d');
  pen.font = FONT;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  pen.lineWidth = 46;
  pen.strokeText(sign, 160, 200);
  pen.fillStyle = '#fff';
  pen.fillText(sign, 160, 200);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const made = { map, wide: pen.measureText(sign).width / 260 };
  letters.set(sign, made);
  return made;
}

/** Whole words that fly out of the middle towards us; amount from 0 to 1. */
export function flyingWords(camera, words) {
  if (typeof document === 'undefined') return () => {};
  const COUNT = 30;
  const group = new THREE.Group();
  group.position.z = -1;
  camera.add(group);
  const maps = words.map((word) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const pen = canvas.getContext('2d');
    pen.font = '900 190px Impact, "Arial Black", sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineJoin = 'round';
    pen.lineWidth = 34;
    pen.strokeText(word, 512, 134, 960);
    pen.fillStyle = '#fff';
    pen.fillText(word, 512, 134, 960);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  });
  const cards = Array.from({ length: COUNT }, (_, i) => {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 1),
      new THREE.MeshBasicMaterial({
        map: maps[i % maps.length],
        color: COLOURS[(i * 3) % COLOURS.length],
        transparent: true,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    );
    card.renderOrder = 900;
    group.add(card);
    return card;
  });
  return (b, amount) => {
    group.visible = amount > 0.01;
    if (!group.visible) return;
    group.scale.setScalar(2 * Math.tan((camera.fov * Math.PI) / 360));
    cards.forEach((card, i) => {
      const life = b * 0.45 + i / COUNT;
      const k = life % 1;
      const a = i * 2.39996 + Math.floor(life) * 1.7 + k * 0.9;
      const r = 0.12 + 0.62 * k * k;
      card.position.set(Math.cos(a) * r * 0.62, Math.sin(a) * r, 0);
      card.rotation.z = a * 0.5 + b * (i % 2 ? 0.6 : -0.6);
      card.scale.setScalar(0.012 + 0.075 * k * k);
      card.material.opacity = amount * smooth(0, 0.25, k);
    });
  };
}

/** Options: top = height of the first line, size = biggest letters, colours of the lines instead of dancing colours.
 * list: [[from beat, 'LINE ONE|LINE TWO', madness 0 to 1, low?], ...]; every text stays until the next one. */
export function labels(
  camera,
  list,
  { top = 0.345, size: big = 0.12, wide: room = 0.49, colours } = {},
) {
  // The collision test runs without a browser and needs no text.
  if (typeof document === 'undefined') return () => {};
  const plane = new THREE.PlaneGeometry(320 / 260, 384 / 260);
  const all = list.map(([from, text, mad, low], n) => {
    const group = new THREE.Group();
    group.position.z = -1;
    camera.add(group);
    const lines = text.split('|');
    const cards = lines.flatMap((line, row) => {
      const signs = [...line].map((sign) => (sign === ' ' ? { wide: 0.32 } : letter(sign)));
      const wide = signs.reduce((sum, sign) => sum + sign.wide + 0.05, 0);
      const size = Math.min(big, room / wide);
      let x = -wide / 2;
      return signs.flatMap((sign, i) => {
        const at = x + sign.wide / 2;
        x += sign.wide + 0.05;
        if (!sign.map) return [];
        const card = new THREE.Mesh(
          plane,
          new THREE.MeshBasicMaterial({
            map: sign.map,
            transparent: true,
            depthTest: false,
            depthWrite: false,
            fog: false,
          }),
        );
        card.renderOrder = 1000 + i;
        group.add(card);
        return [{ card, x: at * size, row, size, i }];
      });
    });
    const heights = lines.map((_, row) => cards.find((c) => c.row === row)?.size ?? 0);
    const rowY = (row) =>
      (low ? -0.165 : top) -
      heights.slice(0, row).reduce((s, h) => s + h * 1.12, 0) -
      heights[row] / 2;
    return { from, to: list[n + 1]?.[0] ?? Infinity, group, cards, mad, rowY };
  });
  return (b) => {
    const high = 2 * Math.tan((camera.fov * Math.PI) / 360);
    for (const { from, to, group, cards, mad, rowY } of all) {
      group.visible = b >= from && b < to;
      if (!group.visible) continue;
      const beat = Math.floor(b);
      const punch = Math.exp(-(b - beat) * 4);
      group.scale.setScalar(high);
      group.rotation.z = Math.sin(b * Math.PI) * 0.07 * mad;
      for (const { card, x, row, size, i } of cards) {
        const land = spring((b - from) * 2.2 - i * 0.09);
        const jump = Math.abs(Math.sin((b * 0.5 + i * 0.13) * Math.PI));
        card.position.set(
          x * (1 + 0.05 * punch * mad),
          rowY(row) + size * mad * (0.32 * jump - 0.16) + (1 - land) * 0.12,
          0,
        );
        card.rotation.z =
          mad * 0.24 * Math.sin(b * Math.PI + i * 1.9 + rand(i)) * smooth(0, 1, mad);
        const s = size * mix(1.7, 1, Math.min(1, land)) * (1 + 0.18 * mad * punch);
        card.scale.set(s, s * (1 + 0.2 * mad * punch), 1);
        card.material.color
          .set(
            colours && mad !== 0.45
              ? colours[row % colours.length]
              : COLOURS[mad < 0.2 ? 0 : (i + beat) % COLOURS.length],
          )
          .multiplyScalar(colours ? 1 : 1.5);
        card.material.opacity = Math.min(1, Math.max(0, land * 3));
      }
    }
  };
}
