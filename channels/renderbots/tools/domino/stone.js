/** Ivory dominoes with pips, each as big as its place in the chain. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { foot, height, THICK, WIDE } from './chain.mjs';
import { hash } from './city.js';

function pips(top, bottom, bump) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = bump ? '#fff' : '#fff8ea';
  g.fillRect(0, 0, 512, 1024);
  const spots = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  g.fillStyle = bump ? '#000' : '#16161a';
  g.fillRect(56, 502, 400, 20);
  [top, bottom].forEach((n, half) => {
    for (const s of spots[n]) {
      const [x, y] = [256 + ((s % 3) - 1) * 138, 256 + half * 512 + (Math.floor(s / 3) - 1) * 138];
      if (bump) {
        const r = g.createRadialGradient(x, y, 10, x, y, 56);
        r.addColorStop(0, '#000');
        r.addColorStop(0.75, '#333');
        r.addColorStop(1, '#fff');
        g.fillStyle = r;
      }
      g.beginPath();
      g.arc(x, y, bump ? 56 : 50, 0, 7);
      g.fill();
    }
  });
  const t = new THREE.CanvasTexture(c);
  if (!bump) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
const slab = new RoundedBoxGeometry(THICK, 1, WIDE, 5, 0.026).translate(-THICK / 2, 0.5, 0);
const ivory = { roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.12 };
const plain = new THREE.MeshPhysicalMaterial({ color: '#fff3dc', ...ivory });

export function makeDominoes(count) {
  const dominoes = [];
  for (let i = 1; i <= count; i++) {
    const n = [1 + Math.floor(hash(i, 2) * 6), 1 + Math.floor(hash(i, 8) * 6)];
    const face = new THREE.MeshPhysicalMaterial({
      map: pips(...n),
      bumpMap: pips(...n, true),
      bumpScale: 3,
      ...ivory,
    });
    const m = new THREE.Mesh(slab, [face, face, plain, plain, plain, plain]);
    m.castShadow = m.receiveShadow = true;
    m.position.x = foot(i);
    m.scale.setScalar(height(i));
    dominoes.push(m);
  }
  return dominoes;
}
