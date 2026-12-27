// What makes the cast of film 002 disturbing: needle teeth, eyes in wrong places, long tongues, necks and drool.
import * as THREE from 'three';
import { Eye, pin } from './critters.js';
import { flesh, smooth } from './sculpt.js';

const { sin, cos, PI, max } = Math;

/** Rows of needle teeth around the mouth of a face with its middle at `c`. set(k): 0 = gone, 1 = all out. */
export function fangs(figure, c) {
  const g = new THREE.ConeGeometry(0.019, 0.13, 14, 6);
  const p = g.attributes.position;
  // Bent inwards, like the teeth of a deep-sea fish.
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) / 0.13 + 0.5;
    p.setXYZ(i, p.getX(i), u * 0.13, p.getZ(i) - 0.035 * u * u);
  }
  g.computeVertexNormals();
  const skin = flesh({
    points: false,
    color: '#fff0c4',
    soft: '#ffb070',
    rough: 0.2,
    coat: 1,
    bump: 0.02,
  });
  const o = new THREE.Object3D();
  const rows = [
    ['nose', -0.185, PI, 1],
    ['jaw', -0.315, 0, 0.95],
  ].map(([bone, y, over, size]) => {
    const spots = [1, 0.66, 0.36].flatMap((r, row) =>
      Array.from({ length: 13 - row * 3 }, (_, i) => {
        const a = ((i / (12 - row * 3)) * 2 - 1) * 1.35;
        return [
          sin(a) * 0.17 * r,
          0.33 + cos(a) * 0.3 * r,
          a,
          size * (1 - row * 0.12),
          i + row * 7,
        ];
      }),
    );
    const mesh = new THREE.InstancedMesh(g, skin, spots.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    pin(figure, bone, mesh, [c[0], c[1] + y, c[2]]);
    return { mesh, spots, over };
  });
  const set = (k) => {
    for (const { mesh, spots, over } of rows) {
      mesh.visible = k > 0.01;
      if (!mesh.visible) continue;
      for (const [i, [x, z, a, size, n]] of spots.entries()) {
        o.position.set(x, 0, z);
        o.rotation.set(over, over ? -a : a, 0.12 * sin(n * 7), 'YXZ');
        const s = size * smooth(0, 0.6, k * 1.6 - ((n * 0.618) % 1));
        o.scale.set(max(0.001, s), max(0.001, s * (0.75 + 0.4 * ((n * 0.37) % 1))), max(0.001, s));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  set(0);
  return set;
}

/** Eyes that break through the skin. Each spot: [bone, middle of the body part, its radii, direction, size]. */
export function moreEyes(figure, spots, style) {
  const z = new THREE.Vector3(0, 0, 1);
  const eyes = spots.map(([bone, c, r, way, size], i) => {
    const d = new THREE.Vector3(...way).normalize();
    const at = [d.x * r[0], d.y * r[1], d.z * r[2]];
    const out = new THREE.Vector3(at[0] / r[0] ** 2, at[1] / r[1] ** 2, at[2] / r[2] ** 2);
    const eye = new Eye(
      figure,
      bone,
      at.map((v, k) => v * (1 + (0.3 * size) / r[k]) + c[k]),
      size,
      i % 2 ? 1 : -1,
      style,
    );
    eye.group.quaternion.setFromUnitVectors(z, out.normalize());
    return { eye, size };
  });
  /** k from 0 to 1: they open one after the other. All look where they want, or all at us. */
  return (k, t, { stare = 0, red = 1 } = {}) => {
    for (const [i, { eye, size }] of eyes.entries()) {
      const h = Math.min(1, max(0, k * (eyes.length + 1) - i));
      eye.group.visible = h > 0.01;
      const pop = h * (1 + 0.5 * sin(h * PI));
      eye.group.scale.setScalar(max(0.001, size * pop));
      const blink = sin(t * 2.1 + i * 2.4) > 0.94 ? 0.2 : 1;
      eye.set({
        open: 1.2 * blink,
        pupil: 0.24 + 0.1 * sin(t * 9 + i),
        look: [
          (1 - stare) * sin(t * (3 + (i % 3)) + i * 1.7),
          (1 - stare) * cos(t * (2.3 + (i % 4)) + i),
        ],
        red,
        size: 1.03,
      });
    }
  };
}

/** A living tube: tongue, neck or drool. set(way, thick) with way(u) = [x, y, z] in the world and u from 0 to 1. */
export class Worm {
  constructor(parent, material, rings = 56, sides = 18) {
    this.rings = rings;
    this.sides = sides;
    const g = new THREE.BufferGeometry();
    const count = (rings + 1) * (sides + 1);
    this.p = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    this.n = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    g.setAttribute('position', this.p);
    g.setAttribute('normal', this.n);
    const faces = [];
    for (let i = 0; i < rings; i++)
      for (let k = 0; k < sides; k++) {
        const a = i * (sides + 1) + k;
        const b = a + sides + 1;
        faces.push(a, a + 1, b, b, a + 1, b + 1);
      }
    g.setIndex(faces);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    parent.add(this.mesh);
  }

  set(way, thick) {
    this.mesh.visible = Boolean(way);
    if (!way) return;
    const v = (u) => new THREE.Vector3(...way(u));
    const side = new THREE.Vector3(1, 0.13, 0.07);
    const up = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const out = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i <= this.rings; i++) {
      const u = i / this.rings;
      const c = v(u);
      dir.subVectors(v(Math.min(1, u + 0.01)), v(max(0, u - 0.01))).normalize();
      // Carried along the tube, so that it never twists.
      side.addScaledVector(dir, -side.dot(dir)).normalize();
      up.crossVectors(dir, side);
      const r = thick(u);
      for (let k = 0; k <= this.sides; k++) {
        const a = (k / this.sides) * PI * 2;
        out.copy(side).multiplyScalar(cos(a)).addScaledVector(up, sin(a));
        this.p.setXYZ(n, c.x + out.x * r, c.y + out.y * r, c.z + out.z * r);
        this.n.setXYZ(n, out.x, out.y, out.z);
        n++;
      }
    }
    this.p.needsUpdate = this.n.needsUpdate = true;
  }
}

/** Clear slime. */
export const slime = () =>
  new THREE.MeshPhysicalMaterial({
    color: '#eaffc8',
    roughness: 0.04,
    clearcoat: 1,
    transparent: true,
    opacity: 0.55,
  });
