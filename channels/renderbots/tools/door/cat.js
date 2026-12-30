/** A standing cat that fits through a hole: every point of her, each hair included, goes through the same squeeze. */
import * as THREE from 'three';
import { furry, head, makeCat, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { foreleg } from '/table/leg.js';
import { bulgeAt, HOLE, LONG, trunk } from './model.mjs';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const near = (a, b, k) => Math.min(1, Math.max(0, (k - a) / (b - a)));
const HEAD = 9.6;
const LEG = 0.66;
const AXIS = HOLE.y;

/** The same formula as `squeezed` of the model. */
export const squeeze = {
  hole: { value: HOLE.r },
  bulge: { value: 0 },
  mid: { value: new THREE.Vector2(0, HOLE.y) },
};
const GLSL = `
uniform float sqHole, sqBulge; uniform vec2 sqMid;
vec3 squeeze(vec3 p){
  vec2 q = p.xy - sqMid; float rho = max(length(q), 1e-5);
  float d = max(0., abs(p.z) - ${HOLE.half.toFixed(4)});
  float slim = min(1., pow(sqHole / ${HOLE.r.toFixed(4)}, .6)); float tight = 1. - slim;
  float a = (d - .24 - .3 * tight) / (.2 + .1 * tight); float b = rho / (.5 + .1 * tight); b *= b * b;
  float wide = rho * (1. + sqBulge * exp(-a*a) * exp(-b*b));
  float lim = sqHole + slim * (2.1 * pow(d + 1e-6, .72) + 7. * d * d);
  float k = wide / lim; k *= k;
  return vec3(sqMid + q / rho * wide / pow(1. + k*k, .25), p.z);
}`;
let made = 0;
function through(material, shadow = false) {
  if (material.userData.squeezed) return;
  material.userData.squeezed = true;
  const before = material.onBeforeCompile;
  const id = `door ${made++}`;
  material.customProgramCacheKey = () => id;
  material.onBeforeCompile = (s, r) => {
    before.call(material, s, r);
    s.uniforms.sqHole = squeeze.hole;
    s.uniforms.sqBulge = squeeze.bulge;
    s.uniforms.sqMid = squeeze.mid;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace(
        '#include <project_vertex>',
        `mat4 toWorld = modelMatrix;
        #ifdef USE_INSTANCING
          toWorld = toWorld * instanceMatrix;
        #endif
        vec4 sqWorld = toWorld * vec4(transformed, 1.);
        ${
          shadow
            ? ''
            : `vec3 sqN = normalize(mat3(toWorld) * objectNormal);
        vec3 sqA = normalize(abs(sqN.y) < .9 ? cross(sqN, vec3(0.,1.,0.)) : cross(sqN, vec3(1.,0.,0.)));
        vec3 sqB = cross(sqN, sqA);
        vec3 sqP = squeeze(sqWorld.xyz);
        vec3 sqM = cross(squeeze(sqWorld.xyz + sqA * .004) - sqP, squeeze(sqWorld.xyz + sqB * .004) - sqP);
        sqM = length(sqM) > 1e-9 ? normalize(sqM) : sqN;
        if (dot(sqM, sqN) < 0.) sqM = -sqM;
        transformedNormal = normalize(mat3(viewMatrix) * sqM);
        #ifndef FLAT_SHADED
          vNormal = transformedNormal;
        #endif`
        }
        sqWorld.xyz = squeeze(sqWorld.xyz);
        vec4 mvPosition = viewMatrix * sqWorld;
        gl_Position = projectionMatrix * mvPosition;`,
      )
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = sqWorld;');
  };
}
const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
through(depth, true);

const egg = (sx, sy, sz, n = 56) =>
  new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(sx, sy, sz);

function roundTube(curve, r) {
  const [rings, round] = [72, 18];
  const g = new THREE.TubeGeometry(curve, rings, r, round);
  const at = g.attributes.position;
  const p = v();
  for (let i = 0; i <= rings; i++) {
    const left = ((1 - i / rings) * curve.getLength()) / (r * 1.3);
    if (left >= 1) continue;
    const thin = Math.sqrt(Math.max(0, 1 - (1 - left) ** 2));
    const middle = curve.getPointAt(i / rings);
    for (let j = 0; j <= round; j++) {
      const k = i * (round + 1) + j;
      p.fromBufferAttribute(at, k).sub(middle).multiplyScalar(thin).add(middle);
      at.setXYZ(k, p.x, p.y, p.z);
    }
  }
  return g;
}

export function doorCat() {
  const cat = new THREE.Group();
  const fur = { long: 0.045, dense: 125, layers: 20 };
  const stripes = (p, along = p.z) =>
    ORANGE.clone().lerp(
      STRIPE,
      near(0.1, 0.7, Math.sin(along * 21 + Math.sin(p.x * 9) * 1.2)) *
        0.8 *
        near(-0.26, -0.05, p.y),
    );

  // The trunk lies along z; its middle is the origin of `body`.
  const body = new THREE.Group();
  const g = new THREE.SphereGeometry(1, 96, 150);
  g.rotateX(Math.PI / 2);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const s = Math.min(1, Math.max(-1, at.getZ(i)));
    const flat = Math.hypot(at.getX(i), at.getY(i)) || 1;
    // The rings are spread evenly over her length, not over the ball.
    const along = Math.asin(s) / (Math.PI / 2);
    const r = trunk(along);
    at.setXYZ(i, (at.getX(i) / flat) * r, (at.getY(i) / flat) * r, along * LONG);
  }
  g.computeVertexNormals();
  body.add(
    furry(
      g,
      (p) =>
        stripes(p).lerp(
          WHITE,
          Math.max(near(0.18, 0.27, -p.y), near(0.72, 0.9, p.z) * near(0.12, -0.06, p.y)),
        ),
      fur,
    ),
  );
  cat.add(body);

  const { group: face, eyes } = head();
  face.scale.setScalar(HEAD);
  const neck = new THREE.Group();
  neck.add(face);
  cat.add(neck);
  const throat = furry(
    egg(0.24, 0.24, 0.3),
    (p) => stripes(p).lerp(WHITE, near(0.02, 0.14, -p.y)),
    fur,
  );
  cat.add(throat);
  const skin = new THREE.MeshStandardMaterial({
    color: '#d9782a',
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  const lids = eyes.map((eye) => {
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0123, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      skin,
    );
    lid.position.copy(eye.position);
    face.add(lid);
    return lid;
  });

  const front = [0, 1].map(() => {
    const leg = foreleg();
    leg.group.scale.setScalar(LEG);
    const { paw } = makeCat();
    paw.scale.setScalar(15.5);
    cat.add(leg.group, paw);
    return { leg, paw };
  });
  const back = [0, 1].map((i) => {
    const leg = foreleg();
    leg.group.scale.setScalar(LEG);
    const foot = furry(egg(0.088, 0.062, 0.145, 40), () => WHITE.clone(), {
      long: 0.02,
      dense: 230,
      layers: 14,
      root: 0.7,
    });
    const thigh = furry(egg(0.18, 0.3, 0.3), (p) => stripes(p, p.y + 0.1), fur);
    cat.add(leg.group, foot, thigh);
    return { leg, foot, thigh, side: i ? 1 : -1 };
  });
  const tail = new THREE.Group();
  tail.add(
    furry(
      roundTube(
        new THREE.CatmullRomCurve3([
          v(0, 0, 0.12),
          v(0, 0.1, -0.12),
          v(0, 0.42, -0.24),
          v(0, 0.78, -0.16),
          v(0, 1.0, -0.26),
        ]),
        0.062,
      ),
      (p) =>
        ORANGE.clone()
          .lerp(STRIPE, near(0.1, 0.7, Math.sin(p.y * 24)) * 0.8)
          .lerp(WHITE, near(0.86, 0.95, p.y)),
      { long: 0.04, dense: 135, layers: 16 },
    ),
  );
  cat.add(tail);

  cat.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    through(o.material);
    if (o.castShadow) o.customDepthMaterial = depth;
  });
  for (const o of face.children) if (o.isMesh) o.castShadow = false;

  function show(p, t) {
    const whole = p.yaw !== undefined;
    const way = p.turned ? -1 : 1;
    // Everything is said for a cat that walks towards us; one that leaves is turned round the wall.
    cat.rotation.y = whole ? p.yaw : p.turned ? Math.PI : 0;
    // Away from the wall she turns round her own middle and no hole squeezes her.
    cat.position.set(p.free ? p.x : 0, 0, p.free ? p.z : 0);
    const z = p.free ? 0 : p.at * way;
    squeeze.hole.value = p.free ? 60 : (p.hole ?? HOLE.r);
    squeeze.bulge.value = p.free ? 0 : bulgeAt(z, p.hole ?? HOLE.r);
    const wobble = p.wobble ?? 0;
    body.scale.set(1 + wobble, 1 - wobble, 1);
    const breath = 0.004 * Math.sin(t * 9);
    const lie = p.swing ?? 0;
    // She swings about the hole: what is stuck in the wall stays where it is.
    const swung = (x, y, along) =>
      v(x + Math.sin(lie) * (along + z), y, along + z - (1 - Math.cos(lie)) * (along + z));
    const walk = (q) => {
      if (whole) return { x: q.x, y: q.y, z: q.z + z };
      if (!p.follow) return q;
      const w = swung(q.x, q.y, q.z - z);
      return { x: w.x, y: w.y, z: w.z };
    };
    body.position.copy(swung(0, AXIS + breath, 0));
    body.rotation.y = lie;
    const h = p.head;
    neck.position.copy(swung(h[0], AXIS + h[1], LONG + h[2]));
    neck.rotation.set(-p.look[1], p.look[0], p.tilt ?? 0, 'YXZ');
    throat.position.copy(swung(h[0] * 0.5, AXIS + h[1] * 0.55, LONG + h[2] * 0.35));
    throat.rotation.set(-0.7 * Math.min(1, h[1] / 0.27), lie, 0, 'YXZ');
    lids.forEach((l) => {
      l.rotation.set(-1.15 + 2.5 * Math.max(p.lid, p.blink ?? 0), 0, 0, 'ZXY');
    });
    front.forEach(({ leg, paw }, i) => {
      const side = i ? 1 : -1;
      const q = walk(p.paws[i]);
      const shoulder = swung(side * 0.17, AXIS - 0.06, 0.72);
      paw.position.set(q.x, q.y + 0.055, q.z);
      paw.rotation.set(0.1 + q.y * 1.6, side * 0.06, 0, 'YXZ');
      const wrist = v(0, 0.0015, -0.004)
        .multiplyScalar(15.5)
        .applyEuler(paw.rotation)
        .add(paw.position);
      leg.reach(shoulder, wrist, v(side * 0.25, 0, -1));
    });
    back.forEach(({ leg, foot, thigh, side }, i) => {
      const q = walk(p.feet[i]);
      const hip = swung(side * 0.27, AXIS - 0.1, -0.62);
      foot.position.set(q.x, q.y + 0.066, q.z + 0.05);
      thigh.position.copy(hip).add(v(side * 0.05, -0.07, 0.03));
      thigh.rotation.set(-0.25, lie, 0, 'YXZ');
      leg.reach(hip, v(q.x, q.y + 0.1, q.z - 0.02), v(0, 0, -1));
    });
    tail.position.copy(swung(0, AXIS + 0.24, -0.93));
    // Before the hole she lays it back, or it would stay outside.
    tail.rotation.set(-(p.flat ?? 0), lie, p.tail, 'YXZ');
  }
  return { group: cat, show };
}
