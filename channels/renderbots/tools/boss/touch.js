/** How close skin is to a cup: real points of the one against the real outline of the other. */
import * as THREE from 'three';

const STEP = 0.01;
const [a, b, c, p] = [0, 1, 2, 3].map(() => new THREE.Vector3());
/** The widest radius of a cup at every height, from all its triangles; a handle does not count. */
export function outline(cup) {
  const wide = [];
  cup.updateWorldMatrix(true, true);
  const back = cup.matrixWorld.clone().invert();
  const local = new THREE.Matrix4();
  cup.traverse((m) => {
    if (!m.isMesh || m.geometry.type === 'TorusGeometry') return;
    const at = m.geometry.attributes.position;
    const index = m.geometry.index;
    local.multiplyMatrices(back, m.matrixWorld);
    const n = index ? index.count : at.count;
    const corner = (i, to) =>
      to.fromBufferAttribute(at, index ? index.getX(i) : i).applyMatrix4(local);
    for (let i = 0; i < n; i += 3) {
      corner(i, a);
      corner(i + 1, b);
      corner(i + 2, c);
      for (const [from, to] of [
        [a, b],
        [b, c],
        [c, a],
      ])
        for (let k = 0; k <= 16; k++) {
          p.lerpVectors(from, to, k / 16);
          const row = Math.max(0, Math.floor(p.y / STEP));
          wide[row] = Math.max(wide[row] ?? 0, Math.hypot(p.x, p.z));
        }
    }
  });
  return Array.from(wide, (r) => r ?? 0);
}
/** The least air between the points of a thing and a cup, below 0 inside of it, and where. */
export function gap(thing, cup, wide) {
  const back = cup.matrixWorld.clone().invert();
  let least = [9];
  thing.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh) return;
    const at = m.geometry.attributes.position;
    const local = back.clone().multiply(m.matrixWorld);
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i).applyMatrix4(local);
      const r = Math.hypot(p.x, p.z);
      if (r > 0.6 || p.y < -0.3 || p.y > 0.8) continue;
      const row = Math.floor(p.y / STEP);
      const over = p.y < 0 ? -p.y : Math.max(0, p.y - wide.length * STEP);
      const out = r - wide[Math.min(wide.length - 1, Math.max(0, row))];
      // Inside, the shortest way out counts, also the one over the top.
      const d = over ? Math.hypot(Math.max(0, out), over) : Math.max(out, p.y - wide.length * STEP);
      if (d < least[0]) least = [d, p.x, p.y, p.z];
    }
  });
  return least.map((x) => Number(x.toFixed(3)));
}
