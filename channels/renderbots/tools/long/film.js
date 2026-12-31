/** Film 036: one cat, from her face to the horizon, around the Earth and back to her own tail. */
import * as THREE from 'three';
import { furry, head, ORANGE, STRIPE, WHITE } from '/domino/cat.js';
import { church, house, makeCity, taxi } from '/domino/city.js';
import { makeGround } from '/domino/ground.js';
import { lid, turned } from '/kit/lid.js';
import { clamp, lerp, popped, show, smooth, studio, v, W, words } from '/kit/studio.js';
import { duck } from '/snow/props.js';
import { earthMap } from '/table/earth.js';
import { BOOP, GAP, label, round, SECONDS, SLOPE, START, TIMES, thick, way } from './model.mjs';
import { beach, boats, bridge, clouds, garden, island, lighthouse, people } from './props.js';

const TAU = Math.PI * 2;
const near = (a, b, k) => clamp((k - a) / (b - a));
const s = studio({ fine: 2, more: { logarithmicDepthBuffer: true } });
const { renderer, scene, sun, dome } = s;
/** Everything on the ground hangs in here and is drawn in heights of the picture. */
const world = new THREE.Group();
const space = new THREE.Group();
scene.add(world, space);

// ---- Sky of the day; above the clouds it is black with stars.
const HAZE = new THREE.Color('#f2dcc4');
scene.fog = new THREE.FogExp2(HAZE, 0.002);
const SUN = v(-0.62, 0.66, 0.75).normalize();
const night = { value: 0 };
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(5e4, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { sun: { value: SUN }, haze: { value: HAZE }, night },
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, haze; uniform float night;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.45,.66,.95), smoothstep(.0,.28,y)); c=mix(c, vec3(.17,.42,.86), smoothstep(.25,.9,y));
        float s=max(dot(e,sun),0.); c+=vec3(1.,.8,.5)*pow(s,8.)*.18;
        float cl=smoothstep(.5,.76,fbm(e.xz/(y+.18)*1.4+3.))*smoothstep(.03,.2,y);
        c=mix(c, vec3(1.1,1.02,.98), cl*.8);
        vec3 q=e*90., id=floor(q); float a=h3(id); vec3 f=fract(q)-.5-(vec3(h3(id+3.),h3(id+7.),h3(id+11.))-.5)*.6;
        vec3 dark=vec3(.006,.008,.022)+step(.955,a)*exp(-dot(f,f)*170.)*vec3(1.,.95,.85)*2.4*(.4+a)+vec3(.05,.03,.1)*fbm(e.xy*3.+e.z)*.5;
        gl_FragColor=vec4(mix(c,dark,night),1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
{
  const only = new THREE.Scene();
  only.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(only, 0, 0.1, 1e5).texture;
}
scene.add(sky);
const middle = v();
const lights = [
  { light: sun, dir: SUN, wide: 0.08, centre: middle, reach: 8 },
  { light: dome, dir: v(0.3, 1, 0.5), wide: 1.1, centre: middle, reach: 8 },
];

// ---- Her body: a cone on its side. Hair and stripes grow with it, so she is one cat and not a wall.
const coat = (_p, along, belly) =>
  ORANGE.clone()
    .lerp(STRIPE, near(0.1, 0.75, Math.sin(along)) * 0.82)
    .lerp(WHITE, belly);
function body(from, to) {
  const [rings, sides] = [Math.round(Math.log(to / from) * 34), 72];
  const count = (rings + 1) * (sides + 1);
  const [at, rest, hair] = [
    new Float32Array(count * 3),
    new Float32Array(count * 3),
    new Float32Array(count * 2),
  ];
  const index = [];
  for (let i = 0; i <= rings; i++) {
    const far = from * (to / from) ** (i / rings);
    const r = far * SLOPE;
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      const a = (j / sides) * TAU;
      // She lies on the ground: a little flat below.
      const y = r * (0.94 + Math.max(-0.92, Math.sin(a)));
      at.set([far, y, r * Math.cos(a)], k * 3);
      rest.set([Math.log(far) / SLOPE, Math.sin(a), Math.cos(a)], k * 3);
      hair.set([r, 0.56], k * 2);
      if (i < rings && j < sides)
        index.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('rest', new THREE.BufferAttribute(rest, 3));
  g.setAttribute('coat', new THREE.BufferAttribute(hair, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = furry(
    g,
    (p) => {
      const r = p.x * SLOPE;
      const a = Math.atan2(p.y - 0.94 * r, p.z);
      const along = Math.log(p.x) / SLOPE;
      return coat(
        p,
        along * 4.6 + Math.sin(a * 2) * 0.9 + Math.sin(a * 5) * 0.25,
        near(-0.6, -0.8, Math.sin(a)),
      );
    },
    { long: 0.13, dense: 22, layers: 22, bends: true },
  );
  for (const o of m.children) o.frustumCulled = false;
  return m;
}
const egg = (sx, sy, sz, n = 72) =>
  new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(sx, sy, sz);
const FUR = { long: 0.026, dense: 125, layers: 20 };
const SHORT = { long: 0.013, dense: 330, layers: 13, root: 0.7 };
const put = (o, x, y, z) => {
  o.position.set(x, y, z);
  return o;
};
const _R = START * SLOPE;

// ---- Her front: she lies like a sphinx and looks at us.
const front = new THREE.Group();
const trunk = body(START, 9000);
trunk.position.x = -START;
front.add(
  trunk,
  put(
    furry(
      egg(0.17, 0.205, 0.198),
      (p) =>
        coat(
          p,
          p.x * 27 + 2.2 + Math.sin(p.y * 9),
          near(-0.02, -0.1, p.x) * near(0.13, 0.06, Math.abs(p.z)) + near(-0.1, -0.15, p.y),
        ),
      FUR,
    ),
    0.01,
    0.19,
    0,
  ),
);
const _legs = [-1, 1].map((side) => {
  const leg = new THREE.Group();
  leg.add(
    put(
      furry(
        new THREE.CapsuleGeometry(0.048, 0.2, 14, 40).rotateZ(Math.PI / 2),
        (p) => coat(p, p.x * 42 + 1, near(-0.02, -0.06, p.x)),
        { ...FUR, long: 0.016, dense: 210 },
      ),
      -0.17,
      0.052,
      0,
    ),
    put(
      furry(egg(0.07, 0.046, 0.06, 44), () => WHITE.clone(), SHORT),
      -0.3,
      0.046,
      0,
    ),
  );
  for (const z of [-0.034, 0, 0.034])
    leg.add(
      put(
        furry(egg(0.026, 0.024, 0.018, 28), () => WHITE.clone(), { ...SHORT, long: 0.008 }),
        -0.358,
        0.03,
        z,
      ),
    );
  leg.position.z = side * 0.105;
  front.add(leg);
  return leg;
});
const { group: face, eyes } = head(1.25);
face.scale.setScalar(5.6);
const neck = new THREE.Group();
neck.position.set(-0.13, 0.4, 0.02);
face.position.y = 0.04;
neck.add(face);
front.add(neck);
const lids = eyes.map((eye) => lid(eye));
world.add(front);

// ---- Her other end, turned round: it comes from behind her.
const rear = new THREE.Group();
const other = body(START, 9000);
other.position.x = -START;
rear.add(
  other,
  put(
    furry(
      egg(0.17, 0.205, 0.198),
      (p) => coat(p, p.x * 27 + 2.2 + Math.sin(p.y * 9), near(-0.1, -0.15, p.y)),
      FUR,
    ),
    0.01,
    0.19,
    0,
  ),
);
for (const side of [-1, 1])
  rear.add(
    put(
      furry(egg(0.17, 0.16, 0.075), (p) => coat(p, p.x * 20 + p.y * 14, 0), FUR),
      0.03,
      0.16,
      side * 0.165,
    ),
    put(
      furry(egg(0.1, 0.042, 0.052, 40), () => WHITE.clone(), SHORT),
      -0.09,
      0.042,
      side * 0.2,
    ),
  );
rear.rotation.y = Math.PI;
rear.position.x = -GAP;
world.add(rear);
/** The tail is bent anew in every picture: rings along a curve, hairs stay where they are. */
const tail = (() => {
  const [rings, sides] = [80, 26];
  const n = (rings + 1) * (sides + 1);
  const g = new THREE.BufferGeometry();
  const [rest, hair] = [new Float32Array(n * 3), new Float32Array(n * 2)];
  const index = [];
  const long = 0.8;
  const wide = (u) => 0.043 * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (u - 0.93) / 0.07) ** 2));
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      const a = (j / sides) * TAU;
      rest.set([(i / rings) * long, 0.043 * Math.cos(a), 0.043 * Math.sin(a)], k * 3);
      hair.set([1, i / rings > 0.86 ? 0.68 : 0.42], k * 2);
      if (i < rings && j < sides)
        index.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
    }
  g.setAttribute('position', new THREE.BufferAttribute(rest.slice(), 3));
  g.setAttribute('rest', new THREE.BufferAttribute(rest, 3));
  g.setAttribute('coat', new THREE.BufferAttribute(hair, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = furry(g, (p) => coat(p, p.x * 30, near(0.68, 0.71, p.x)), {
    long: 0.03,
    dense: 130,
    layers: 20,
    bends: true,
  });
  for (const o of m.children) o.frustumCulled = false;
  const at = g.attributes.position;
  const normal = g.attributes.normal;
  world.add(m);
  return (points) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => v(...p)));
    const frame = curve.computeFrenetFrames(rings, false);
    const c = v();
    for (let i = 0; i <= rings; i++) {
      const u = i / rings;
      curve.getPointAt(u, c);
      const r = wide(u);
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * TAU;
        const q = frame.normals[i]
          .clone()
          .multiplyScalar(Math.cos(a))
          .addScaledVector(frame.binormals[i], Math.sin(a));
        const k = i * (sides + 1) + j;
        at.setXYZ(k, c.x + q.x * r, c.y + q.y * r, c.z + q.z * r);
        normal.setXYZ(k, q.x, q.y, q.z);
      }
    }
    at.needsUpdate = normal.needsUpdate = true;
  };
})();

// ---- The ground: deck, garden, town; behind her the sea.
const size = { value: 1 };
const ground = makeGround(size, {
  beyond: `if (p.x < -9.) {
      float shore = -26. + 5.*sin(p.y*.11) + 9.*sin(p.y*.021);
      float wave = fine(p*vec2(.5,1.3)) * .6 + fine(p*vec2(.07,.19)+3.) * .6 + fine(p*vec2(.011,.023)+5.) * .5;
      vec3 sand = lin(vec3(.94,.84,.64)*(.93+.12*fine(p*5.)));
      vec3 sea = mix(lin(vec3(.10,.62,.70)), lin(vec3(.03,.30,.58)), smoothstep(shore, shore-90., p.x)) * (.7+.45*wave);
      sea += smoothstep(1.12,1.32,wave)*.35;
      float foam = smoothstep(2.2,0.,abs(p.x-shore+1.2*sin(p.y*.9)));
      c = mix(c, sand, smoothstep(-9.,-13.,p.x));
      if (p.x < shore) { c = sea; shiny = .22; }
      c = mix(c, vec3(.95), foam*.8);
    }`,
});
scene.add(ground);

// ---- What stands beside her.
const things = [];
const stand = (o, x, z, big, turn = 0) => {
  o.position.set(x, 0, z);
  o.rotation.y = turn;
  world.add(o);
  things.push({ o, x, big });
  return o;
};
const side = (x) => thick(Math.abs(x)) * 1.25;
garden(stand, side);
people(stand, side);
beach(stand, side);
stand(house('#f1e2c4'), 24, -side(24) - 9, 9, 0.1);
stand(house('#c9dfe2'), 41, -side(41) - 9, 9, -0.06);
stand(house('#efc9b4'), 34, side(34) + 11, 9, 3.2);
stand(church(), 62, -side(62) - 14, 22, 0.2);
for (const [x, z, a] of [
  [47, 1.2, 0.1],
  [58, 1.35, 3.2],
  [83, 1.2, 0.05],
  [96, -1.35, 0],
  [119, 1.25, 3.1],
])
  stand(taxi(), x, Math.sign(z) * side(x) * Math.abs(z) + Math.sign(z) * 1.5, 3, a);
const road = bridge(145, thick(145));
world.add(road.o);
things.push({ o: road.o, x: 145, big: 40 });
world.add(
  makeCity(
    (x, z, r) =>
      x > 0 &&
      Math.abs(z) - r > thick(x) * 1.35 + 3 &&
      Math.abs(x - 145) > r + 22 &&
      !(z > 0 && z < x * 0.55),
  ),
);
stand(lighthouse(), -60, -side(60) - 16, 26);
stand(island(1), -120, -side(120) - 26, 30);
stand(island(2), -330, -side(330) - 60, 60).scale.setScalar(2.2);
stand(island(3), -900, -side(900) - 150, 160).scale.setScalar(6);
boats(stand, side);
const bath = stand(duck(), -205, side(205) + 14, 30, 2.4);
bath.scale.setScalar(26);
const veil = clouds(scene);

// ---- Space: the Earth and the ring she makes of herself.
const { map } = earthMap();
const globe = new THREE.Mesh(
  new THREE.SphereGeometry(1, 128, 96),
  new THREE.MeshStandardMaterial({ map, roughness: 0.92 }),
);
const airs = new THREE.Mesh(
  new THREE.SphereGeometry(1.045, 96, 64),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    vertexShader:
      'varying vec3 n, e; void main(){ n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); e=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader:
      'varying vec3 n, e; void main(){ float k=pow(clamp(-dot(n,e),0.,1.),1.6); gl_FragColor=vec4(vec3(.25,.55,1.)*k*1.6,1.); }',
  }),
);
const belt = (() => {
  // Two round ends that almost meet: her face on the right, her other end on the left.
  const [first, last] = [0.27, TAU - 0.17];
  const [rings, sides] = [420, 44];
  const n = (rings + 1) * (sides + 1);
  const [at, rest, hair] = [
    new Float32Array(n * 3),
    new Float32Array(n * 3),
    new Float32Array(n * 2),
  ];
  const index = [];
  const colour = [];
  for (let i = 0; i <= rings; i++) {
    // More rings at the ends, where she is round.
    const u = i / rings;
    const a = lerp(first, last, u - (0.94 / TAU) * Math.sin(u * TAU));
    const end = clamp(Math.min(a - first, last - a) / 0.13);
    const r = 0.135 * Math.sqrt(1 - (1 - end) ** 2) + 0.0006;
    for (let j = 0; j <= sides; j++) {
      const b = (j / sides) * TAU;
      const k = i * (sides + 1) + j;
      const out = 1 + r * 0.72 + r * Math.cos(b);
      at.set([Math.sin(a) * out, r * Math.sin(b), Math.cos(a) * out], k * 3);
      rest.set([a / 0.11, Math.cos(b), Math.sin(b)], k * 3);
      hair.set([r, 0.42], k * 2);
      colour.push([a, b]);
      if (i < rings && j < sides)
        index.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('rest', new THREE.BufferAttribute(rest, 3));
  g.setAttribute('coat', new THREE.BufferAttribute(hair, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  let i = 0;
  const m = furry(
    g,
    (p) => {
      const [a, b] = colour[i++];
      return coat(p, a * 34 + Math.sin(b * 2) * 0.8, near(-0.5, -0.8, Math.cos(b)));
    },
    { long: 0.22, dense: 15, layers: 22, bends: true },
  );
  for (const o of m.children) o.frustumCulled = false;
  return m;
})();
/** Her face, as big as a continent, and the tail over there. */
const ends = (() => {
  const { group: big, eyes: looks } = head(1.25);
  big.scale.setScalar(6.2);
  for (const e of looks) {
    e.rotation.set(0.02, -0.42, 0);
    lid(e).rotation.x = turned(0.34);
  }
  const front = new THREE.Group().add(big);
  front.rotation.y = 0.31;
  big.position.set(0, 0.05, 1.17);
  big.rotation.set(0.02, -0.62, 0, 'YXZ');
  const curve = new THREE.CatmullRomCurve3([
    v(0, 0, 0),
    v(0.05, 0.06, 0.05),
    v(0.045, 0.16, 0.08),
    v(-0.01, 0.23, 0.08),
  ]);
  const g = new THREE.TubeGeometry(curve, 60, 0.032, 24);
  const [at, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < at.count; i++) {
    // Round at the tip.
    const k = Math.sqrt(1 - clamp((uv.getX(i) - 0.88) / 0.12) ** 2);
    const c = curve.getPointAt(clamp(uv.getX(i)));
    at.setXYZ(i, ...['X', 'Y', 'Z'].map((x) => lerp(c[x.toLowerCase()], at[`get${x}`](i), k)));
  }
  let n = 0;
  const flag = furry(
    g,
    (p) => {
      const u = uv.getX(n++ % at.count);
      return coat(p, u * 24, near(0.72, 0.78, u));
    },
    { long: 0.022, dense: 150, layers: 18 },
  );
  flag.position.set(-0.05, 0.06, 1.13);
  const back = new THREE.Group().add(flag);
  back.rotation.y = -0.2;
  return [front, back];
})();
const turning = new THREE.Group().add(globe, belt, ...ends);
space.add(turning, airs);
globe.rotation.y = -1.9;

// ---- The camera, in units of the way: how far beside, above and before her.
const mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
/** Close to her face, and behind it her back, as far as one can see. */
const FACE = { from: [-1.42, 1.08, 0.86], look: [0.5, 0.5, -0.06], fov: 47, open: 0.008 };
const ALONG = [
  // way, beside, above, away, look ahead, look up, fov
  [0, -1.7, 1.5, 3.0, 0.9, 0.75, 44],
  [1.2, -2.3, 1.5, 3.1, 1.2, 0.8, 46],
  [7, -1.9, 1.7, 3.6, 0.7, 0.9, 46],
  [30, -1.3, 1.9, 4.1, 0.5, 1.05, 46],
  [150, -2.4, 1.9, 3.7, 0.9, 1.1, 48],
  [600, -2.0, 2.6, 4.2, 0.7, 0.9, 50],
  [3300, -2.2, 4.6, 4.6, 0.9, 0.5, 52],
];
const HOME = [
  [0, 1.2, 1.25, 3.1, -0.5, 0.8, 44],
  [6, 1.5, 1.4, 3.5, -0.6, 0.85, 46],
  [40, 1.5, 1.6, 3.9, -0.6, 0.9, 46],
  [220, 1.9, 1.7, 4.0, -0.7, 0.9, 48],
  [2600, 2.0, 4.4, 4.6, -0.8, 0.5, 52],
];
function along(list, x) {
  const u = Math.log(x + START);
  let i = 0;
  while (i < list.length - 2 && x > list[i + 1][0]) i++;
  const [a, b] = [Math.log(list[i][0] + START), Math.log(list[i + 1][0] + START)];
  return mix(list[i], list[i + 1], smooth(a, b, u) * 0.5 + 0.5 * clamp((u - a) / (b - a)));
}
function shot(t) {
  const x = way(t);
  const S = 0.25 * (x + START);
  if (t < TIMES.space) {
    const [, beside, up, away, ahead, high, fov] = along(ALONG, x);
    const far = {
      from: [x + beside * S, up * S, away * S],
      look: [x + ahead * S, high * S, 0],
      fov,
      open: 0.009 * S,
    };
    const k = smooth(0.02, 2.2, t);
    return {
      S,
      from: mix(FACE.from, far.from, k),
      look: mix(FACE.look, far.look, k),
      fov: lerp(FACE.fov, far.fov, k),
      open: lerp(FACE.open, far.open, k),
    };
  }
  const [, beside, up, away, ahead, high, fov] = along(HOME, x);
  const here = -GAP - x;
  const far = {
    from: [here + beside * S, up * S, away * S],
    look: [here + ahead * -S * 0.4, high * S, 0],
    fov,
    open: 0.009 * S,
  };
  const k = smooth(TIMES.home - 1.5, SECONDS - 0.15, t);
  return {
    S,
    from: mix(far.from, FACE.from, k),
    look: mix(far.look, FACE.look, k),
    fov: lerp(far.fov, FACE.fov, k),
    open: lerp(far.open, FACE.open, k),
  };
}

function place(t) {
  const above = t >= TIMES.space && t < TIMES.land - 0.35;
  world.visible = ground.visible = !above;
  space.visible = above;
  night.value = above ? 1 : 0;
  scene.environmentIntensity = above ? 0.1 : 0.55;
  sun.intensity = above ? 3.2 : 2.7;
  dome.intensity = above ? 0.25 : 0.9;
  veil.eye.set(0, 0, 3);
  if (above) veil(t);
  if (above) {
    scene.fog.density = 0;
    // The Earth turns under us, and she never ends.
    const k = round(t);
    const u = smooth(TIMES.down - 0.75, TIMES.land - 0.25, t);
    // A little too far first, so that one sees her whole face, then back to the gap.
    const peek = 0.17 * smooth(TIMES.down - 1.6, TIMES.down - 0.7, t) * (1 - u);
    turning.rotation.set(0, -TAU * k + 0.35 * (1 - k) - peek, 0);
    middle.set(0, 0, 0);
    const wide = 6.4 - 1.2 * smooth(TIMES.space, TIMES.down, t);
    const away = lerp(wide, 1.75, u ** 1.6);
    const tip = lerp(0.42, 0.1, u);
    return {
      from: [Math.sin(-0.18 * (1 - u)) * away, Math.sin(tip) * away, Math.cos(tip) * away],
      look: [0, lerp(0.12, 0.02, u), 0],
      fov: 34,
      open: 0.004,
    };
  }
  const c = shot(t);
  // She is alive: she breathes, blinks and watches the tip of her tail.
  const loop = t > TIMES.land ? t - SECONDS : t;
  const breath = Math.sin((t / SECONDS) * TAU * 7);
  const seen =
    smooth(BOOP - SECONDS - 0.5, BOOP - SECONDS - 0.15, loop) * (1 - smooth(0.25, 0.7, loop));
  neck.position.y = 0.4 + 0.004 * breath;
  neck.rotation.set(0.06 + 0.05 * seen, -0.72 - 0.12 * seen, 0.05 * seen, 'YXZ');
  // Never in the first second: a shut eye at the edge of the picture reads as an orange ball.
  const blink = Math.max(0, 1 - Math.abs(loop + 0.3) / 0.12);
  const shut = clamp(0.36 - 0.12 * seen + blink * 0.7);
  lids.forEach((l) => {
    l.rotation.set(turned(shut), 0, 0);
  });
  eyes.forEach((e, i) => {
    e.rotation.set(0.1 + 0.12 * seen, (i ? 1 : -1) * 0.13 - 0.42 * seen, 0);
  });
  // The tail feels its way to her nose, touches it, and leaves as if nothing had happened.
  const reach = smooth(TIMES.home - 0.5, BOOP, t) * (1 - smooth(BOOP + 0.3, SECONDS - 0.15, t));
  const wag = Math.sin((t / SECONDS) * TAU * 9);
  const tip = mix([-0.75, 0.2 + 0.05 * wag, 0.42], [-0.36, 0.405, 0.285], reach);
  tail([
    [-GAP - 0.02, 0.3, 0.02],
    [-GAP + 0.13, 0.34 + 0.02 * wag, 0.1],
    [lerp(-0.86, -0.8, reach), lerp(0.2, 0.24, reach), 0.3 + 0.05 * wag * (1 - reach)],
    [lerp(-0.8, -0.56, reach), lerp(0.14, 0.26, reach), lerp(0.4, 0.36, reach)],
    tip,
  ]);
  road.drive(t);
  world.scale.setScalar(1 / c.S);
  size.value = c.S;
  scene.fog.density = 0.0016 * Math.min(c.S, 9 + 0.012 * c.S);
  for (const { o, x, big } of things)
    o.visible = Math.abs(x - c.from[0]) < 60 * c.S + big && big / c.S > 0.02;
  front.visible = c.from[0] > -400;
  rear.visible = c.from[0] < 60 && (t < 2.6 || t > TIMES.space);
  const from = v(...c.from).divideScalar(c.S);
  const look = v(...c.look).divideScalar(c.S);
  veil.eye.copy(from);
  veil(t);
  middle.set(look.x, 0.6, 0);
  ground.position.set(look.x, 0, 0);
  // Sharp is the side of her that we see.
  const sharp = look
    .clone()
    .setZ(t < 0.6 || t > SECONDS - 1.2 ? 0.2 / c.S : (0.1 * (Math.abs(c.look[0]) + START)) / c.S);
  return { from, look, focus: sharp.toArray(), fov: c.fov, open: c.open / c.S };
}

function over(g, t) {
  const land = TIMES.land + 0.1;
  const white = Math.max(
    smooth(TIMES.up + 0.48, TIMES.space, t) * (1 - smooth(TIMES.space, TIMES.space + 0.25, t)),
    smooth(TIMES.down - 0.02, TIMES.land - 0.35, t) *
      (1 - smooth(TIMES.land - 0.35, TIMES.land, t)),
  );
  if (white > 0) {
    g.fillStyle = `rgba(250,248,245,${white})`;
    g.fillRect(0, 0, W, 1920);
  }
  const ask = 1 - smooth(2.1, 2.4, t) + smooth(SECONDS - 0.35, SECONDS - 0.1, t);
  words(g, 'HOW LONG IS', W / 2, 190, 118, '#ffffff', { alpha: ask });
  words(g, 'THIS CAT?', W / 2, 322, 150, '#ffd23c', { alpha: ask });
  const count = smooth(2.3, 2.5, t) * (1 - smooth(SECONDS - 0.6, SECONDS - 0.35, t));
  const done = t > land;
  words(g, label(t), W / 2, 250, 168, done ? '#ffd23c' : '#ffffff', {
    alpha: count,
    pop: popped(t, land),
  });
}

show({ studio: s, SECONDS, lights, place, over, cover: 0.3, samples: 16, near: 0.02, far: 1e5 });
