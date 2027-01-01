/** Many small mice in one go: fur, ears, eyes, feet and tails are instanced. They look along +z; one unit is M of the model. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { furry, wet } from '/domino/cat.js';
import { ball, std } from '/kit/solids.js';
import { clamp, v } from '/kit/studio.js';
import { SKIN } from './groom.js';

const near = (a, b, k) => clamp((k - a) / (b - a));
const GREY = new THREE.Color('#d2ccc8');
const DARK = new THREE.Color('#b9b1ae');
const PALE = new THREE.Color('#fffaf4');
/** Three kinds of mice: grey, brown and nearly white. */
const COATS = ['#b9b6c4', '#b9b6c4', '#a5a3b3', '#c69f7c', '#fbf3ea'].map(
  (c) => new THREE.Color(c),
);

/** One furry shape for everybody: the shells of all mice are instances of one mesh. */
function crowdFur(g, paint, many, opts) {
  const one = furry(g, paint, opts);
  const [skin, shells] = one.children;
  skin.material.color.copy(SKIN);
  const layers = shells.count;
  const old = shells.material.onBeforeCompile;
  shells.material.onBeforeCompile = (s) => {
    old(s);
    s.vertexShader = s.vertexShader.replace(
      'float(gl_InstanceID)',
      `float(gl_InstanceID % ${layers})`,
    );
  };
  shells.material.customProgramCacheKey = () => `crowd ${layers} ${opts.root}`;
  const body = new THREE.InstancedMesh(g, skin.material, many);
  const hair = new THREE.InstancedMesh(g, shells.material, many * layers);
  body.castShadow = body.receiveShadow = hair.receiveShadow = true;
  return {
    parts: [body, hair],
    tint(i, c) {
      body.setColorAt(i, c);
      for (let k = 0; k < layers; k++) hair.setColorAt(i * layers + k, c);
    },
    set(i, m) {
      body.setMatrixAt(i, m);
      for (let k = 0; k < layers; k++) hair.setMatrixAt(i * layers + k, m);
    },
  };
}
const solid = (g, material, many, shade = true) => {
  const o = new THREE.InstancedMesh(g, material, many);
  o.castShadow = o.receiveShadow = shade;
  return { parts: [o], set: (i, m) => o.setMatrixAt(i, m) };
};

export function crowd(many) {
  const trunk = mergeGeometries([
    ball(1, 0, 0.41, -0.06, 0.4, 0.37, 0.58, 30),
    // The head: a drop with its tip in front.
    (() => {
      const g = new THREE.SphereGeometry(1, 34, 26);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i);
        const slim = z > 0 ? 1 - 0.45 * z ** 1.6 : 1;
        p.setXYZ(
          i,
          p.getX(i) * 0.36 * slim,
          p.getY(i) * 0.33 * slim - 0.05 * Math.max(0, z),
          z * 0.47,
        );
      }
      g.computeVertexNormals();
      return g.translate(0, 0.45, 0.56);
    })(),
  ]);
  const fur = crowdFur(
    trunk,
    (p) =>
      GREY.clone()
        .lerp(DARK, near(0.55, 0.78, p.y) * 0.6)
        .lerp(PALE, Math.max(near(0.3, 0.12, p.y), near(0.86, 1, p.z) * 0.6)),
    many,
    { long: 0.05, dense: 62, layers: 9, root: 0.6, droop: 0.2 },
  );
  const shell = new THREE.SphereGeometry(1, 26, 18).scale(0.25, 0.25, 0.05);
  const inner = new THREE.SphereGeometry(1, 24, 16)
    .scale(0.185, 0.19, 0.035)
    .translate(0, -0.005, 0.03);
  const ears = solid(shell, std('#7d7780', { roughness: 0.9 }), many * 2);
  const pink = solid(inner, std('#f0a6a2', { roughness: 0.8 }), many * 2);
  const white = solid(
    new THREE.SphereGeometry(0.15, 26, 20),
    wet({ color: '#ffffff', roughness: 0.15 }),
    many * 2,
  );
  const pupil = solid(
    new THREE.SphereGeometry(0.1515, 24, 12, 0, Math.PI * 2, 0, 0.66).rotateX(Math.PI / 2),
    wet({ color: '#140f14', roughness: 0.1 }),
    many * 2,
    false,
  );
  const gleam = solid(
    new THREE.SphereGeometry(0.03, 10, 8).translate(0.045, 0.06, 0.132),
    new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    many * 2,
    false,
  );
  const nose = solid(
    new THREE.SphereGeometry(1, 16, 12).scale(0.062, 0.05, 0.05),
    std('#e8707a', { roughness: 0.3 }),
    many,
  );
  const foot = solid(
    new THREE.SphereGeometry(1, 16, 12).scale(0.1, 0.055, 0.165),
    std('#f0a6a2', { roughness: 0.7 }),
    many * 4,
  );
  const tail = solid(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        v(0, 0.26, -0.58),
        v(0.03, 0.2, -0.85),
        v(-0.05, 0.3, -1.15),
        v(0.04, 0.5, -1.35),
      ]),
      20,
      0.032,
      8,
    ),
    std('#dd9a98', { roughness: 0.7 }),
    many,
  );
  // A drop of cold sweat.
  const drop = solid(
    new THREE.SphereGeometry(0.075, 14, 12).scale(1, 1.25, 1),
    wet({ color: '#8fd4ff', roughness: 0.05 }),
    many * 2,
    false,
  );
  for (let i = 0; i < many; i++) fur.tint(i, COATS[(i * 7 + (i >> 2)) % COATS.length]);
  const all = new THREE.Group();
  const sets = [fur, ears, pink, white, pupil, gleam, nose, foot, tail, drop];
  for (const s of sets)
    for (const p of s.parts) {
      p.frustumCulled = false;
      all.add(p);
    }
  const [o, head, part] = [new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D()];
  o.add(head, part);
  const m = new THREE.Matrix4();
  const put = (set, i, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
    part.position.set(x, y, z);
    part.rotation.set(rx, ry, rz, 'YXZ');
    if (s.length) part.scale.set(...s);
    else part.scale.setScalar(s);
    part.updateMatrix();
    set.set(i, m.multiplyMatrices(o.matrix, part.matrix));
  };
  return {
    all,
    /** scale: size; stride: 0 to 1; run: 0 stands still, 1 gallops; fear: big eyes, pupils small; see: where the eyes look [x, y]; ears: 0 up, 1 laid back. */
    pose(
      i,
      {
        x,
        y = 0,
        z,
        turn = 0,
        scale = 1,
        stride = 0,
        run = 0,
        fear = 0,
        see = [0, 0],
        ears: down = 0,
        shake = 0,
        tip = 0,
        flat = 0,
        sweat = 0,
        clock = 0,
        happy = 0,
      },
    ) {
      const w = stride * Math.PI * 2;
      // Who tips over his nose stands on his front feet.
      // Neither his front feet nor his nose go into the stone.
      const high = Math.max(0.47 * Math.sin(tip), 1.12 * Math.sin(tip) - 0.3 * Math.cos(tip), 0);
      // He rolls around his middle and lies across on his back: belly and feet up, ears folded.
      const roll = 2.75 * flat;
      const across = turn - 0.95 * flat;
      const lift = 0.41 * (1 - Math.cos(roll)) + 0.14 * Math.sin(roll);
      const side = scale * 0.41 * Math.sin(roll);
      o.position.set(
        x + shake + side * Math.cos(across),
        y + scale * (high + lift),
        z - side * Math.sin(across),
      );
      o.rotation.set(tip, across, roll, 'YXZ');
      o.scale.setScalar(scale);
      o.updateMatrix();
      const hop = run * 0.03 * Math.sin(2 * w);
      put(fur, i, 0, hop - 0.03, 0, 0.03 * run * Math.sin(w));
      put(nose, i, 0, 0.4 + hop, 1.02);
      put(tail, i, 0, hop, 0, 0, 0.16 * run * Math.sin(w));
      for (const [n, k] of [-1, 1].entries()) {
        const j = 2 * i + n;
        const up = 1 - down;
        const at = [k * (0.27 + 0.1 * down), 0.5 + 0.32 * up + hop, 0.42 - 0.14 * down];
        const rot = [-0.1 - 1.25 * down, k * 0.3, -k * (0.35 + 0.5 * down)];
        put(ears, j, ...at, ...rot, 1 - 0.3 * down);
        put(pink, j, ...at, ...rot, 1 - 0.3 * down);
        const e = [k * 0.155, 0.59 + hop, 0.79];
        const big = (1 + 0.16 * fear) * (1 - 0.25 * happy);
        const damp = clamp(sweat * 2 - (n ? 0.6 : 0));
        const fall = (clock * 1.5 + i * 0.37 + (n ? 0.5 : 0)) % 1;
        put(
          drop,
          j,
          k * (0.3 + 0.07 * fall),
          0.8 - 0.42 * fall,
          0.66 + 0.06 * fall,
          0,
          0,
          0,
          damp > 0 ? damp * Math.min(1, fall * 5) * 1.15 : 0,
        );
        put(white, j, ...e, 0, 0, 0, big);
        // Small pupils are frightened ones: the cap gets narrow and is laid flat on the white again.
        const f = 1 - 0.36 * fear;
        const s = (1 - Math.sqrt(1 - f * f * 0.376)) / 0.21;
        const [high, side] = [see[1], k * 0.16 + see[0]];
        const out = (1 - s) * 0.1515 * big;
        put(
          pupil,
          j,
          e[0] + out * Math.sin(side) * Math.cos(high),
          e[1] + out * Math.sin(high),
          e[2] + out * Math.cos(side) * Math.cos(high),
          -high,
          side,
          0,
          [f * big, f * big, s * big],
        );
        put(gleam, j, ...e, 0, k * 0.1, 0, big);
      }
      for (const [n, [fx, fz, phase]] of [
        [-0.22, 0.42, 0],
        [0.22, 0.42, Math.PI],
        [-0.27, -0.36, Math.PI],
        [0.27, -0.36, 0],
      ].entries()) {
        const a = w + phase;
        put(
          foot,
          4 * i + n,
          fx,
          0.055 + 0.055 * flat + run * 0.17 * Math.max(0, Math.sin(a)),
          fz + run * 0.26 * Math.cos(a) + 0.05,
          run * 0.6 * Math.max(0, Math.sin(a)),
        );
      }
    },
    done() {
      for (const s of sets) for (const p of s.parts) p.instanceMatrix.needsUpdate = true;
    },
  };
}
