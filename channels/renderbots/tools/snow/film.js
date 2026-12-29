import * as THREE from 'three';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from '/table/cat.js';
import { earthMap } from '/table/earth.js';
import { makeBall, makeSnow } from './ground.js';
import {
  BACK,
  ballOnGlobe,
  CLEAR,
  camera,
  crowd,
  GLOBE,
  GROW,
  hash,
  label,
  lerp,
  MID,
  OH,
  orbit,
  paw,
  pressed,
  R0,
  ROUND,
  radius,
  rise,
  SECONDS,
  shade,
  slope,
  smooth,
  TAP,
  turned,
  WHUMP,
  WORDS,
  way,
} from './model.mjs';
import { block, DOZEN, dishes, TINT } from './props.js';

const [W, H] = [1080, 1920];
const TAU = Math.PI * 2;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = stage(W, H, { logarithmicDepthBuffer: true });
const scene = new THREE.Scene();
const HAZE = new THREE.Color('#b4d0f3');
scene.fog = new THREE.FogExp2(HAZE, 0.01);
const SUN = v(0.85, 0.52, 0.42).normalize();
const night = { value: 0 };
const dim = { value: 1 };
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(4e4, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { haze: { value: HAZE }, sun: { value: SUN }, night, dim },
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 haze, sun; uniform float night, dim;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      float ridge(float x, float k){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*abs(n(vec2(x,k))-.5)*2.; x=x*2.1+3.; a*=.5; } return 1.-s; }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.22,.48,.90), smoothstep(.0,.2,y)); c=mix(c, vec3(.05,.20,.62), smoothstep(.15,.7,y));
        float s=max(dot(e,sun),0.); c+=vec3(1.,.8,.5)*(pow(s,10.)*.2+pow(s,220.)*2.);
        float cl=smoothstep(.52,.8,fbm(e.xz/(y+.2)*1.3+3.))*smoothstep(.05,.25,y); c=mix(c, vec3(1.12,1.1,1.08), cl*.7);
        // Mountains far away, two rows.
        float a=atan(e.z,e.x);
        for(int k=0;k<2;k++){ float f=float(k); float top=.17-.07*f+(.13-.03*f)*(ridge(a*2.2+f*5.,f*9.+1.)-.55);
          float in_=1.-smoothstep(top-.0015,top+.0015,e.y); float q=.42+.9*fbm(vec2(a*7.+f*3.+.6*fbm(vec2(a*20.,e.y*30.)),e.y*17.+f*8.))-.9*(top-e.y);
          vec3 m=mix(vec3(.24,.38,.66),vec3(1.,1.,1.),smoothstep(.70,.86,q)); m=mix(m,haze,.42-.2*f+.3*(1.-smoothstep(0.,.1,e.y))); c=mix(c,m,in_); }
        vec2 p=e.xy/max(.2,abs(e.z)); float cloud=fbm(p*3.+4.); float band=exp(-pow((p.y*.8+p.x*.9-.1)*2.4,2.));
        vec3 b=vec3(.004,.007,.026)+band*.34*(vec3(.30,.10,.42)*pow(cloud,2.)*1.5+vec3(.05,.22,.42)*pow(fbm(p*2.+19.),2.)*1.3);
        for(int k=0;k<3;k++){ float z=26.+float(k)*24.; vec2 q=p*z, i=floor(q); float r=h(i+float(k)*31.); vec2 o=vec2(h(i+3.),h(i+9.))*.7+.15;
          b+=smoothstep(.86,1.,r)*exp(-dot(fract(q)-o,fract(q)-o)*(160.+500.*h(i+5.)))*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h(i+13.))*3.4; }
        gl_FragColor=vec4(mix(c*dim,b,night),1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
{
  const only = new THREE.Scene();
  only.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(only, 0, 0.1, 1e5).texture;
}
scene.add(sky);
const sun = new THREE.DirectionalLight('#ffdcb2', 2.5);
const dome = new THREE.DirectionalLight('#a9c6ff', 0.8);
for (const [light, size] of [
  [sun, 4096],
  [dome, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.02;
}
const middle = v();
const lights = [
  { light: sun, dir: SUN, wide: 0.05, centre: middle, reach: 13 },
  { light: dome, dir: v(0.35, 1, 0.1), wide: 1.1, centre: middle, reach: 13 },
];

// ---- The hill. One unit is the radius of the ball, which touches the ground at 0.
const hill = new THREE.Group();
const metres = new THREE.Group();
hill.add(metres);
const size = { value: R0 };
const gone = { value: 1 / GROW };
const ground = makeSnow(size, gone);
hill.add(ground);
const ball = makeBall(size);
hill.add(ball);
scene.add(hill);
for (const d of dishes) metres.add(d.mesh);

const m4 = new THREE.Matrix4();
const flock = [];
for (const kind of Object.keys(DOZEN)) {
  const list = crowd.filter((o) => o.kind === kind);
  const parts = DOZEN[kind].isGroup ? DOZEN[kind].children : [DOZEN[kind]];
  const all = parts.map((p) => {
    const one = new THREE.InstancedMesh(p.geometry, p.material, list.length);
    one.castShadow = one.receiveShadow = true;
    one.frustumCulled = false;
    metres.add(one);
    return one;
  });
  if (kind === 'block') {
    const c = new THREE.Color();
    list.forEach((o, i) => {
      all[0].setColorAt(i, c.set(TINT[Math.floor(o.seed * 6)]));
    });
  }
  flock.push({ kind, list, all });
}

/** A thing on the hill: it stands, then it sticks out of the ball and rolls along, half buried after a while. */
const Q = {
  lean: new THREE.Quaternion(),
  turn: new THREE.Quaternion(),
  out: new THREE.Quaternion(),
  now: new THREE.Quaternion(),
};
const [UP, SIDE] = [v(0, 1, 0), v(0, 0, 1)];
const [at, dir, scale] = [v(), v(), v()];
const memory = new Map();
function carried(o) {
  // How it sits on the ball: the place where it was touched, and upright on it.
  let one = memory.get(o);
  if (one) return one;
  const r = radius(o.at);
  const d = v(
    o.x - way(o.at),
    Math.max(0.1 * r, Math.min(o.h * 0.4, MID * r)) - MID * r,
    o.z,
  ).normalize();
  const stand = new THREE.Quaternion()
    .setFromAxisAngle(SIDE, slope(o.at))
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, o.turn));
  const out = new THREE.Quaternion().setFromUnitVectors(UP, d).multiply(stand);
  one = { d, stand, out, base: v(o.x - way(o.at), -MID * r - o.half * slope(o.at) * 0.5, o.z) };
  memory.set(o, one);
  return one;
}
function pose(o, t, s, wide, deep) {
  if (o.at === undefined || t < o.at) {
    const a = slope(t);
    Q.lean.setFromAxisAngle(SIDE, a);
    Q.turn.setFromAxisAngle(UP, o.turn);
    at.set(o.x, -o.half * a * 0.5, o.z);
    // It trembles just before.
    if (o.at !== undefined && o.id && o.at - t < 0.3)
      at.x += 0.02 * o.h * Math.sin(t * 90) * (1 - (o.at - t) / 0.3);
    return m4.compose(at, Q.lean.multiply(Q.turn), scale.set(s * wide, s, s * deep));
  }
  const c = carried(o);
  const d = t - o.at;
  const k = smooth(0, 0.16, d);
  const r = radius(t);
  // The snow closes over it slowly.
  Q.turn.setFromAxisAngle(SIDE, -(turned(t) - turned(o.at)));
  const down = -dir.copy(c.d).applyQuaternion(Q.turn).y;
  const sunk = Math.max(
    o.h * lerp(0.1, 1.02, smooth(o.id ? 0.8 : 0.35, 1.9, d)),
    pressed(o.h, r, down),
  );
  at.copy(c.d).multiplyScalar(r - sunk);
  at.lerp(c.base, 1 - k);
  Q.now.copy(c.stand).slerp(c.out, k);
  at.applyQuaternion(Q.turn).add(dir.set(way(t), MID * r, 0));
  const gone = d > 1.9 ? 0 : 1;
  return m4.compose(
    at,
    Q.turn.multiply(Q.now),
    scale.set(s * wide * gone, s * gone, s * deep * gone),
  );
}

// Snow that flies: soft discs that always face the lens.
const soft = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [
      64 + (hash(i, 1) - 0.5) * 56,
      64 + (hash(i, 2) - 0.5) * 56,
      14 + hash(i, 3) * 20,
    ];
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(255,255,255,.3)');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
})();
const DUST = 420;
const dust = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({
    map: soft,
    color: '#dce9fb',
    transparent: true,
    depthWrite: false,
    fog: false,
  }),
  DUST,
);
const lumps = new THREE.InstancedMesh(
  new THREE.IcosahedronGeometry(1, 1),
  new THREE.MeshStandardMaterial({ color: '#f8fbff', roughness: 0.9 }),
  DUST,
);
dust.frustumCulled = lumps.frustumCulled = false;
lumps.castShadow = true;
scene.add(dust, lumps);
// A cloud ends softly at the ground instead of being cut by it.
const lean = { value: v(0, 1, 0) };
dust.material.onBeforeCompile = (s) => {
  s.uniforms.lean = lean;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float high; uniform vec3 lean;')
    .replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nhigh = dot((instanceMatrix*vec4(transformed,1.)).xyz, lean);',
    );
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float high;')
    .replace(
      '#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.a *= smoothstep(0., .45, high);',
    );
};
const STEP = 0.0065;
const face = new THREE.Quaternion();
function spray(t, from, look) {
  let [i, j] = [0, 0];
  lean.value.set(0, 1, 0).applyAxisAngle(SIDE, -slope(t));
  face.setFromRotationMatrix(new THREE.Matrix4().lookAt(from, look, UP));
  const life = 0.85;
  const put = (mesh, n, place, turn, s) =>
    mesh.setMatrixAt(n, m4.compose(place, turn, scale.setScalar(s)));
  if (t > TAP && t < GLOBE + 0.1)
    for (
      let n = Math.ceil(Math.max(TAP + 0.1, t - life) / STEP);
      n * STEP < Math.min(t, GLOBE);
      n++
    ) {
      const born = n * STEP;
      const d = t - born;
      const [r, now] = [radius(born), radius(t)];
      const a = (k) => hash(n, k);
      const left = n % 2 ? 1 : -1;
      const power = smooth(TAP, TAP + 0.9, born);
      // In radii of the ball at that moment, along the hill.
      const x = way(born) + r * (0.25 + (4 + 8.5 * a(1)) * d * power);
      const y = r * (0.1 + (1.2 + 4.2 * a(2)) * d * power - 7 * d * d);
      const z = left * r * (0.42 + 0.2 * a(3) + (0.8 + 3.4 * a(4) ** 2) * d * power);
      if (y < 0 && d > 0.2 && n % 3) continue;
      at.set((x - way(t)) / now, Math.max(0.02, y / now), z / now).applyAxisAngle(SIDE, -slope(t));
      if (n % 3 === 0) {
        if (i < DUST)
          put(
            dust,
            i++,
            at,
            Q.now.copy(face).multiply(Q.turn.setFromAxisAngle(SIDE, a(5) * TAU)),
            (r / now) * (0.35 + 1.5 * d) * (1 - d / life) ** 0.5 * power,
          );
      } else if (j < DUST)
        put(
          lumps,
          j++,
          at,
          Q.now.setFromAxisAngle(dir.set(a(6) - 0.5, a(7), a(8) - 0.5).normalize(), d * 14),
          (r / now) * (0.02 + 0.075 * a(9) ** 3) * power,
        );
    }
  // A cloud where something is hit.
  for (const o of dishes) {
    const d = t - o.at;
    if (d < 0 || d > 0.75) continue;
    for (let n = 0; n < 10 && i < DUST; n++) {
      const a = (k) => hash(n + o.x, k);
      const [r, now] = [radius(o.at), radius(t)];
      const out = 1 - Math.exp(-d * 5);
      at.set(
        (o.x + r * (6.5 * d + (a(1) - 0.5) * 1.5 * out) - way(t)) / now,
        (o.h * a(2) + r * (0.2 + 1.1 * a(3) * out)) / now,
        (o.z + r * (a(4) - 0.5) * 3.2 * out) / now,
      ).applyAxisAngle(SIDE, -slope(t));
      put(
        dust,
        i++,
        at,
        Q.now.copy(face).multiply(Q.turn.setFromAxisAngle(SIDE, a(5) * TAU)),
        (r / now) * (0.4 + 1.0 * out) * (1 - d / 0.75) ** 0.6,
      );
    }
  }
  dust.count = i;
  lumps.count = j;
  dust.visible = i > 0;
  lumps.visible = j > 0;
  dust.instanceMatrix.needsUpdate = lumps.instanceMatrix.needsUpdate = true;
}

// ---- The cat. Mirrored: it uses its right paw.
const cat = sittingCat(SECONDS);
const DIRTY = new THREE.Color('#8a6a50').getHex();
cat.holder.traverse((o) => {
  if (o.isMesh && !o.isInstancedMesh && o.material.color?.getHex() === DIRTY)
    o.material.color.set('#d8bda2');
});
cat.holder.scale.set(-1, 1, 1);
// What is left of last time lies on its head.
{
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#fbfdff', roughness: 0.85 }),
  );
  const p = cap.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const low = 1 - p.getY(i);
    const k = 1 + 0.14 * Math.sin(a * 3 + 1) * low + 0.07 * Math.sin(a * 7) * low;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) - 0.25 * low * low, p.getZ(i) * k);
  }
  cap.geometry.computeVertexNormals();
  cap.scale.set(0.0185, 0.0125, 0.021);
  cap.position.set(0, 0.0345, -0.001);
  cap.castShadow = cap.receiveShadow = true;
  cat.eyes[0].parent.add(cap);
}
const seat = new THREE.Group();
seat.add(cat.holder);
scene.add(seat);
/** Metres per cat unit, and where the little ball lies for the cat. */
const CAT = 0.18;
const TOY = v(0.12, 0, 0.32);
const toyRadius = R0 / CAT;

// ---- The globe with the ball going round it.
const space = new THREE.Group();
const R = 3;
/** The ball rolls down on our side of the globe and comes back up behind it. */
const AWAY = 0.5;
const AXIS = new THREE.Quaternion().setFromAxisAngle(UP, -AWAY);
const done = { value: 0 };
const { map, rough } = earthMap();
const earth = new THREE.Mesh(
  new THREE.SphereGeometry(R, 160, 110),
  new THREE.MeshStandardMaterial({ map, roughnessMap: rough, roughness: 1 }),
);
earth.receiveShadow = true;
const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, -1.75, 0));
earth.quaternion.copy(TILT);
earth.material.onBeforeCompile = (s) => {
  s.uniforms.done = done;
  s.uniforms.turnBack = {
    value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(TILT)),
  };
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vE; uniform mat3 turnBack;')
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvE = turnBack*normalize(position);',
    );
  s.fragmentShader = s.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      varying vec3 vE; uniform float done; float white;
      float e3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float en(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(e3(i),e3(i+vec3(1,0,0)),f.x),mix(e3(i+vec3(0,1,0)),e3(i+vec3(1,1,0)),f.x),f.y),mix(mix(e3(i+vec3(0,0,1)),e3(i+vec3(1,0,1)),f.x),mix(e3(i+vec3(0,1,1)),e3(i+vec3(1,1,1)),f.x),f.y),f.z); }`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      { vec3 p=normalize(vE); p=vec3(p.x*cos(${AWAY})+p.z*sin(${AWAY}),p.y,-p.x*sin(${AWAY})+p.z*cos(${AWAY})); float a=mod(atan(p.x,p.y),6.2831853); float k=clamp((a-${ROUND.from.toFixed(3)})/${(ROUND.to - ROUND.from).toFixed(3)},0.,1.);
        float w=(.07+.33*pow(k,1.25))*.8*(1.+.3*(en(p*14.)-.5)); float cap=smoothstep(.27,.22,acos(clamp(p.y,-1.,1.))+.1*(en(p*22.)-.5));
        white=max(cap, (1.-smoothstep(w*.93,w,abs(asin(p.z))))*step(${ROUND.from.toFixed(3)},a)*(1.-smoothstep(done-.02,done,a)));
        diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.92,.95,1.)*(.86+.2*en(p*40.)), white); }`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,white);',
    );
};
const air = new THREE.Mesh(
  new THREE.SphereGeometry(R * 1.05, 96, 64),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    vertexShader:
      '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying float e; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); e=dot(n,normalize(-p.xyz)); gl_Position=projectionMatrix*p;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader:
      '#include <logdepthbuf_pars_fragment>\nvarying float e; void main(){\n#include <logdepthbuf_fragment>\n float k=clamp(-e*3.,0.,1.); gl_FragColor=vec4(vec3(.25,.55,1.)*pow(k,1.6)*.9,1.); }',
  }),
);
const moonSize = { value: 1 };
const comet = new THREE.Group();
comet.add(makeBall(moonSize));
space.add(earth, air, comet);
scene.add(space);

// ---- In front of the cat, one unit is a cat unit. The big one comes from behind.
const close = new THREE.Group();
const closeSize = { value: CAT };
const field = makeSnow(closeSize, { value: -1e5 });
const giant = new THREE.Group();
const giantSize = { value: 37 };
giant.add(makeBall(giantSize));
close.add(field, giant);
scene.add(close);
/** Half the world sticks in it. */
function stud(holder, count, scaleOf, seed) {
  const c = new THREE.Color();
  const towers = block(500);
  for (const kind of ['pine', 'cabin', 'block']) {
    const n = Math.round(count * { pine: 0.5, cabin: 0.2, block: 0.3 }[kind]);
    const model = kind === 'block' ? towers : DOZEN[kind];
    for (const p of model.isGroup ? model.children : [model]) {
      const one = new THREE.InstancedMesh(p.geometry, p.material, n);
      one.castShadow = one.receiveShadow = true;
      one.frustumCulled = false;
      for (let i = 0; i < n; i++) {
        const y = 1 - (2 * (i + 0.5)) / n;
        const a = i * 2.39996 + seed + kind.length;
        const w = Math.sqrt(1 - y * y);
        dir.set(w * Math.cos(a), y, w * Math.sin(a));
        const s = scaleOf(kind, hash(i, seed + kind.length));
        const flat = kind === 'block' ? 0.34 : 1;
        Q.now.setFromUnitVectors(UP, dir);
        one.setMatrixAt(
          i,
          m4.compose(at.copy(dir).multiplyScalar(0.965), Q.now, scale.set(s * flat, s, s * flat)),
        );
        if (kind === 'block') one.setColorAt(i, c.set(TINT[i % 6]));
      }
      holder.add(one);
    }
  }
}
stud(comet, 70, (kind, a) => (kind === 'block' ? 0.2 + 0.3 * a : 0.16 + 0.1 * a), 1);
stud(giant, 230, (kind, a) => (kind === 'block' ? 0.1 + 0.2 * a : 0.08 + 0.06 * a), 3);
const GIANT = 9;
/** It ends where its snow touches the back of the cat. */
const STOP = -6.6;

/** Everything at one moment, and the camera. */
function place(time) {
  const t = time >= CLEAR ? time - SECONDS : time;
  const onHill = t < GLOBE;
  const onGlobe = t >= GLOBE && t < BACK;
  hill.visible = onHill;
  space.visible = onGlobe;
  close.visible = t >= BACK;
  night.value = onGlobe ? 1 : 0;
  dim.value = 1;
  sun.intensity = 2.75;
  dome.intensity = 0.4;
  scene.environmentIntensity = 0.5;
  sky.rotation.y = 0;
  const wave = (n) => Math.sin(time * 61 + n * 2.1) + Math.sin(time * 97 + n * 4.7);
  const p = paw(time);
  const toy = [TOY.x + p.at[0], toyRadius * MID + p.at[1], TOY.z + p.at[2]];
  if (onHill) {
    const r = radius(t);
    const a = slope(t);
    const c = camera(t);
    size.value = r;
    gone.value = way(t) / r;
    hill.rotation.z = -a;
    metres.scale.setScalar(1 / r);
    metres.position.x = -way(t) / r;
    ball.position.set(0, MID, 0);
    ball.rotation.z = -turned(t);
    middle.set(1.5, 0, 0);
    scene.fog.density = lerp(0.0035, 0.012, smooth(3, 8, t));
    for (const d of dishes) {
      pose(d, t, d.h, 1, 1).decompose(d.mesh.position, d.mesh.quaternion, d.mesh.scale);
      d.mesh.visible = t - d.at < 1.9 && d.h / r > 0.004;
    }
    for (const { kind, list, all } of flock) {
      list.forEach((o, i) => {
        const w = kind === 'block' ? (o.half * 1.35) / o.h : 1;
        pose(o, t, o.h, w, w);
        for (const one of all) one.setMatrixAt(i, m4);
      });
      for (const one of all) one.instanceMatrix.needsUpdate = true;
    }
    // The cat, upright on the slope.
    seat.visible = r < 0.6;
    const s = CAT / r;
    seat.scale.setScalar(s);
    seat.rotation.set(0, Math.PI / 2, 0);
    // Its toy lies where the ball started.
    const start = v((R0 / GROW - way(t)) / r, 0, 0).applyAxisAngle(SIDE, -a);
    // Mirrored and turned: local z goes along +x, local x along +z.
    seat.position.copy(start).add(v(-TOY.z * s, 0, -TOY.x * s));
    const see = smooth(TAP + 0.1, TAP + 0.7, t);
    cat.pose({
      at: toy,
      press: p.press,
      // It looks at us, then after its ball.
      look: [lerp(0.68 - 0.3 * smooth(0.1, 0.4, t), 0.1, see), lerp(-0.05, -0.25, see)],
      lid: lerp(0.52, 0.3, see),
      sly: 0.3,
      tilt: 0.06,
      t,
    });
    const from = v(...c.from);
    const look = v(...c.look);
    let shake = 0.018 * smooth(3, 8, t);
    for (const d of dishes)
      if (t > d.at) shake += 0.05 * Math.exp(-(t - d.at) * 9) * smooth(1, 4, d.at);
    from.add(v(wave(1), wave(2), wave(3)).multiplyScalar(shake * 0.5));
    look.add(v(wave(4), wave(5), wave(6)).multiplyScalar(shake * 0.4));
    spray(t, from, look);
    return { from, look, focus: v(0, 1.1, 0), open: c.open, fov: c.fov };
  }
  dust.visible = lumps.visible = false;
  if (onGlobe) {
    const a = orbit(t);
    const s = ballOnGlobe(a) * R;
    done.value = a;
    const far = R + s * 0.88;
    comet.position.set(Math.sin(a) * far, Math.cos(a) * far, 0).applyQuaternion(AXIS);
    comet.scale.setScalar(s);
    comet.quaternion.copy(AXIS).multiply(Q.turn.setFromAxisAngle(SIDE, -a * 7));
    middle.set(0, 0, 0);
    scene.fog.density = 0;
    scene.environmentIntensity = 0.25;
    sun.intensity = 3.2;
    dome.intensity = 0.35;
    seat.visible = true;
    seat.scale.setScalar(0.62);
    seat.rotation.set(0, Math.PI / 2 - 0.55, 0);
    seat.position.set(0, R - 0.03, 0).add(v(0.45, 0, 0.1));
    // It watches the ball go, then it has better things to do.
    const u = (t - GLOBE) / (BACK - GLOBE);
    const bored = smooth(0.25, 0.5, u);
    cat.pose({
      at: [0.3, 0.1, 0.32],
      press: 0,
      look: [lerp(0.35, -0.5, bored), lerp(-0.45, 0.05, bored)],
      lid: lerp(0.25, 0.6, bored),
      sly: 0.25,
      t,
    });
    const near = 1 - smooth(GLOBE, GLOBE + 0.45, t);
    return {
      from: v(1.5 * near, 0.4 + 2 * near, 27 - 16 * near),
      look: v(0, 0.4 + 1.6 * near, 0),
      focus: v(0, 0, 2),
      open: 0.02,
      fov: 36,
    };
  }
  // Face to face with the cat.
  const k = rise(t);
  const dark = shade(t);
  seat.visible = true;
  seat.scale.setScalar(1);
  seat.rotation.set(0, 0, 0);
  seat.position.set(-0.34, 0, 0.92);
  closeSize.value = CAT;
  middle.set(0, 1, 0);
  scene.fog.density = 0.004;
  const back = lerp(-62, STOP, k);
  giant.scale.setScalar(GIANT);
  giant.position.set(lerp(-2.5, 0, k), lerp(-GIANT * 1.1, GIANT * MID, smooth(0, 0.5, k)), back);
  giant.rotation.set((back / GIANT) * 1.0 + 0.3, 0, 0);
  dim.value = 1 - 0.3 * dark;
  sun.intensity = lerp(2.75, 0.9, dark);
  dome.intensity = lerp(0.4, 0.5, dark);
  scene.environmentIntensity = lerp(0.5, 0.4, dark);
  const oh = smooth(OH, OH + 0.12, t);
  const turn = smooth(OH + 0.25, OH + 0.5, t);
  cat.pose({
    at: [0.3, 0.12, 0.3],
    press: 0,
    look: [lerp(0.1 * Math.sin((t - BACK) * 2.2), 0, oh) + 0.0 * turn, lerp(-0.04, 0.42, turn)],
    tilt: 0.05 * (1 - oh),
    // So pleased with herself. Fully shut, the lids look like two eggs.
    lid: lerp(lerp(0.5, 0.58, smooth(BACK + 0.25, BACK + 0.5, t)), 0, oh),
    sly: lerp(0.28, 0, oh),
    bob: 0.05 * oh * Math.exp(-(t - OH) * 5),
    t,
  });
  const shake = 0.006 * smooth(BACK + 0.1, BACK + 1, t) + 0.05 * k ** 2;
  const from = v(1.0, 1.35, 6.6);
  const look = v(-0.02, 1.95, 0);
  from.add(v(wave(1), wave(2), 0).multiplyScalar(shake));
  look.add(v(wave(4), wave(5), 0).multiplyScalar(shake));
  return { from, look, focus: v(0, 1.4, 0.4), open: 0.03, fov: 40 };
}

const draw = lens({
  renderer,
  scene,
  W,
  H,
  SECONDS,
  SAMPLES: 28,
  lights,
  place,
  near: 0.05,
  far: 9e4,
});
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');

function text(words, y, tall, fill, pop = 0, alpha = 1) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${tall}px "Arial Black", Arial`;
  g.translate(W / 2, y);
  const fit = Math.min(1, 940 / g.measureText(words).width);
  g.scale(fit * (1 + pop), fit * (1 + pop));
  g.shadowColor = 'rgba(8,20,50,.45)';
  g.shadowBlur = 24;
  g.lineWidth = tall * 0.17;
  g.strokeStyle = '#13203f';
  g.strokeText(words, 0, 0);
  g.shadowBlur = 0;
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
function picture(time) {
  const t = draw(time);
  g.drawImage(renderer.domElement, 0, 0);
  // Buried: nothing but white, then the powder settles.
  const white =
    t < CLEAR ? smooth(WHUMP - 0.1, WHUMP, t) : 1 - smooth(CLEAR + 0.05, CLEAR + 0.75, t);
  if (white > 0) {
    g.globalAlpha = white;
    g.fillStyle = '#f4f8ff';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
  const seen = t < BACK ? 1 - smooth(BACK - 0.12, BACK, t) : smooth(CLEAR + 0.5, CLEAR + 0.9, t);
  const last = WORDS.findLast((w) => t >= w.at);
  const d = last && t < BACK ? t - last.at : 9;
  text(label(t), 250, 168, '#ffffff', 0.1 * Math.exp(-d * 9), seen);
  if (last && d < 0.95 && t < GLOBE)
    text(last.name, 388, 82, '#ffd23c', 0.35 * Math.exp(-d * 12), 1 - smooth(0.75, 0.95, d));
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(6.3);
recorder(canvas, picture);
window.ready = true;
