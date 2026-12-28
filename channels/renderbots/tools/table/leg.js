/** The cat's front leg: it starts inside the body, bends at the elbow and gets thinner down to the paw. */
import * as THREE from 'three';
import { furry, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { elbow, LOWER, near, thickness, UPPER } from './joint.mjs';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RINGS = 72;
const ROUND = 44;
/** `length`: 1 for the leg that strikes, less for the one the cat sits on. `sock`: where the white fur begins. */
export function foreleg(length = 1, sock = 0.66) {
  // A long leg gets more stripes, not wider ones.
  const stripes = Math.max(1, length * 0.7);
  const long = (UPPER + LOWER) * length;
  const count = (RINGS + 1) * (ROUND + 1);
  const rest = new Float32Array(count * 3);
  const coat = new Float32Array(count * 2);
  const index = [];
  for (let i = 0; i <= RINGS; i++)
    for (let j = 0; j <= ROUND; j++) {
      const k = i * (ROUND + 1) + j;
      const s = i / RINGS;
      const angle = (j / ROUND) * Math.PI * 2;
      const r = thickness(s);
      rest.set([r * Math.cos(angle), r * Math.sin(angle), s * long], k * 3);
      // Long hair at the shoulder like the body's, short hair at the paw. White hair is light down to its root.
      const white = near(sock, sock + 0.14, s);
      coat.set([1 - 0.62 * near(0.35, 0.85, s), 0.42 + 0.26 * white], k * 2);
      if (i < RINGS && j < ROUND)
        index.push(k, k + 1, k + ROUND + 1, k + 1, k + ROUND + 2, k + ROUND + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(rest.slice(), 3));
  geometry.setAttribute('rest', new THREE.BufferAttribute(rest, 3));
  geometry.setAttribute('coat', new THREE.BufferAttribute(coat, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const group = furry(
    geometry,
    (p) => {
      const s = p.z / long;
      const angle = Math.atan2(p.y, p.x);
      // No ring is straight and the sock has a ragged edge.
      const wave = 0.05 * Math.sin(angle * 2 + 0.7) + 0.025 * Math.sin(angle * 5);
      const line = near(0.25, 0.8, Math.sin((s + wave * 0.6) * 40 * stripes));
      return ORANGE.clone()
        .lerp(STRIPE, 0.8 * line * near(0.1, 0.25, s))
        .lerp(WHITE, near(sock, sock + 0.08, s + wave * 0.7));
    },
    { long: 0.07, dense: 92, layers: 20, bends: true },
  );
  const at = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const [p, along, before, side] = [v(), v(), v(), v()];
  const turn = new THREE.Quaternion();
  const step = new THREE.Quaternion();

  /** Puts the leg between two points of its parent; `bend` is the side the elbow goes to. */
  function reach(shoulder, wrist, bend) {
    const size = group.scale.x;
    const a = shoulder.clone().divideScalar(size);
    const c = wrist.clone().divideScalar(size);
    const joint = elbow(a, c, bend, length);
    // The curve passes close to the elbow without a kink.
    const b = joint.clone().multiplyScalar(1.5).addScaledVector(a, -0.25).addScaledVector(c, -0.25);
    for (let i = 0; i <= RINGS; i++) {
      const s = i / RINGS;
      p.set(0, 0, 0)
        .addScaledVector(a, (1 - s) ** 2)
        .addScaledVector(b, 2 * s * (1 - s))
        .addScaledVector(c, s * s);
      along
        .set(0, 0, 0)
        .addScaledVector(a, s - 1)
        .addScaledVector(b, 1 - 2 * s)
        .addScaledVector(c, s)
        .normalize();
      // Each ring turns only as far as the leg bends there, so the fur never twists.
      if (i === 0) turn.setFromUnitVectors(side.set(0, 0, 1), along);
      else turn.premultiply(step.setFromUnitVectors(before, along));
      before.copy(along);
      const r = thickness(s);
      for (let j = 0; j <= ROUND; j++) {
        const angle = (j / ROUND) * Math.PI * 2;
        const k = i * (ROUND + 1) + j;
        side.set(Math.cos(angle), Math.sin(angle), i === 0 ? -1 : 0).applyQuaternion(turn);
        at.setXYZ(k, p.x + side.x * r, p.y + side.y * r, p.z + side.z * r);
        normal.setXYZ(k, side.x, side.y, side.z);
      }
    }
    at.needsUpdate = normal.needsUpdate = true;
    return joint.multiplyScalar(size);
  }
  group.children[0].frustumCulled = false;
  return { group, reach };
}
