/** A standing cat that fits through a hole: every point of her, each hair included, goes through the same squeeze. */
import * as THREE from 'three';
import { furry, head, makeCat, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { foreleg } from '/table/leg.js';
import { FROM, LIP, N, TO } from './flow.mjs';
import { HOLE, LONG, trunk } from './model.mjs';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const near = (a, b, k) => Math.min(1, Math.max(0, (k - a) / (b - a)));
const HEAD = 9.6;
const LEG = 0.66;
const AXIS = HOLE.y;

/** The body of flow.mjs, slice by slice: width in red, place in green. */
const line = new THREE.DataTexture(new Float32Array(N * 2), N, 1, THREE.RGFormat, THREE.FloatType);
line.minFilter = line.magFilter = THREE.LinearFilter;
export const squeeze = {
  sqLine: { value: line },
  sqTo: { value: new THREE.Matrix4() },
  sqBack: { value: new THREE.Matrix4() },
  sqAt: { value: 0 },
  // 0: no ring anywhere near her
  sqRing: { value: 0 },
  // How far she has dragged the lip of the ring along.
  sqLip: { value: 0 },
  // The slice her whiskers grow from, once it is out of the wall; otherwise far below everything.
  sqHair: { value: -9 },
};
const f = (x) => x.toFixed(4);
const GLSL = (leg, hair) => `
uniform sampler2D sqLine; uniform mat4 sqTo, sqBack; uniform float sqAt, sqRing, sqHair, sqLip;
vec3 squeeze(vec3 world){
  vec3 p = (sqTo * vec4(world, 1.)).xyz;
  float c = p.z - sqAt, in_ = clamp(${hair ? 'max(c, sqHair)' : 'c'}, ${f(FROM)}, ${f(TO)});
  vec2 l = texture2D(sqLine, vec2(((in_ - ${f(FROM)}) / ${f(TO - FROM)} * ${f(N - 1)} + .5) / ${f(N)}, .5)).rg;
  vec2 q = p.xy - vec2(0., ${f(AXIS)}); float rho = max(length(q), 1e-5);
  float w = l.g + c - in_ + sqAt;
  float d = max(0., abs(w - sqLip) - ${f(LIP)});
  // Her head is wider than high; pressed into a round ring it becomes round.
  if (sqRing > 0.) q.y *= 1. + .28 * smoothstep(.8, 1.05, c) * exp(-d * d / .05);
  rho = max(length(q), 1e-5);
  // A leg is as thin as her body where it grows out of it, and itself where it stands on the floor.
  float wide = rho * ${leg ? '(1. + (l.r - 1.) * (1. - smoothstep(.34, .64, rho)))' : 'l.r'};
  ${hair ? `if (sqHair > -8.) { w = .24 + .05 * log(1. + exp((w - .24) / .05)); return (sqBack * vec4(vec2(0., ${f(AXIS)}) + q / rho * wide, w, 1.)).xyz; }` : ''}
  if (sqRing > 0.) { float most = sqRing + 2.1 * pow(d + 1e-6, .72) + 7. * d * d; wide /= pow(1. + pow(wide / most, 8.), .125); }
  return (sqBack * vec4(vec2(0., ${f(AXIS)}) + q / rho * wide, w, 1.)).xyz;
}`;
let made = 0;
function through(material, { shadow = false, leg = false, hair = false } = {}) {
  if (material.userData.squeezed) return;
  material.userData.squeezed = true;
  const before = material.onBeforeCompile;
  const id = `door ${made++}`;
  material.customProgramCacheKey = () => id;
  material.onBeforeCompile = (s, r) => {
    before.call(material, s, r);
    Object.assign(s.uniforms, squeeze);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL(leg, hair)}`)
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
const [depth, legDepth] = [false, true].map((leg) => {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  through(m, { shadow: true, leg });
  return m;
});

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
  const ears = face.children.filter(
    (o) =>
      Math.abs(Math.abs(o.position.x) - 0.0265) < 1e-6 && Math.abs(o.position.y - 0.0225) < 1e-6,
  );
  if (ears.length !== 2) throw new Error('the ears of the cat are somewhere else now');
  const neck = new THREE.Group();
  neck.add(face);
  cat.add(neck);
  const throat = furry(
    egg(0.27, 0.27, 0.36),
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

  // Shorter whiskers: she looks round beside a wall and a door frame.
  for (const o of face.children) {
    if (o.geometry?.type !== 'TubeGeometry') continue;
    const at = o.geometry.attributes.position;
    const root = v().fromBufferAttribute(at, 0);
    for (let i = 0; i < at.count; i++) {
      const p = v().fromBufferAttribute(at, i).sub(root).multiplyScalar(0.7).add(root);
      at.setXYZ(i, p.x, p.y, p.z);
    }
  }
  const legs = new Set();
  for (const part of [
    ...front.flatMap(({ leg, paw }) => [leg.group, paw]),
    ...back.flatMap(({ leg, foot }) => [leg.group, foot]),
  ])
    part.traverse((o) => legs.add(o));
  cat.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const leg = legs.has(o);
    through(o.material, { leg, hair: o.geometry.type === 'TubeGeometry' && o.parent === face });
    if (o.castShadow) o.customDepthMaterial = leg ? legDepth : depth;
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
    cat.updateMatrix();
    squeeze.sqBack.value.copy(cat.matrix);
    squeeze.sqTo.value.copy(cat.matrix).invert();
    squeeze.sqAt.value = z;
    squeeze.sqRing.value = p.free || !p.body ? 0 : p.body.ring.r;
    squeeze.sqLip.value = p.free || !p.body ? 0 : p.body.ring.push;
    if (p.body) line.image.data.set(p.body.line);
    else
      for (let i = 0; i < N; i++)
        line.image.data.set([1, FROM + ((TO - FROM) * i) / (N - 1)], 2 * i);
    line.needsUpdate = true;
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
    throat.position.copy(swung(h[0] * 0.5, AXIS + h[1] * 0.4, LONG - 0.06 + h[2] * 0.35));
    throat.rotation.set(-0.7 * Math.min(1, h[1] / 0.27), lie, 0, 'YXZ');
    const root = Math.cos(p.look[0]) * 0.41 + LONG + h[2];
    squeeze.sqHair.value = p.body && !p.free && p.body.place(root) + z > 0.2 ? root : -9;
    lids.forEach((l) => {
      l.rotation.set(-1.15 + 2.5 * Math.max(p.lid, p.blink ?? 0), 0, 0, 'ZXY');
    });
    // She lays her ears back before the rubber does it; on the other side they spring up again.
    const at = p.body && !p.free ? p.body.place(1.3) + z : 9;
    const laid = near(-1.0, -0.62, at) * (1 - near(0.24, 0.42, at));
    const fold = laid * laid * (3 - 2 * laid);
    for (const ear of ears) {
      const side = Math.sign(ear.position.x);
      ear.rotation.set(0.12 - 1.45 * fold, side * 0.35, -side * (0.42 - 0.3 * fold));
      ear.position.y = 0.0225 - 0.003 * fold;
    }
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
      // Kicking her toes hang down; on the way through they point back.
      const { trail = 0, tight = 0 } = p.feet[i];
      foot.rotation.set(1.35 * trail + 1.6 * tight, 0, 0);
      const ankle = v(0, 0.02, -0.06).applyEuler(foot.rotation).add(foot.position);
      thigh.position.copy(hip).add(v(side * 0.05, -0.07, 0.03));
      thigh.rotation.set(-0.25, lie, 0, 'YXZ');
      leg.reach(hip, ankle, v(0, 0, -1));
    });
    tail.position.copy(swung(0, AXIS + 0.24 - 0.2 * Math.min(1, (p.flat ?? 0) / 1.4), -0.93));
    // Before the hole she lays it back, or it would stay outside.
    tail.rotation.set(-(p.flat ?? 0), lie, p.tail, 'YXZ');
  }
  return { group: cat, show };
}
