/** Simple solid things and how they are put together. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.65, ...more });
export const mesh = (g, m) => {
  const o = new THREE.Mesh(g, typeof m === 'string' ? std(m) : m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const group = (...parts) => new THREE.Group().add(...parts.filter(Boolean));
export const at = (o, x = 0, y = 0, z = 0) => {
  o.position.set(x, y, z);
  return o;
};
export const box = (w, h, d, r, x = 0, y = 0, z = 0) =>
  new RoundedBoxGeometry(w, h, d, 4, r).translate(x, y, z);
export const pipe = (a, b, h, x = 0, y = 0, z = 0, n = 36) =>
  new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
export const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, n = 36) =>
  new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z);
export const cone = (r, h, x = 0, y = 0, z = 0, n = 32) =>
  new THREE.ConeGeometry(r, h, n).translate(x, y, z);
export const ring = (r, a, x = 0, y = 0, z = 0) =>
  new THREE.TorusGeometry(r, a, 14, 56).rotateX(Math.PI / 2).translate(x, y, z);
export const lathe = (list, n = 56) =>
  new THREE.LatheGeometry(
    list.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)),
    n,
  );
export const one = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
/** A picture painted by hand, for signs and patterns. */
export const paint = (w, h, draw, fine = 2) => {
  const c = document.createElement('canvas');
  c.width = w * fine;
  c.height = h * fine;
  const g = c.getContext('2d');
  g.scale(fine, fine);
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
};
