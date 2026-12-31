/** How close two things come in a film, measured on their real skins. */
import * as THREE from 'three';

const skins = (thing, most, only) => {
  const at = [];
  const p = new THREE.Vector3();
  thing.updateWorldMatrix(true, true);
  thing.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || (only && !only(o))) return;
    const pos = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / most));
    for (let i = 0; i < pos.count; i += step) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      at.push(p.x, p.y, p.z);
    }
  });
  return at;
};
/**
 * Least way from skin to skin. Two solid things can only sink into each other where their skins cross, and there this is as good as
 * nothing: everything well above the distance of the points (about a tenth) is real air.
 */
export function apart(a, b, { most = 700, only } = {}) {
  const [x, y] = [skins(a, most, only), skins(b, most, only)];
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < x.length; i += 3)
    for (let j = 0; j < y.length; j += 3) {
      const d = (x[i] - y[j]) ** 2 + (x[i + 1] - y[j + 1]) ** 2 + (x[i + 2] - y[j + 2]) ** 2;
      if (d < least) least = d;
    }
  return Math.sqrt(least);
}
