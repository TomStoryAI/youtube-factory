// The cast of film 002. Every face is built from the same parts, so that one animal can turn into the next.
import * as THREE from 'three';
import { clamp, flesh, noise, rand, Sculpture, smooth } from './sculpt.js';

const add = (a, b) => a.map((x, i) => x + b[i]);
const both = (make) => [-1, 1].flatMap((s) => make(s, s < 0 ? 'L' : 'R'));

/** Puts a thing onto a bone; `at` is the place in the sculpted figure. */
export function pin(figure, bone, thing, at) {
  const home = figure.bone[bone].userData.at;
  thing.position.set(at[0] - home[0], at[1] - home[1], at[2] - home[2]);
  figure.bone[bone].add(thing);
  return thing;
}

function eyeMaterial(iris) {
  const m = new THREE.MeshPhysicalMaterial({
    roughness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  });
  const u = { iris: { value: new THREE.Color(iris) }, pupil: { value: 0.3 }, red: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vEye; uniform vec3 iris; uniform float pupil, red;',
      )
      .replace(
        '#include <color_fragment>',
        `vec3 e = normalize( vEye ); float r = acos( clamp( e.z, -1., 1. ) ) / .72; float a = atan( e.y, e.x );
        float fibre = sin( a * 43. + sin( a * 17. ) * 2. ) * .5 + sin( a * 91. + r * 9. ) * .3;
        vec3 white = mix( vec3( .93, .9, .87 ), vec3( .85, .5, .42 ), smoothstep( 1.1, 3.4, r ) * .6 );
        float vein = smoothstep( .93, 1., sin( a * 13. + sin( r * 7. + a * 3. ) * 1.6 ) ) * smoothstep( 1.15, 2.2, r );
        white = mix( white, vec3( .8, .05, .03 ), vein * red );
        vec3 colour = iris * ( .55 + .9 * smoothstep( .5, -1., e.y / max( .01, length( e.xy ) ) ) + fibre * .22 );
        colour += iris * 1.2 * exp( -pow( ( r - pupil - .1 ) * 9., 2. ) );
        colour *= 1. - .85 * smoothstep( .8, 1., r );
        colour = mix( vec3( .004 ), colour, smoothstep( pupil - .025, pupil + .025, r ) );
        diffuseColor.rgb = mix( colour, white, smoothstep( .97, 1.04, r ) );`,
      );
  };
  m.customProgramCacheKey = () => 'eye';
  return m;
}

/** Eye with lids. open 0 to 1.2, look [x, y], pupil 0.1 to 0.8, red 0 to 1, angry -1 to 1. */
export class Eye {
  constructor(figure, bone, at, r, side, { iris, lid }) {
    this.side = side;
    this.group = pin(figure, bone, new THREE.Group(), at);
    this.group.scale.setScalar(r);
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), eyeMaterial(iris));
    const half = new THREE.SphereGeometry(1.07, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    const skin = flesh({ points: false, color: lid, rough: 0.6, bump: 0.06 });
    this.upper = new THREE.Mesh(half, skin);
    this.lower = new THREE.Mesh(half, skin);
    const edge = new THREE.TorusGeometry(1.06, 0.045, 12, 64);
    const dark = new THREE.MeshStandardMaterial({ color: '#2a1410', roughness: 0.5 });
    for (const lidPart of [this.upper, this.lower]) {
      const ring = new THREE.Mesh(edge, lidPart === this.upper ? dark : skin);
      ring.rotation.x = Math.PI / 2;
      lidPart.add(ring);
    }
    skin.side = THREE.DoubleSide;
    this.group.add(this.ball, this.upper, this.lower);
    this.group.traverse((o) => {
      o.castShadow = o.receiveShadow = true;
    });
    this.set({});
  }

  set({ open = 0.85, look = [0, 0], pupil = 0.45, red = 0, angry = 0, size = 1 }) {
    this.ball.rotation.set(-look[1] * 0.5, look[0] * 0.55, 0);
    this.ball.material.userData.u.pupil.value = pupil;
    this.ball.material.userData.u.red.value = red;
    this.upper.rotation.set(0.35 - open * 1.3, 0, -this.side * angry * 0.5, 'ZXY');
    this.lower.rotation.set(Math.PI + 0.35 + open * 0.55, 0, 0);
    this.ball.scale.setScalar(size);
  }
}

const enamel = () =>
  flesh({ points: false, color: '#fff4d6', soft: '#ffb070', rough: 0.22, coat: 1, bump: 0.02 });

/** A rounded chisel tooth that hangs down from its root. */
function tooth(wide, long, deep) {
  const g = new THREE.SphereGeometry(1, 40, 32);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const f = (v, k) => Math.sign(v) * Math.abs(v) ** k;
    const [x, y, z] = [f(p.getX(i), 0.45), f(p.getY(i), 0.55), f(p.getZ(i), 0.6)];
    const s = 1 - 0.12 * y;
    p.setXYZ(i, x * wide * s, (y - 0.8) * long, z * deep * (0.75 + 0.25 * y) - y * y * deep * 0.2);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, enamel());
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Hamster face around the point `c`. `skull` false leaves the head itself out. */
export function face(c, { skull = true } = {}) {
  const at = (...p) => add(c, p);
  const mouth = [
    { a: at(0, -0.245, 0.42), r: [0.2, 0.06, 0.36], k: 0.05, cut: true },
    { a: at(0, -0.23, 0.2), r: [0.19, 0.13, 0.2], k: 0.05, cut: true },
  ];
  const shapes = [
    ...(skull ? [{ a: at(0, 0, 0), r: [0.68, 0.56, 0.57], k: 0.35, bone: 'head' }] : []),
    { a: at(0, 0.02, 0.42), r: [0.24, 0.24, 0.2], k: 0.25, bone: 'head' },
    ...both((s, n) => [
      { a: at(s * 0.38, -0.2, 0.24), r: [0.3, 0.26, 0.27], k: 0.16, bone: `cheek${n}` },
      { a: at(s * 0.085, -0.12, 0.6), r: [0.125, 0.105, 0.11], k: 0.07, bone: 'nose' },
      {
        a: at(s * 0.45, 0.5, -0.05),
        r: [0.21, 0.22, 0.075],
        turn: [-0.2, s * 0.3, -s * 0.4],
        k: 0.08,
        bone: `ear${n}`,
      },
    ]),
    { a: at(0, -0.36, 0.4), r: [0.2, 0.12, 0.23], k: 0.12, bone: 'jaw' },
    ...both((s) => [
      {
        a: at(s * 0.47, 0.53, 0.035),
        r: [0.14, 0.15, 0.07],
        turn: [-0.2, s * 0.3, -s * 0.4],
        k: 0.05,
        cut: true,
      },
      { a: at(s * 0.255, 0.1, 0.45), r: [0.17, 0.18, 0.17], k: 0.07, cut: true },
    ]),
    ...mouth,
    { a: at(0, -0.035, 0.705), r: [0.062, 0.046, 0.045], k: 0.025, bone: 'nose' },
  ];
  const bones = {
    jaw: ['head', at(0, -0.22, 0.12)],
    nose: ['head', at(0, -0.1, 0.45)],
    ...Object.fromEntries(
      both((s, n) => [
        [`cheek${n}`, ['head', at(s * 0.3, -0.18, 0.15)]],
        [`ear${n}`, ['head', at(s * 0.4, 0.33, -0.05)]],
      ]),
    ),
  };
  const rig = (x, y, z, w) => {
    const [px, py, pz] = [x - c[0], y - c[1], z - c[2]];
    const near = smooth(0.05, 0.3, pz) * (1 - smooth(0.24, 0.46, Math.abs(px)));
    if (near <= 0 || py > 0 || py < -0.75) return w;
    const low = 1 - smooth(-0.265, -0.225, py);
    const chin = near * low * smooth(-0.62, -0.44, py);
    const out = {};
    for (const [name, v] of Object.entries(w)) out[name] = v * (1 - chin);
    out.jaw = low > 0 ? (out.jaw ?? 0) + chin : 0;
    return out;
  };
  /** What a point of the face is made of: { inside, ear, nose, eye, near }. */
  const part = (x, y, z) => {
    const [px, py, pz] = [x - c[0], y - c[1], z - c[2]];
    const ax = Math.abs(px);
    const inMouth = mouth.some((m) => {
      const q = [0, 1, 2].map((k) => (([x, y, z][k] - m.a[k]) / (m.r[k] + 0.012)) ** 2);
      return q[0] + q[1] + q[2] < 1;
    });
    return {
      inside: inMouth && pz < 0.7,
      ear:
        py > 0.4 &&
        Math.hypot((ax - 0.45) / 0.24, (py - 0.52) / 0.25) < 1 &&
        Math.abs(pz + 0.05) < 0.17,
      earIn:
        py > 0.36 &&
        ax > 0.27 &&
        Math.hypot((ax - 0.47) / 0.17, (py - 0.53) / 0.18) < 1 &&
        pz > -0.045 - 0.2 * (py - 0.53) - 0.3 * (ax - 0.47),
      nose: Math.hypot(px / 0.075, (py + 0.03) / 0.055, (pz - 0.72) / 0.07) < 1,
      eye: Math.hypot(ax - 0.255, py - 0.1, pz - 0.45),
      muzzle: Math.hypot(px, py + 0.13, pz - 0.6),
      px,
      py,
      pz,
      ax,
    };
  };
  const furnish = (figure, { iris = '#5a2a0c', lid = '#c9793a', teeth = 1 } = {}) => {
    figure.eyes = both((s) => [
      new Eye(figure, 'head', at(s * 0.255, 0.1, 0.43), 0.185, s, { iris, lid }),
    ]);
    figure.teeth = both((s) => {
      const top = pin(
        figure,
        'nose',
        tooth(0.05 * teeth, 0.105 * teeth, 0.03),
        at(s * 0.052 * teeth, -0.2, 0.6),
      );
      const low = pin(
        figure,
        'jaw',
        tooth(0.036 * teeth, 0.06 * teeth, 0.024),
        at(s * 0.038 * teeth, -0.3, 0.55),
      );
      low.rotation.z = Math.PI;
      return [top, low];
    });
    const tongue = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      flesh({ points: false, color: '#c8324a', rough: 0.7, coat: 0.15, bump: 0.2 }),
    );
    tongue.scale.set(0.12, 0.035, 0.24);
    tongue.receiveShadow = true;
    figure.tongue = pin(figure, 'jaw', tongue, at(0, -0.285, 0.32));
    // Whiskers: thin bent wires.
    const wire = new THREE.MeshStandardMaterial({ color: '#fff6ea', roughness: 0.4 });
    figure.whiskers = both((s) =>
      [0, 1, 2, 3].map((i) => {
        const line = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(s * 0.24, 0.05 - i * 0.03, 0.09),
          new THREE.Vector3(s * (0.52 - i * 0.03), 0.09 - i * 0.075, 0.0),
        );
        const w = new THREE.Mesh(new THREE.TubeGeometry(line, 16, 0.0032, 6), wire);
        return pin(figure, 'nose', w, at(s * 0.15, -0.1 - i * 0.022, 0.62));
      }),
    );
  };
  return { shapes, bones, rig, part, furnish };
}

/** Colours of the hamster: gold above, cream below, a dark line on the back. */
export function hamsterColor(x, y, z, low, high, n) {
  const cream = clamp(smooth(low, high, y + (noise(x * 5, y * 5, z * 5) - 0.5) * 0.12 - z * 0.25));
  const line = Math.exp(-((x / 0.07) ** 2)) * smooth(0.1, -0.2, z) * cream;
  const c = new THREE.Color('#fff1dc').lerp(new THREE.Color('#e08a30'), cream);
  if (n) c.lerp(new THREE.Color('#b8601c'), smooth(0.2, 0.9, n[1]) * cream * 0.35);
  return c.lerp(new THREE.Color('#4a2410'), line * 0.75);
}

const PINK = '#f0a08c';

const paws = (at, bone, s) => [
  { a: at, r: [0.085, 0.07, 0.085], k: 0.05, bone },
  ...[-1, 0, 1].map((i) => ({
    a: add(at, [i * 0.045, -0.005, 0.05]),
    b: add(at, [i * 0.07 - s * 0.01, -0.03, 0.125]),
    ra: 0.03,
    rb: 0.022,
    k: 0.022,
    bone,
  })),
];
const foot = (at, bone, s) => [
  { a: at, r: [0.13, 0.07, 0.2], turn: [0, s * 0.25, 0], k: 0.08, bone },
  ...[-1.5, -0.5, 0.5, 1.5].map((i) => ({
    a: add(at, [i * 0.055 + s * 0.03, 0, 0.13]),
    b: add(at, [i * 0.07 + s * 0.05, -0.015, 0.24 - Math.abs(i) * 0.02]),
    ra: 0.038,
    rb: 0.03,
    k: 0.025,
    bone,
  })),
];

const HEAD = [0, 1.42, 0.1];
export function hamsterPlan() {
  const f = face(HEAD);
  const hands = both((s) => [[s * 0.24, 0.79, 0.88]]);
  return {
    name: 'hamster',
    box: [
      [-1.0, -0.02, -0.95],
      [1.0, 2.25, 1.0],
    ],
    step: 0.0145,
    hairs: 260000,
    shapes: [
      { a: [0, 0.7, 0], r: [0.78, 0.7, 0.7], k: 0.3, bone: 'body' },
      { a: [0, 0.55, 0.16], r: [0.66, 0.52, 0.62], k: 0.3, bone: 'body' },
      ...both((s, n) => [
        { a: [s * 0.5, 0.32, 0.12], r: [0.32, 0.32, 0.4], k: 0.15, bone: 'body' },
        {
          a: [s * 0.55, 1.0, 0.32],
          b: [s * 0.52, 0.8, 0.62],
          ra: 0.15,
          rb: 0.115,
          k: 0.1,
          bone: `arm${n}`,
        },
        {
          a: [s * 0.52, 0.8, 0.62],
          b: [s * 0.27, 0.79, 0.85],
          ra: 0.115,
          rb: 0.062,
          k: 0.05,
          bone: `hand${n}`,
        },
        ...paws([s * 0.24, 0.79, 0.88], `hand${n}`, s),
        ...foot([s * 0.36, 0.075, 0.56], `foot${n}`, s),
      ]),
      { a: [0, 0.25, -0.68], b: [0, 0.3, -0.84], ra: 0.09, rb: 0.05, k: 0.08, bone: 'body' },
      ...f.shapes,
    ],
    bones: {
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.25, 0]],
      head: ['body', [0, 1.1, 0]],
      ...f.bones,
      ...Object.fromEntries(
        both((s, n) => [
          [`arm${n}`, ['body', [s * 0.55, 1.0, 0.32]]],
          [`hand${n}`, [`arm${n}`, [s * 0.52, 0.8, 0.62]]],
          [`foot${n}`, ['root', [s * 0.36, 0.1, 0.4]]],
        ]),
      ),
    },
    reach: 0.13,
    rig: f.rig,
    paint: (x, y, z, n) => {
      const p = f.part(x, y, z);
      if (p.inside)
        return { color: '#8a1c28', rough: 1, wet: 0, shade: clamp(0.1 + p.pz * 1.1, 0.03, 0.8) };
      if (p.nose) return { color: '#f07c84', rough: 0.3, wet: 0.7 };
      if (p.earIn) return { color: '#f2988c', rough: 0.55 };
      if (bare(x, y, z)) return { color: PINK, rough: 0.45, wet: 0.1 };
      return { color: hamsterColor(x, y, z, 0.75, 1.25, n), rough: 0.8, shade: 0.6 };
    },
    hair: (x, y, z, n) => {
      const p = f.part(x, y, z);
      if (p.inside || p.nose || bare(x, y, z) || p.eye < 0.19) return;
      if (p.earIn) return;
      const front = smooth(0.0, 0.5, p.pz) * smooth(-0.45, -0.1, p.py);
      const long =
        (p.ear ? 0.035 : 0.125 - 0.08 * front) *
        (0.45 + 0.55 * smooth(0.18, 0.34, p.eye)) *
        (0.35 + 0.65 * smooth(0.12, 0.3, p.muzzle));
      const way =
        front > 0.1 ? [p.px * 1.5, p.py + 0.1, -0.5] : [x * 0.2, -0.75, z < 0 ? -0.5 : 0.05];
      return {
        long,
        way,
        lift: 0.34,
        wild: p.ear ? 0.15 : 0.3,
        color: p.ear ? '#c06a2a' : hamsterColor(x, y, z, 0.75, 1.25, n),
        thick: 0.0034,
      };
    },
  };
  function bare(x, y, z) {
    if (y < 0.17 && z > 0.42) return true;
    return hands.some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 0.135);
  }
}
export function hamster(parent) {
  const figure = new Sculpture(parent, hamsterPlan());
  face(HEAD).furnish(figure);
  return figure;
}

// --- onion that turns into the honion ---------------------------------------------------------------------
const FACE = [0, 0.93, 0.24];
const onionSkin = (_x, y) => {
  const up = smooth(1.2, 1.75, y);
  const c = new THREE.Color('#d9822b').lerp(new THREE.Color('#f3bd62'), smooth(0.9, 0.3, y) * 0.7);
  return c
    .lerp(new THREE.Color('#8a5a24'), up * 0.7)
    .lerp(new THREE.Color('#e9d9a8'), smooth(0.17, 0.06, y));
};
/** Where the honion is hamster: the lower face and the sides; the top and the back stay onion. */
const furry = (x, y, z) => {
  const n = (noise(x * 4 + 5, y * 4, z * 4) - 0.5) * 0.3;
  return smooth(0.1, -0.12, Math.hypot(x * 0.82, (y - 0.78) * 0.95, z - 0.7) - 0.86 + n);
};

export function honionPlan() {
  const f = face(FACE, { skull: false });
  const hand = [0.86, 0.62, 0.42];
  const bare = (x, y, z) =>
    (y < 0.15 && z > 0.36) || Math.hypot(Math.abs(x) - hand[0], y - hand[1], z - hand[2]) < 0.135;
  return {
    name: 'honion',
    box: [
      [-1.1, -0.02, -0.9],
      [1.1, 2.15, 1.05],
    ],
    step: 0.0145,
    hairs: 210000,
    soft: '#ff8a3a',
    warp: (x, y, z) =>
      Math.cos(Math.atan2(z, x) * 9 + Math.sin(y * 3)) *
      0.011 *
      smooth(0.25, 0.6, Math.hypot(x, z)) *
      smooth(0.55, 0.2, z) *
      smooth(0.95, 0.8, Math.hypot(x, z)),
    shapes: [
      { a: [0, 0.8, 0], r: [0.82, 0.7, 0.8], k: 0.3, bone: 'body' },
      { a: [0, 1.25, 0], b: [0, 1.62, -0.02], ra: 0.42, rb: 0.13, k: 0.42, bone: 'top' },
      { a: [0, 1.62, -0.02], b: [0.03, 1.9, -0.04], ra: 0.13, rb: 0.075, k: 0.1, bone: 'top' },
      { a: [0, 0.12, 0], r: [0.22, 0.07, 0.22], k: 0.12, bone: 'body' },
      ...both((s, n) => [
        {
          a: [s * 0.68, 0.85, 0.12],
          b: [s * 0.86, 0.68, 0.24],
          ra: 0.12,
          rb: 0.09,
          k: 0.1,
          bone: `arm${n}`,
        },
        {
          a: [s * 0.86, 0.68, 0.24],
          b: [s * hand[0], hand[1], hand[2]],
          ra: 0.09,
          rb: 0.06,
          k: 0.05,
          bone: `hand${n}`,
        },
        ...paws([s * hand[0], hand[1], hand[2]], `hand${n}`, s),
        {
          a: [s * 0.3, 0.28, 0.2],
          b: [s * 0.33, 0.12, 0.36],
          ra: 0.16,
          rb: 0.1,
          k: 0.1,
          bone: `foot${n}`,
        },
        ...foot([s * 0.33, 0.075, 0.48], `foot${n}`, s),
      ]),
      ...f.shapes,
    ],
    bones: {
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.25, 0]],
      head: ['body', [0, 0.8, 0]],
      top: ['body', [0, 1.35, 0]],
      ...f.bones,
      ...Object.fromEntries(
        both((s, n) => [
          [`arm${n}`, ['body', [s * 0.66, 0.86, 0.12]]],
          [`hand${n}`, [`arm${n}`, [s * 0.86, 0.68, 0.24]]],
          [`foot${n}`, ['root', [s * 0.3, 0.2, 0.25]]],
        ]),
      ),
    },
    reach: 0.12,
    rig: f.rig,
    paint: (x, y, z, n) => {
      const p = f.part(x, y, z);
      const was = onionSkin(x, y);
      if (p.inside)
        return { color: '#8a1c28', rough: 1, wet: 0, shade: clamp(0.1 + p.pz * 1.1, 0.03, 0.8) };
      const more = { was, wasThin: smooth(1.95, 1.7, y), rough: 0.36, wet: 0.45 };
      // What stretches at the corners of the wide open mouth is as pale as the fur around it.
      if (p.pz > 0.05 && Math.hypot(p.px / 0.4, (p.py + 0.25) / 0.2) < 1)
        return { ...more, color: '#e6cdb4', rough: 0.6, wet: 0.1, thin: 0 };
      if (p.nose) return { ...more, color: '#f07c84', rough: 0.3, wet: 0.7, thin: 0 };
      if (p.earIn) return { ...more, color: '#f2988c', rough: 0.55, thin: 0 };
      if (bare(x, y, z)) return { ...more, color: PINK, wet: 0.25, thin: 0 };
      const fur = p.ear ? 1 : furry(x, y, z);
      const c = onionSkin(x, y).lerp(hamsterColor(x, y, z, 0.62, 0.95, n), fur);
      return { ...more, color: c, thin: more.wasThin * (1 - fur), wet: 0.45 * (1 - fur) };
    },
    hair: (x, y, z, n, i) => {
      if (y < 0.13 && Math.hypot(x, z) < 0.24)
        // little roots
        return rand(i * 4.1) > 0.35
          ? undefined
          : { long: 0.13, way: [x, -0.3, z], lift: 0.5, wild: 1, color: '#e8d7a8', thick: 0.006 };
      const p = f.part(x, y, z);
      if (p.inside || p.nose || p.earIn || bare(x, y, z) || p.eye < 0.19) return;
      const fur = p.ear ? 1 : furry(x, y, z);
      if (fur < 0.08 || rand(i * 6.1) > fur * 1.6) return;
      const front = smooth(0.0, 0.5, p.pz) * smooth(-0.45, -0.1, p.py);
      return {
        long:
          (p.ear ? 0.035 : (0.125 - 0.08 * front) * (0.4 + 0.6 * fur)) *
          (0.45 + 0.55 * smooth(0.18, 0.34, p.eye)) *
          (0.35 + 0.65 * smooth(0.12, 0.3, p.muzzle)),
        way: front > 0.1 ? [p.px * 1.5, p.py + 0.1, -0.5] : [x * 0.2, -0.75, z < 0 ? -0.5 : 0.05],
        lift: 0.34,
        wild: 0.35,
        when: 1,
        color: p.ear ? '#c06a2a' : hamsterColor(x, y, z, 0.62, 0.95, n),
        thick: 0.0034,
      };
    },
  };
}

/** Green shoots, one bent blade each. */
export const BITE = [0.6, 1.24, 0.25];
function shoots(figure, count) {
  const green = flesh({
    points: false,
    color: '#5fae2c',
    soft: '#a0ff30',
    rough: 0.35,
    coat: 0.6,
    bump: 0.05,
  });
  figure.shoots = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + 0.4;
    const long = 0.75 + 0.45 * rand(i * 3.7);
    const g = new THREE.CylinderGeometry(1, 1, 1, 20, 40, true);
    const p = g.attributes.position;
    const c = new THREE.Color();
    const colors = [];
    for (let k = 0; k < p.count; k++) {
      const u = p.getY(k) + 0.5;
      const w = 0.05 * (1 - u) ** 0.55 * (0.75 + 0.6 * smooth(0, 0.25, u)) + 0.001;
      const bend = u * u * (0.25 + 0.3 * rand(i * 9.1));
      p.setXYZ(k, p.getX(k) * w + bend * long, u * long * (1 - bend * 0.35), p.getZ(k) * w);
      c.set('#c9d98a').lerp(new THREE.Color('#2f7d12'), smooth(0.0, 0.22, u));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, green);
    m.rotation.y = a;
    m.castShadow = m.receiveShadow = true;
    const holder = pin(figure, 'top', new THREE.Group(), [
      0.03 + Math.cos(a) * 0.025,
      1.84,
      -0.04 - Math.sin(a) * 0.025,
    ]);
    holder.add(m);
    return holder;
  });
  green.vertexColors = true;
  green.color.set('#ffffff');
}

export function honion(parent) {
  const figure = new Sculpture(parent, honionPlan());
  face(FACE).furnish(figure, { iris: '#3f8a1c', lid: '#c8792c', teeth: 1.15 });
  shoots(figure, 6);
  figure.uniforms.edge.value = 0.5;
  // The wound: the inside of a ball, seen where a ball was bitten out of the onion. Layers like a cut onion.
  const flesh2 = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.5,
    clearcoat: 0.25,
    side: THREE.BackSide,
  });
  const wide = { value: 1 };
  flesh2.onBeforeCompile = (m) => {
    m.uniforms.open = wide;
    m.vertexShader = m.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position;');
    m.fragmentShader = m.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIn; uniform float open;')
      .replace(
        '#include <color_fragment>',
        `
      vec3 q = vec3( ${BITE.join(', ')} ) + vIn * open;
      vec3 o = ( q - vec3( 0., .8, 0. ) ) / vec3( .815, .72, .795 );
      float deep = length( o ); if ( deep > 1. && ( q.y < 1.2 || length( q.xz ) > .42 - ( q.y - 1.25 ) * .78 ) ) discard;
      float ring = fract( deep * 11. );
      diffuseColor.rgb = mix( vec3( .62, .66, .4 ), vec3( .2, .34, .06 ), smoothstep( .55, .95, ring ) ) * mix( .55, 1., smoothstep( 0., .3, ring ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .75, .35, .08 ), smoothstep( .955, .985, deep ) );`,
      );
  };
  figure.wound = pin(
    figure,
    'body',
    new THREE.Mesh(new THREE.SphereGeometry(0.4, 64, 48), flesh2),
    BITE,
  );
  figure.wound.receiveShadow = true;
  /** How much of the bite is open, 0 to 1. */
  figure.bitten = (k) => {
    figure.uniforms.bite.value.set(...BITE, 0.4 * k);
    figure.wound.visible = k > 0.01;
    figure.wound.scale.setScalar(Math.max(0.01, k));
    wide.value = k;
  };
  figure.bitten(0);
  /** 0 = onion, 1 = honion. The hamster comes out from the bite at the side of the head. */
  figure.become = (k, wobble = () => 0) => {
    const b = figure.bone;
    figure.uniforms.front.value.set(...BITE, k >= 1 ? 1e3 : k <= 0 ? -10 : k * 3);
    const grow = (from, to, small) => {
      const h = smooth(from, to, k);
      return small + (1 - small) * h + wobble(h) * Math.sin(h * Math.PI);
    };
    for (const n of ['L', 'R']) {
      b[`ear${n}`].scale.setScalar(grow(0.25, 0.6, 0.02));
      b[`cheek${n}`].scale.setScalar(grow(0.15, 0.55, 0.62));
    }
    b.nose.scale.set(grow(0.1, 0.5, 0.75), grow(0.1, 0.5, 0.75), grow(0.1, 0.5, 0.42));
    for (const w of figure.whiskers) w.scale.setScalar(Math.max(0.001, smooth(0.5, 0.9, k)));
    for (const [i, t] of figure.teeth.entries())
      t.scale.setScalar(i % 2 ? 1 : 0.45 + 0.75 * smooth(0.3, 0.7, k));
  };
  return figure;
}

// --- horse ------------------------------------------------------------------------------------------------
const H = [0, 3.02, 1.62];
export function horsePlan() {
  const at = (...p) => add(H, p);
  const inMouth = (x, y, z) =>
    Math.hypot(x / 0.19, (y - H[1] + 0.47) / 0.085, (z - H[2] - 0.6) / 0.44) < 1.04;
  const horn = (y) => y < 0.235;
  const bones = {
    root: [null, [0, 0, 0]],
    body: ['root', [0, 1.7, 0]],
    chest: ['body', [0, 1.8, 0.6]],
    neck: ['chest', [0, 2.0, 1.0]],
    head: ['neck', [0, 2.8, 1.45]],
    jaw: ['head', at(0, -0.3, 0.08)],
    tail: ['body', [0, 2.1, -1.35]],
    ...Object.fromEntries(
      both((s, n) => [
        [`ear${n}`, ['head', at(s * 0.17, 0.26, -0.08)]],
        [`fore${n}`, ['chest', [s * 0.3, 1.6, 0.8]]],
        [`shin${n}`, [`fore${n}`, [s * 0.32, 0.88, 0.86]]],
        [`hind${n}`, ['body', [s * 0.32, 1.65, -0.9]]],
        [`hock${n}`, [`hind${n}`, [s * 0.35, 0.82, -1.12]]],
      ]),
    ),
  };
  const coat = (x, y, z, n) => {
    const c = new THREE.Color('#8a4420').lerp(
      new THREE.Color('#b8652e'),
      noise(x * 2, y * 2, z * 2),
    );
    c.lerp(new THREE.Color('#4a2012'), smooth(0.9, 0.5, y) * 0.85);
    c.lerp(new THREE.Color('#d49a68'), smooth(0.2, -0.9, n[1]) * 0.5 * smooth(1, 1.4, y));
    const blaze =
      smooth(0.1, 0.055, Math.abs(x) + (noise(1, y * 6, z * 6) - 0.5) * 0.05) *
      smooth(1.6, 1.8, z) *
      smooth(0, 0.35, n[1]) *
      smooth(2.4, 2.5, y);
    c.lerp(new THREE.Color('#fff4e4'), blaze);
    c.lerp(
      new THREE.Color('#fff4e4'),
      smooth(0.52, 0.46, y + (noise(x * 9, 1, z * 9) - 0.5) * 0.1) * (z > 0 ? 1 : 0.0),
    );
    return c.lerp(
      new THREE.Color('#e8a898'),
      smooth(0.24, 0.1, Math.hypot(x, y - H[1] + 0.42, z - H[2] - 0.98)) * 0.75,
    );
  };
  const crest = (x, y, z) =>
    y > 2.2 && z > 0.72 && Math.abs(x) < 0.09 && z < 1.05 + (y - 2) * 0.62 && z < 1.75;
  const tail = (y, z) => z < -1.42 && y > 1.2;
  /** The honse: only under the honion the skin is onion, the rest stays a furry horse. */
  const onion = (x, y, z) =>
    smooth(0.85, 1.15, z + (noise(x * 3, y * 3, z * 3) - 0.5) * 0.3) * smooth(1.45, 1.8, y);
  return {
    name: 'horse',
    box: [
      [-0.85, -0.02, -1.85],
      [0.85, 3.72, 2.95],
    ],
    step: 0.0185,
    hairs: 330000,
    soft: '#ff6a3a',
    reach: 0.14,
    bones,
    shapes: [
      { a: [0, 1.72, 0], r: [0.56, 0.56, 1.0], k: 0.3, bone: 'body' },
      { a: [0, 1.82, -0.85], r: [0.56, 0.56, 0.6], k: 0.3, bone: 'body' },
      { a: [0, 1.8, 0.75], r: [0.53, 0.62, 0.56], k: 0.3, bone: 'chest' },
      { a: [0, 1.95, 0.95], b: [0, 2.78, 1.45], ra: 0.44, rb: 0.27, k: 0.25, bone: 'neck' },
      { a: [0, 2.1, -1.32], b: [0, 1.95, -1.55], ra: 0.1, rb: 0.09, k: 0.1, bone: 'tail' },
      { a: [0, 1.95, -1.55], b: [0, 1.45, -1.62], ra: 0.09, rb: 0.05, k: 0.06, bone: 'tail' },
      ...both((s, n) => [
        {
          a: [s * 0.3, 1.55, 0.82],
          b: [s * 0.32, 0.92, 0.88],
          ra: 0.25,
          rb: 0.145,
          k: 0.16,
          bone: `fore${n}`,
        },
        { a: [s * 0.32, 0.88, 0.88], r: [0.135, 0.15, 0.145], k: 0.08, bone: `shin${n}` },
        {
          a: [s * 0.32, 0.88, 0.86],
          b: [s * 0.32, 0.32, 0.84],
          ra: 0.115,
          rb: 0.095,
          k: 0.06,
          bone: `shin${n}`,
        },
        { a: [s * 0.32, 0.32, 0.86], r: [0.125, 0.12, 0.135], k: 0.05, bone: `shin${n}` },
        {
          a: [s * 0.32, 0.23, 0.9],
          b: [s * 0.32, 0.08, 0.95],
          ra: 0.125,
          rb: 0.165,
          k: 0.03,
          bone: `shin${n}`,
        },
        {
          a: [s * 0.3, 1.62, -0.92],
          b: [s * 0.35, 1.12, -0.86],
          ra: 0.4,
          rb: 0.2,
          k: 0.2,
          bone: `hind${n}`,
        },
        {
          a: [s * 0.35, 1.12, -0.86],
          b: [s * 0.35, 0.82, -1.12],
          ra: 0.19,
          rb: 0.125,
          k: 0.08,
          bone: `hind${n}`,
        },
        {
          a: [s * 0.35, 0.82, -1.12],
          b: [s * 0.35, 0.32, -1.04],
          ra: 0.125,
          rb: 0.095,
          k: 0.05,
          bone: `hock${n}`,
        },
        { a: [s * 0.35, 0.32, -1.02], r: [0.125, 0.12, 0.135], k: 0.05, bone: `hock${n}` },
        {
          a: [s * 0.35, 0.23, -0.98],
          b: [s * 0.35, 0.08, -0.93],
          ra: 0.125,
          rb: 0.165,
          k: 0.03,
          bone: `hock${n}`,
        },
        {
          a: at(s * 0.17, 0.26, -0.08),
          b: at(s * 0.21, 0.5, -0.06),
          ra: 0.09,
          rb: 0.03,
          k: 0.07,
          bone: `ear${n}`,
        },
        { a: at(s * 0.12, -0.12, 0.05), r: [0.2, 0.27, 0.27], k: 0.12, bone: 'head' },
        { a: at(s * 0.09, -0.34, 0.95), r: [0.13, 0.13, 0.14], k: 0.09, bone: 'head' },
      ]),
      { a: at(0, 0.03, 0.02), r: [0.3, 0.32, 0.36], k: 0.2, bone: 'head' },
      { a: at(0, 0.0, 0.15), b: at(0, -0.3, 0.86), ra: 0.27, rb: 0.185, k: 0.16, bone: 'head' },
      { a: at(0, -0.38, 0.2), b: at(0, -0.56, 0.84), ra: 0.17, rb: 0.115, k: 0.08, bone: 'jaw' },
      { a: at(0, -0.47, 0.6), r: [0.18, 0.075, 0.44], k: 0.04, cut: true },
      ...both((s) => [
        { a: at(s * 0.215, 0.08, 0.27), r: [0.13, 0.15, 0.15], k: 0.06, cut: true },
        {
          a: at(s * 0.1, -0.29, 1.06),
          r: [0.036, 0.055, 0.075],
          turn: [0.5, 0, -s * 0.5],
          k: 0.05,
          cut: true,
        },
        {
          a: at(s * 0.215, 0.38, 0.0),
          r: [0.035, 0.13, 0.04],
          turn: [0, 0, -s * 0.15],
          k: 0.04,
          cut: true,
        },
      ]),
    ],
    rig: (_x, y, z, w) => {
      const [py, pz] = [y - H[1], z - H[2]];
      const near = smooth(0.05, 0.22, pz) * smooth(-1.0, -0.8, py) * smooth(1.0, 1.3, z);
      if (near <= 0 || py > 0) return w;
      const low = 1 - smooth(-0.5, -0.45, py);
      const out = {};
      for (const [name, v] of Object.entries(w)) out[name] = v * (1 - near * low);
      out.jaw = low > 0 ? (out.jaw ?? 0) + near * low : 0;
      return out;
    },
    paint: (x, y, z, n) => {
      if (inMouth(x, y, z))
        return { color: '#8a2430', rough: 1, wet: 0, shade: clamp((z - 1.8) * 0.9, 0.03, 0.8) };
      if (horn(y)) return { color: '#3a2a20', rough: 0.35, wet: 0.35 };
      const was = coat(x, y, z, n);
      const o = onion(x, y, z);
      return {
        color: coat(x, y, z, n).lerp(new THREE.Color('#dc8a34'), o),
        was,
        thin: o,
        wasThin: 0,
        rough: 0.5,
        wet: 0.35 * o,
        shade: 0.75,
      };
    },
    dense: (x, y, z) => (tail(y, z) ? 9 : crest(x, y, z) ? 9 : 1),
    hair: (x, y, z, n, i) => {
      const eye = Math.hypot(Math.abs(x) - 0.215, y - H[1] - 0.08, z - H[2] - 0.27);
      if (inMouth(x, y, z) || horn(y) || eye < 0.15) return;
      const strand = new THREE.Color('#2a130a').lerp(
        new THREE.Color('#7a4420'),
        rand(i * 8.3) * 0.7,
      );
      if (tail(y, z))
        return {
          long: 0.95,
          way: [x * 0.8, -1, -0.15],
          lift: 0.12,
          wild: 0.3,
          tuft: 5,
          color: strand,
          thick: 0.006,
        };
      if (crest(x, y, z)) {
        const s = x + (rand(floor(y * 4)) - 0.35) * 0.05 > 0 ? 1 : -1;
        return {
          long: y > 3.2 ? 0.42 : 0.62,
          way: y > 3.2 && z > 1.55 ? [x * 2, -0.2, 1] : [s, -0.8, -0.15],
          lift: 0.42,
          wild: 0.4,
          tuft: 6,
          color: strand,
          thick: 0.006,
          when: -1,
        };
      }
      const fetlock = smooth(0.5, 0.35, y);
      const o = onion(x, y, z);
      return {
        long: 0.032 + 0.09 * fetlock,
        way: z > 1.3 && y > 2.3 ? [0, 0.3, -1] : [0, -0.8, -0.5],
        lift: 0.2,
        wild: 0.16,
        color: coat(x, y, z, n),
        thick: 0.0034,
        when: o > 0.4 + 0.3 * rand(i * 2.9) ? -1 : 0,
      };
    },
  };
}
const { floor } = Math;

/** Where the honion bites: the left side of the neck. */
export const NECK = [0.3, 2.44, 1.18];
const NECK_BITE = 0.37;
export function horse(parent) {
  const figure = new Sculpture(parent, horsePlan());
  const at = (...p) => add(H, p);
  figure.eyes = both((s) => [
    new Eye(figure, 'head', at(s * 0.205, 0.08, 0.27), 0.155, s, {
      iris: '#6a3512',
      lid: '#7a3c1c',
    }),
  ]);
  figure.teeth = both((s) =>
    [0, 1, 2].flatMap((i) => {
      const [x, z] = [s * (0.035 + i * 0.05), 0.93 - i * i * 0.045];
      const top = pin(figure, 'head', tooth(0.026, 0.07, 0.02), at(x, -0.41, z));
      const low = pin(figure, 'jaw', tooth(0.024, 0.055, 0.02), at(x, -0.55, z - 0.04));
      low.rotation.z = Math.PI;
      top.rotation.y = low.rotation.y = s * i * 0.35;
      return [top, low];
    }),
  );
  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    flesh({ points: false, color: '#c8324a', rough: 0.7, coat: 0.15, bump: 0.2 }),
  );
  tongue.scale.set(0.1, 0.03, 0.34);
  figure.tongue = pin(figure, 'jaw', tongue, at(0, -0.52, 0.5));
  figure.uniforms.front.value.w = -10;
  figure.uniforms.edge.value = 0.6;
  // The bite in the neck: a slice like in a cartoon, with fat, meat and bone. The onion spreads in it.
  const meat = new THREE.MeshPhysicalMaterial({
    roughness: 0.3,
    clearcoat: 0.9,
    side: THREE.BackSide,
  });
  const state = { value: new THREE.Vector2(1, 0) };
  meat.onBeforeCompile = (m) => {
    m.uniforms.state = state;
    m.vertexShader = m.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position;');
    m.fragmentShader = m.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIn; uniform vec2 state;')
      .replace(
        '#include <color_fragment>',
        `vec3 q = vec3( ${NECK.join(', ')} ) + vIn * state.x;
        vec3 a = vec3( 0., 1.95, .95 ), d = vec3( 0., .83, .5 );
        float h = clamp( dot( q - a, d ) / dot( d, d ), 0., 1. );
        float deep = length( q - a - d * h ) / ( mix( .44, .27, h ) + .015 );
        if ( deep > 1. ) discard;
        float vein = sin( q.y * 46. + 5. * sin( q.z * 21. + q.x * 9. ) );
        vec3 slice = mix( vec3( .82, .2, .24 ), vec3( .95, .5, .5 ), smoothstep( .72, 1., vein ) );
        slice = mix( slice, vec3( 1., .86, .78 ), smoothstep( .8, .84, deep ) );
        slice = mix( slice, vec3( 1., .93, .78 ), smoothstep( .36, .33, deep ) );
        slice = mix( slice, vec3( .72, .3, .22 ), smoothstep( .2, .17, deep ) );
        float line = smoothstep( .2, .05, abs( fract( deep * 7. ) - .5 ) );
        vec3 layers = mix( vec3( .93, .9, .66 ), vec3( .35, .5, .1 ), line );
        diffuseColor.rgb = mix( slice, layers, smoothstep( deep - .15, deep + .05, state.y * 1.2 ) );`,
      );
  };
  figure.wound = pin(
    figure,
    'neck',
    new THREE.Mesh(new THREE.SphereGeometry(NECK_BITE, 64, 48), meat),
    NECK,
  );
  figure.wound.receiveShadow = true;
  /** k: how far the bite is open, sick: how much of it is onion already. */
  figure.bitten = (k, sick = 0) => {
    figure.uniforms.bite.value.set(...NECK, NECK_BITE * k);
    figure.wound.visible = k > 0.01;
    figure.wound.scale.setScalar(Math.max(0.01, k));
    state.value.set(k, sick);
  };
  figure.bitten(0);
  return figure;
}

/**
 * The honse: half a horse, and where its neck was grows the honion, a quarter onion and a quarter hamster.
 * become(k): 0 = horse, 1 = honse.
 */
export function honse(parent) {
  const body = horse(parent);
  const front = honion(body.bone.chest);
  body.front = front;
  body.rider = new THREE.Group();
  body.bone.chest.add(body.rider);
  body.rider.add(front.group);
  const collar = ruff(5200);
  collar.position.set(0, 0.32, 0.42);
  collar.rotation.x = 0.5;
  body.bone.chest.add(collar);
  body.become = (k, wobble = () => 0) => {
    const b = body.bone;
    body.uniforms.front.value.set(0, 2.1, 1.1, k >= 1 ? 1e3 : k <= 0 ? -10 : k * 3.4);
    // Neck and horse head are swallowed, the honion swells out of the chest.
    const gone = smooth(0.15, 0.6, k);
    b.neck.scale.setScalar(Math.max(0.02, 1 - gone));
    const visible = gone < 0.98;
    for (const e of body.eyes) e.group.visible = visible;
    for (const t of body.teeth) t.visible = visible;
    body.tongue.visible = visible;
    const h = smooth(0.2, 0.75, k);
    body.rider.scale.setScalar(Math.max(0.01, 1.42 * h + wobble(h) * Math.sin(h * Math.PI)));
    body.rider.visible = collar.visible = k > 0.15;
    collar.scale.setScalar(Math.max(0.01, 1.05 * smooth(0.5, 0.95, k)));
    body.rider.position.set(0, -0.25, 0.55);
    body.rider.rotation.x = -0.12;
    front.become(0.35 + 0.65 * smooth(0.4, 1, k));
    for (const n of ['L', 'R']) front.bone[`foot${n}`].scale.setScalar(0.02);
  };
  return body;
}

// --- the fruit of film 001, sculpted anew -------------------------------------------------------------------
const FRUIT = {
  apple: {
    // Balls the fruit is made of: middle and radii; the wound uses them too.
    balls: [
      [
        [0, 0.95, 0],
        [0.68, 0.58, 0.65],
      ],
    ],
    eye: [0.23, 1.08, 0.52],
    mouth: [0, 0.74, 0.62],
    top: 1.4,
    skin: (x, y, z) => {
      const a = Math.atan2(z, x);
      const c = new THREE.Color('#c01018').lerp(
        new THREE.Color('#f2a83a'),
        0.6 * (0.5 + 0.5 * Math.sin(a * 17 + 3 * Math.sin(a * 5) + y * 1.5)) ** 4,
      );
      return c.lerp(
        new THREE.Color('#c9cf4a'),
        smooth(1.3, 1.46, y) * smooth(0.36, 0.1, Math.hypot(x, z)),
      );
    },
    flesh: ['#fff3c8', '#f4dc9a'],
  },
  pear: {
    balls: [
      [
        [0, 0.86, 0],
        [0.66, 0.56, 0.62],
      ],
      [
        [0, 1.42, 0],
        [0.37, 0.46, 0.37],
      ],
    ],
    eye: [0.2, 1.3, 0.36],
    mouth: [0, 0.88, 0.6],
    top: 1.86,
    skin: (x, y, z) => {
      const c = new THREE.Color('#a4ba22').lerp(new THREE.Color('#e6d84e'), smooth(0.6, 1.6, y));
      c.lerp(new THREE.Color('#d9742e'), 0.45 * smooth(0.1, 1, Math.cos(Math.atan2(z, x) - 0.6)));
      return c.multiplyScalar(noise(x * 26, y * 26, z * 26) > 0.74 ? 0.62 : 1);
    },
    flesh: ['#fbf6d2', '#e6e2a0'],
  },
};
function fruitPlan(kind) {
  const F = FRUIT[kind];
  const at = F.top;
  const hand = [0.98, 1.12, 0.3];
  return {
    name: kind,
    box: [
      [-1.15, -0.02, -0.75],
      [1.15, at + 0.45, 0.85],
    ],
    step: 0.018,
    soft: '#ff7a4a',
    shapes: [
      ...F.balls.map(([a, r], i) => ({ a, r, k: i ? 0.42 : 0.2, bone: 'body' })),
      { a: [0, at + 0.17, 0], r: [0.17, 0.24, 0.17], k: 0.3, cut: kind === 'apple' },
      { a: [0, at - 0.12, 0], b: [0.05, at + 0.2, 0], ra: 0.035, rb: 0.045, k: 0.05, bone: 'body' },
      {
        a: [0.24, at + 0.2, 0.02],
        r: [0.21, 0.022, 0.1],
        turn: [0.25, 0.2, 0.35],
        k: 0.03,
        bone: 'body',
      },
      ...both((s, n) => [
        { a: [s * F.eye[0], F.eye[1], F.eye[2] + 0.02], r: [0.18, 0.2, 0.17], k: 0.05, cut: true },
        {
          a: [s * 0.58, 0.88, 0.1],
          b: [s * 0.86, 0.92, 0.2],
          ra: 0.06,
          rb: 0.052,
          k: 0.06,
          bone: `arm${n}`,
        },
        {
          a: [s * 0.86, 0.92, 0.2],
          b: [s * hand[0], hand[1], hand[2]],
          ra: 0.052,
          rb: 0.05,
          k: 0.03,
          bone: `hand${n}`,
        },
        ...paws([s * hand[0], hand[1] + 0.05, hand[2]], `hand${n}`, s),
        {
          a: [s * 0.24, 0.46, 0],
          b: [s * 0.26, 0.26, 0.03],
          ra: 0.075,
          rb: 0.06,
          k: 0.06,
          bone: `leg${n}`,
        },
        {
          a: [s * 0.26, 0.26, 0.03],
          b: [s * 0.27, 0.12, 0],
          ra: 0.06,
          rb: 0.055,
          k: 0.03,
          bone: `foot${n}`,
        },
        { a: [s * 0.28, 0.085, 0.09], r: [0.115, 0.085, 0.19], k: 0.03, bone: `foot${n}` },
      ]),
      { a: F.mouth, r: [0.24, 0.17, 0.26], k: 0.04, cut: true },
    ],
    bones: {
      root: [null, [0, 0, 0]],
      body: ['root', [0, 0.5, 0]],
      ...Object.fromEntries(
        both((s, n) => [
          [`arm${n}`, ['body', [s * 0.58, 0.88, 0.1]]],
          [`hand${n}`, [`arm${n}`, [s * 0.86, 0.92, 0.2]]],
          [`leg${n}`, ['root', [s * 0.24, 0.46, 0]]],
          [`foot${n}`, [`leg${n}`, [s * 0.26, 0.26, 0.03]]],
        ]),
      ),
    },
    reach: 0.05,
    paint: (x, y, z) => {
      const ax = Math.abs(x);
      const [mx, my, mz] = F.mouth;
      if (Math.hypot((x - mx) / 0.25, (y - my) / 0.18, (z - mz) / 0.27) < 1)
        return { color: '#6a0f1a', rough: 1, wet: 0, shade: clamp((z - 0.32) * 3.4, 0.05, 0.9) };
      if (y < 0.19) return { color: '#4a2a18', rough: 0.3, wet: 0.7 };
      if (y < 0.44 && ax < 0.42 && Math.hypot((ax - 0.25) / 0.12, z / 0.13) < 1)
        return { color: '#8a2458', rough: 0.4, wet: 0.4 };
      if (ax > 0.9 && y > 1.03) return { color: '#fffaf0', rough: 0.55, wet: 0.1 };
      if (ax > 0.7) return { color: '#8a2458', rough: 0.4, wet: 0.4 };
      if (x > 0.075 && y > at + 0.05) return { color: '#3f9a1c', rough: 0.35, wet: 0.5 };
      if (y > at - 0.02 && Math.hypot(x, z) < 0.12) return { color: '#5a3a1c', rough: 0.8 };
      return { color: F.skin(x, y, z), rough: 0.22, wet: 0.85 };
    },
  };
}

/** Apple or pear with a face. bitten(y): everything above this height is bitten off; run(p, much), scream(k). */
export function fruit(parent, kind) {
  const F = FRUIT[kind];
  const figure = new Sculpture(parent, fruitPlan(kind));
  figure.kind = kind;
  figure.top = F.top;
  figure.eyes = both((s) => [
    new Eye(figure, 'body', [s * F.eye[0], F.eye[1], F.eye[2]], 0.19, s, {
      iris: '#3f8a1c',
      lid: kind === 'apple' ? '#c01018' : '#b4c030',
    }),
  ]);
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.13, 20, 64),
    flesh({ points: false, color: '#c22a3a', rough: 0.25, coat: 1, bump: 0.03 }),
  );
  lip.scale.set(0.235, 0.165, 0.2);
  pin(figure, 'body', lip, [
    F.mouth[0],
    F.mouth[1],
    F.mouth[2] + (kind === 'apple' ? -0.04 : -0.03),
  ]);
  figure.teeth = [-1, 0, 1].flatMap((i) => {
    const z = F.mouth[2] - 0.05 - i * i * 0.02;
    const a = pin(figure, 'body', tooth(0.05, 0.075, 0.03), [i * 0.1, F.mouth[1] + 0.135, z]);
    const b = pin(figure, 'body', tooth(0.045, 0.06, 0.03), [i * 0.09, F.mouth[1] - 0.14, z]);
    b.rotation.z = Math.PI;
    return [a, b];
  });
  // Inside of the bite: wet flesh, core and pips.
  const inside = new THREE.MeshPhysicalMaterial({
    roughness: 0.28,
    clearcoat: 0.8,
    side: THREE.BackSide,
  });
  const where = { value: new THREE.Vector4(0, 9, 0, 0.001) };
  const v3 = (v) => `vec3( ${v.map((x) => x.toFixed(3)).join(', ')} )`;
  inside.onBeforeCompile = (m) => {
    m.uniforms.where = where;
    m.vertexShader = m.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIn; uniform vec4 where;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvIn = where.xyz + position * where.w;',
      );
    m.fragmentShader = m.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIn;')
      .replace(
        '#include <color_fragment>',
        `float o = 9.; ${F.balls.map(([a, r]) => `o = min( o, length( ( vIn - ${v3(a)} ) / ${v3(r)} ) );`).join(' ')}
      if ( o > .985 ) discard;
      vec3 meat = mix( ${v3(new THREE.Color(F.flesh[0]).toArray())}, ${v3(new THREE.Color(F.flesh[1]).toArray())}, .5 + .5 * sin( vIn.x * 60. + sin( vIn.z * 50. ) * 2. ) );
      float core = length( vIn.xz ); meat = mix( meat, vec3( .75, .62, .25 ), smoothstep( .035, 0., abs( core - .2 ) ) * .6 );
      float a = atan( vIn.z, vIn.x ) * 5. / 6.283; vec2 pip = vec2( ( fract( a ) - .5 ) * core * 1.3, core - .11 );
      meat = mix( meat, vec3( .06, .02, .01 ), smoothstep( .036, .028, length( pip * vec2( 1.5, 1. ) ) ) );
      diffuseColor.rgb = mix( meat, vec3( .5, .05, .04 ), smoothstep( .955, .975, o ) * ${kind === 'apple' ? '.9' : '.0'} );`,
      );
  };
  const wound = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), inside);
  wound.receiveShadow = true;
  figure.bone.body.add(wound);
  figure.bitten = (y) => {
    const open = y < 5;
    const r = 0.62;
    const c = [0, y + r * 0.93, 0];
    figure.uniforms.bite.value.set(...c, open ? r : 0);
    where.value.set(...c, r);
    wound.visible = open;
    wound.position.set(c[0], c[1] - figure.bone.body.userData.at[1], c[2]);
    wound.scale.setScalar(r);
    for (const e of figure.eyes) e.group.visible = !open || F.eye[1] + 0.05 < y;
  };
  figure.run = (p, much) => {
    for (const [n, off] of [
      ['L', 0],
      ['R', Math.PI],
    ]) {
      const a = p + off;
      figure.bone[`leg${n}`].rotation.x = -1.05 * Math.sin(a) * much;
      figure.bone[`foot${n}`].rotation.x = 1.0 * Math.max(0, Math.cos(a)) * much;
    }
  };
  figure.bitten(9);
  return figure;
}

/** A collar of long hair that hides where the honion sits on the horse. */
function ruff(count) {
  const g = new THREE.ConeGeometry(1, 1, 5, 7, true).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setZ(i, p.getZ(i) * (1 - y * 0.2) + 0);
  }
  const m = new THREE.InstancedMesh(
    g,
    new THREE.MeshPhysicalMaterial({
      roughness: 0.55,
      sheen: 1,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color('#ffd9a0'),
    }),
    count,
  );
  // Bent down by their own weight.
  m.material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 mvPosition = instanceMatrix * vec4( transformed, 1. );
      float far = position.y * position.y; mvPosition.y -= far * .2; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996;
    const k = i / count;
    const r = 0.36 + 0.24 * k;
    o.position.set(Math.cos(a) * r * 1.02, 0.17 - 0.3 * k, Math.sin(a) * r);
    o.rotation.set(0, -a, -1.25 - 0.5 * k + (rand(i * 3.1) - 0.5) * 0.5, 'YXZ');
    const long = 0.32 + 0.2 * rand(i * 1.9);
    o.scale.set(0.0065, long, 0.0065);
    o.rotation.y += (rand(i * 5.3) - 0.5) * 0.7;
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    c.set(rand(i * 7.7) > 0.35 ? '#fff1dc' : '#e0a060').multiplyScalar(0.7 + 0.4 * rand(i * 9.3));
    m.setColorAt(i, c);
  }
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

/** Everything tools/bake.mjs works out. */
export const PLANS = {
  hamster: hamsterPlan,
  honion: honionPlan,
  horse: horsePlan,
  apple: () => fruitPlan('apple'),
  pear: () => fruitPlan('pear'),
};
