/** A cat that sleeps sitting up. One unit is its height without ears; it stands on y = 0 and looks along +z. */
import * as THREE from 'three';
import { furry, head, ORANGE, STRIPE, WHITE } from '/domino/cat.js';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const near = (a, b, k) => Math.min(1, Math.max(0, (k - a) / (b - a)));

/** Coats: what orange, its stripes and white turn into. */
export const COATS = [
  ['#e8862e', '#a8480f', '#fff3e2'],
  ['#8d949e', '#4d545f', '#f4f4f2'],
  ['#f0cf98', '#cf9a58', '#fffaf0'],
  ['#3a3a42', '#1d1d24', '#f7f3ec'],
  ['#c77a45', '#7a3d1c', '#ffe9cf'],
  ['#f3ece0', '#d9cbb6', '#ffffff'],
].map((c) => c.map((x) => new THREE.Color(x)));

/**
 * `fine`: how many times finer her hair is; a giant with the hair of a kitten looks like a toy. `rough`: a light one for the background.
 * `tail`: the side it lies on, -1 or 1; never the side she falls to.
 */
export function sleeper([base, stripe, white], fine = 1, rough = false, tail = -1) {
  const egg = (sx, sy, sz, n = 64) => {
    const m = Math.round(n * (rough ? 0.35 : 0.7));
    return new THREE.SphereGeometry(1, m, Math.round(m * 0.7)).scale(sx, sy, sz);
  };
  const all = new THREE.Group();
  const stripes = (p) =>
    base.clone().lerp(stripe, near(0.1, 0.7, Math.sin(p.y * 36 + Math.sin(p.x * 13) * 1.3)) * 0.8);
  const fur = { long: 0.035, dense: 165, layers: 16 };
  const add = (g, paint, x, y, z, more = fur) => {
    const m = furry(g, paint, {
      ...more,
      long: more.long / fine,
      dense: more.dense * fine,
      layers: rough ? 7 : more.layers,
    });
    m.position.set(x, y, z);
    all.add(m);
    return m;
  };
  add(
    egg(0.2, 0.36, 0.19, 80),
    (p) => stripes(p).lerp(white, near(0.05, 0.11, p.z) * (1 - near(0.06, 0.12, Math.abs(p.x)))),
    0,
    0.35,
    -0.02,
  );
  const short = { long: 0.014, dense: 330, layers: 12, root: 0.7 };
  for (const side of [-1, 1]) {
    add(egg(0.1, 0.15, 0.17), stripes, side * 0.135, 0.145, -0.02);
    add(egg(0.055, 0.042, 0.09, 36), () => white.clone(), side * 0.17, 0.042, 0.13, short);
    add(
      egg(0.056, 0.2, 0.06, 40),
      (p) => stripes(p).lerp(white, near(0.02, -0.06, p.y)),
      side * 0.068,
      0.2,
      0.125,
      { ...fur, long: 0.018, dense: 260 },
    );
    add(egg(0.06, 0.04, 0.075, 36), () => white.clone(), side * 0.068, 0.04, 0.17, short);
  }
  // The tail lies around the paws.
  const lies = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      v(tail * 0.12, 0.05, -0.16),
      v(tail * 0.31, 0.05, -0.08),
      v(tail * 0.32, 0.05, 0.13),
      v(tail * 0.17, 0.05, 0.27),
      v(tail * 0.02, 0.05, 0.28),
    ]),
    rough ? 20 : 44,
    0.042,
    rough ? 8 : 14,
  );
  add(
    lies,
    (p) =>
      stripes(v(0, tail * p.x + p.z, 0)).lerp(
        white,
        near(0.14, 0.08, tail * p.x) * near(0.1, 0.2, p.z),
      ),
    0,
    0,
    0,
    { ...fur, long: 0.03 },
  );
  add(egg(0.042, 0.042, 0.042, 32), () => white.clone(), tail * 0.02, 0.05, 0.28, {
    ...short,
    long: 0.02,
  });

  const { group: face, eyes } = head(fine, rough);
  face.scale.setScalar(7.2);
  const c = new THREE.Color();
  face.traverse((o) => {
    const at = o.geometry?.attributes.color;
    if (!at || o.isInstancedMesh) return;
    for (let i = 0; i < at.count; i++) {
      c.fromBufferAttribute(at, i);
      // Where between orange, stripe and white the point lies.
      const w = near(ORANGE.b, WHITE.b, c.b);
      const s = near(ORANGE.r, STRIPE.r, c.r) * (1 - w);
      c.copy(base)
        .lerp(stripe, s)
        .lerp(white, w)
        .toArray(at.array, i * 3);
    }
  });
  const skin = new THREE.MeshStandardMaterial({
    color: base.clone().lerp(stripe, 0.25),
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  // The lid reaches a good way below the middle, so that nothing shows above it when it is shut.
  const LID = Math.PI * 0.7;
  const line = new THREE.MeshStandardMaterial({ color: '#2a1a14', roughness: 0.6 });
  const [shells, smiles] = [[], []];
  const lids = eyes.map((eye) => {
    const lid = new THREE.Group();
    lid.add(
      new THREE.Mesh(new THREE.SphereGeometry(0.0121, 48, 20, 0, Math.PI * 2, 0, LID), skin),
      furry(
        new THREE.SphereGeometry(0.0121, rough ? 20 : 40, rough ? 9 : 18, 0, Math.PI * 2, 0, LID),
        () => base.clone().lerp(stripe, 0.12),
        { long: 0.0016 / fine, dense: 2300 * fine, layers: rough ? 4 : 8, droop: 0, root: 0.62 },
      ),
    );
    // The lashes: a dark arc along the edge of the lid.
    const edge = new THREE.Mesh(
      new THREE.TorusGeometry(0.0131 * Math.sin(LID), 0.00105, 10, 48, Math.PI),
      line,
    );
    edge.rotation.x = Math.PI / 2;
    edge.position.y = 0.0131 * Math.cos(LID);
    lid.add(edge);
    // Shut: the line of a sleeping eye, a little smile below the middle.
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.0129, 0.0013, 10, 40, Math.PI * 0.8),
      line,
    );
    smile.rotation.set(Math.PI / 2, 0, Math.PI * 0.1, 'XYZ');
    smile.position.y = -0.0028;
    smile.scale.set(1, 1.18, 1);
    const shell = new THREE.Group();
    shell.position.copy(eye.position);
    shell.rotation.copy(eye.rotation);
    shell.add(lid, smile);
    smiles.push(smile);
    face.add(shell);
    shells.push(shell);
    return lid;
  });
  const neck = new THREE.Group();
  neck.position.set(0, 0.66, 0.03);
  face.position.set(0, 0.1, 0.03);
  neck.add(face);
  all.add(neck);
  /** lid: 0 wide open, 1 shut. */
  const look = (lid) => {
    lids.forEach((l, i) => {
      l.rotation.x = -1.78 + 2.41 * lid;
      // Asleep the eye lies flat in the fur.
      eyes[i].scale.z = 0.8 - 0.12 * lid * lid;
      shells[i].scale.z = eyes[i].scale.z;
      smiles[i].visible = lid > 0.9;
    });
  };
  look(1);
  return { all, neck, look, eyes, shells };
}
