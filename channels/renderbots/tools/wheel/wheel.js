/** The hamster's wheel: its axle points along +z, at the origin. The inner radius is 1. */
import * as THREE from 'three';

export const DEEP = 0.72;
const plastic = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 0.7, ...more });

export function makeWheel() {
  const holder = new THREE.Group();
  const turning = new THREE.Group();
  const pink = plastic('#ff4f86');
  const white = plastic('#fff8ee');
  const add = (parent, geometry, material) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  for (const z of [-DEEP / 2, DEEP / 2])
    add(turning, new THREE.TorusGeometry(1.045, 0.045, 24, 160), pink).position.z = z;
  const RUNGS = 36;
  for (let i = 0; i < RUNGS; i++) {
    const a = (i / RUNGS) * Math.PI * 2;
    const rung = add(turning, new THREE.CapsuleGeometry(0.02, DEEP, 6, 14), white);
    rung.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0);
    rung.rotation.x = Math.PI / 2;
  }
  // Spokes only at the back: nothing stands between him and us.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const spoke = add(turning, new THREE.CapsuleGeometry(0.032, 1, 6, 16), pink);
    spoke.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, -DEEP / 2);
    spoke.rotation.z = a - Math.PI / 2;
  }
  const hub = add(turning, new THREE.CylinderGeometry(0.13, 0.13, 0.12, 48), white);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = -DEEP / 2;
  const foot = -1.24;
  for (const side of [-1, 1]) {
    const from = new THREE.Vector3(0, 0, -DEEP / 2 - 0.12);
    const to = new THREE.Vector3(side * 0.72, foot + 0.05, -DEEP / 2 - 0.12);
    const leg = add(holder, new THREE.CapsuleGeometry(0.05, from.distanceTo(to), 8, 20), white);
    leg.position.lerpVectors(from, to, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    const sole = add(holder, new THREE.CapsuleGeometry(0.055, 1.05, 8, 20), white);
    sole.rotation.x = Math.PI / 2;
    sole.position.set(side * 0.72, foot + 0.055, 0.02);
  }
  holder.add(turning);
  /** hot: 0 cold, 1 glows. `height` is the axle above the table. */
  const heat = (hot) => {
    for (const [m, k] of [
      [pink, 1.5],
      [white, 0.9],
    ]) {
      m.emissive.set('#ff7a1c');
      m.emissiveIntensity = hot * k;
    }
  };
  return { holder, turning, heat, height: -foot };
}
