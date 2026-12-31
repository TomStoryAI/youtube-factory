/** Her eyelids: short fur and a dark line of lashes. A bare ball over the eye reads as an orange blob when she blinks. */
import * as THREE from 'three';
import { furry, ORANGE, STRIPE } from '/domino/cat.js';

const TAU = Math.PI * 2;
/** The shell reaches this far below its equator, so that nothing shows above it when it is shut. */
const MORE = 0.4;
/** How far the lid is turned, 0 wide open to 1 shut; it stops where one still sees the line of the lashes. */
export const turned = (shut) => Math.min(0.72, -1.15 + 2.5 * shut);

/** One lid over an eye of the head of /domino/cat.js. Set rotation.x with `turned`. */
export function lid(eye, { rough = false } = {}) {
  const [o, shell] = [new THREE.Group(), new THREE.Group()];
  const coat = ORANGE.clone().lerp(STRIPE, 0.16);
  const cap = (r, n) =>
    new THREE.SphereGeometry(r, n, Math.round(n * 0.45), 0, TAU, 0, Math.PI / 2 + MORE);
  shell.add(
    new THREE.Mesh(
      cap(0.0123, rough ? 28 : 48),
      new THREE.MeshStandardMaterial({ color: coat, roughness: 0.95, side: THREE.DoubleSide }),
    ),
    furry(cap(0.0123, rough ? 16 : 36), () => coat, {
      long: 0.0011,
      dense: rough ? 1500 : 2300,
      layers: rough ? 4 : 8,
      droop: 0,
      root: 0.66,
    }),
  );
  const lashes = new THREE.Mesh(
    new THREE.TorusGeometry(0.0132 * Math.cos(MORE), 0.0011, 10, 44, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#2a1a14', roughness: 0.6 }),
  );
  lashes.rotation.x = Math.PI / 2;
  lashes.position.y = -0.0132 * Math.sin(MORE);
  shell.add(lashes);
  shell.rotation.x = -MORE;
  o.add(shell);
  o.position.copy(eye.position);
  eye.parent.add(o);
  return o;
}
