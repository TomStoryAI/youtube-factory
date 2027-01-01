/** Film 044: a hundred mice steal a sleeping cat. */
import * as THREE from 'three';
import { anyCat } from '/bed/cats.js';
import { house, makeCity, taxi } from '/domino/city.js';
import { makeGround } from '/domino/ground.js';
import { box, group, mesh, one, std } from '/kit/solids.js';
import { hash, show, studio, v } from '/kit/studio.js';
import { makeHamster } from '/wheel/hamster.js';
import { wholeCow } from '/zoo/cow.js';
import { FACE, groom, MOUTH, seatNose, skinAt } from './groom.js';
import { crowd } from './mice.js';
import {
  AMAZED,
  BOARD,
  CARRIED,
  COUNTER,
  COW,
  CRATE,
  clamp,
  FREEZE,
  GUARD,
  lerp,
  M,
  METRE,
  MICE,
  PAT,
  POST,
  ROAD,
  SECONDS,
  STALL,
  smooth,
  spot,
  place as stand,
  state,
  T,
  TAIL,
  TAXI,
} from './model.mjs';
import { crate, oneFish, podium, signpost, skeleton, stall, tree, WORDS } from './sets.js';
import { steering } from './tail.js';

const s = studio({ fine: 2, more: { logarithmicDepthBuffer: true } });
const { renderer, scene, sun, dome } = s;
/** Told as if she came along +z; the garden path runs along +x. */
const turn = ([x, y, z]) => v(z, y, -x);
const HAZE = new THREE.Color('#cfe3f2');
scene.fog = new THREE.FogExp2(HAZE, 0.0035);
const SUN = turn([-0.62, 0.72, 0.6]).normalize();
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(5e4, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { haze: { value: HAZE } },
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 haze;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.36,.62,.95), smoothstep(.0,.35,y)); c=mix(c, vec3(.14,.38,.82), smoothstep(.3,.9,y));
        float cl=smoothstep(.5,.74,fbm(e.xz/(y+.18)*1.5+9.))*smoothstep(.02,.15,y);
        gl_FragColor=vec4(mix(c, vec3(1.15,1.08,1.02), cl*.85),1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
{
  const only = new THREE.Scene();
  only.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(only, 0, 0.1, 1e5).texture;
  scene.environmentIntensity = 0.55;
}
scene.add(sky);
sun.color.set('#ffe7c2');
sun.intensity = 3.2;
dome.color.set('#cfe0ff');
dome.intensity = 1;
// The mice are small: with the usual margins their shadows come out hollow.
for (const light of [sun, dome]) {
  light.shadow.bias = -0.00006;
  light.shadow.normalBias = 0.003;
}
const middle = v();
const lights = [
  { light: sun, dir: SUN, wide: 0.05, centre: middle, reach: 5 },
  { light: dome, dir: turn([0.3, 1, 0.5]), wide: 1, centre: middle, reach: 5 },
];

// ---- The garden: everything in metres in `yard`, the porch of the house ends at x = 1.75.
const START = 3.1;
const ground = makeGround(
  { value: METRE },
  {
    shift: START,
    lane: '.34',
    // Small warm paving stones instead of the big slabs.
    beyond: `float garden=step(abs(p.y),.34)*step(1.75,p.x)*step(p.x,13.4), square=step(18.7,p.x)*step(p.x,40.)*step(abs(p.y),7.);
      if (garden+square>.5) {
        vec2 k=p/vec2(.17,.136); k.x+=.5*mod(floor(k.y),2.); vec2 f=abs(fract(k)-.5), i=floor(k);
        vec2 d=max(f-vec2(.36,.34),0.); float r=length(d*vec2(.17,.136)), w=fwidth(p.x)+.0015;
        float stone=mix(1.-smoothstep(.0135-w,.0135+w,r),.75,clamp(w*40.-.6,0.,1.));
        vec3 tone=mix(vec3(.90,.80,.67),vec3(.86,.70,.58),h2(i+3.))*(.93+.1*h2(i)+.1*fine(p*60.)-.05);
        c=mix(lin(vec3(.60,.52,.42)*(.9+.2*fine(p*160.))),lin(tone),stone); }
      else if (p.x>13.4 && p.x<40.) {
        float a=${(ROAD.from * METRE + START).toFixed(2)}, b=${(ROAD.to * METRE + START).toFixed(2)};
        vec3 walk=lin(vec3(.80,.76,.70)*(.93+.12*fine(p*30.)))*(1.-.35*max(line(fract(p.x/.6+.5)-.5,.012),line(fract(p.y/.6+.5)-.5,.012)));
        vec3 tar=lin(vec3(.40,.41,.45)*(.9+.2*fine(p*70.)));
        // The stripes of a crossing, and a line along the middle.
        float stripe=step(abs(p.y),.62)*step(.5,fract((p.x-a)/.5))*step(a+.2,p.x)*step(p.x,b-.2);
        float middle=step(.9,abs(p.y))*line(p.x-(a+b)*.5,.05)*step(.5,fract(p.y/1.6));
        tar=mix(tar,lin(vec3(.95,.94,.90)*(.95+.08*fine(p*50.))),max(stripe,middle));
        c=p.x>a&&p.x<b?tar:p.x<a||p.x<18.7?walk:c; }`,
  },
);
scene.add(ground);
const yard = new THREE.Group();
yard.scale.setScalar(1 / METRE);
yard.position.x = -START / METRE;
scene.add(yard);
const home = house('#f3dcae');
home.rotation.y = Math.PI / 2;
home.position.x = -5.45;
yard.add(home);
// The door stands open: warm dark inside, the leaf to the side.
const inside = mesh(
  box(0.05, 2.15, 1.1, 0.01, -1.36, 1.08, 0),
  std('#3b2a22', { emissive: '#ff9a4a', emissiveIntensity: 0.05 }),
);
const leaf = group(
  mesh(box(0.06, 2.15, 1.05, 0.02, 0, 1.08, -0.52), std('#2f8f8a', { roughness: 0.4 })),
  mesh(
    box(0.1, 0.1, 0.1, 0.03, 0.05, 1, -0.92),
    std('#e8c35a', { metalness: 0.6, roughness: 0.3 }),
  ),
);
leaf.position.set(-1.3, 0, -0.56);
leaf.rotation.y = -1.25;
const trim = mesh(
  one([
    box(0.07, 2.25, 0.13, 0.015, -1.34, 1.12, 0.62),
    box(0.07, 2.25, 0.13, 0.015, -1.34, 1.12, -0.62),
    box(0.09, 0.15, 1.45, 0.015, -1.34, 2.27, 0),
  ]),
  std('#fffaf0', { roughness: 0.5 }),
);
// Two raised fields on the door.
const fields = mesh(
  one([0.55, 1.5].map((y) => box(0.075, 0.72, 0.7, 0.02, 0, y, -0.52))),
  std('#37a09a', { roughness: 0.4 }),
);
leaf.add(fields);
yard.add(inside, leaf, trim);
// A white fence and flowers on both sides of the path.
const LANE = () => 0.95;
const pickets = [];
const rails = [];
for (const k of [-1, 1]) for (let x = 1.9; x < 13; x += 0.17) pickets.push([x, k * LANE(x)]);
const picket = new THREE.InstancedMesh(
  one([
    box(0.09, 0.62, 0.025, 0.01, 0, 0.35, 0),
    new THREE.ConeGeometry(0.063, 0.07, 4)
      .rotateY(Math.PI / 4)
      .scale(1, 1, 0.3)
      .translate(0, 0.69, 0),
  ]),
  std('#fdf8ee', { roughness: 0.6 }),
  pickets.length,
);
const mat = new THREE.Matrix4();
pickets.forEach(([x, z], i) => {
  picket.setMatrixAt(i, mat.makeTranslation(x, 0, z));
});
for (const k of [-1, 1])
  for (const y of [0.2, 0.5]) {
    const [a, b] = [v(1.85, y, k * (LANE(1.9) + 0.03)), v(13, y, k * (LANE(13) + 0.03))];
    const rail = mesh(box(1, 0.06, 0.02, 0.005), std('#f4eddf'));
    rail.position.copy(a).lerp(b, 0.5);
    rail.scale.x = a.distanceTo(b);
    rail.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    rails.push(rail);
  }
picket.castShadow = picket.receiveShadow = true;
picket.frustumCulled = false;
yard.add(picket, ...rails);
const COLOURS = ['#f2c12e', '#e8507a', '#ffffff', '#f08a2c', '#a672d8'].map(
  (c) => new THREE.Color(c),
);
const MANY = 420;
const petals = new THREE.InstancedMesh(
  one(
    [0, 1, 2, 3, 4].map((i) =>
      new THREE.SphereGeometry(1, 10, 8)
        .scale(0.018, 0.03, 0.01)
        .translate(0, 0.01, 0.014)
        .rotateX(-0.25)
        .rotateY((i * Math.PI * 2) / 5),
    ),
  ),
  std('#ffffff', { roughness: 0.6 }),
  MANY,
);
const stems = new THREE.InstancedMesh(
  one([
    new THREE.CylinderGeometry(0.004, 0.005, 1, 6).translate(0, -0.5, 0),
    new THREE.SphereGeometry(1, 8, 6)
      .scale(0.014, 0.3, 0.004)
      .rotateZ(0.3)
      .translate(0.03, -0.65, 0),
  ]),
  std('#4d8a37', { roughness: 0.8 }),
  MANY,
);
for (let i = 0; i < MANY; i++) {
  const x = 1.9 + 10 * hash(i, 1);
  const k = i % 2 ? 1 : -1;
  const z = k * (LANE(x) - 0.06 - 0.42 * hash(i, 2) ** 1.5);
  const tall = 0.13 + 0.17 * hash(i, 3);
  const q = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.3 * (hash(i, 4) - 0.5), hash(i, 5) * 6, 0.3 * (hash(i, 6) - 0.5)),
  );
  // No flower in front of the lens.
  const big = k > 0 && x > 7.2 && x < 11 ? 0 : 1 + 0.6 * hash(i, 7);
  petals.setMatrixAt(i, mat.compose(v(x, tall, z), q, v(big, big, big)));
  petals.setColorAt(i, COLOURS[Math.floor(hash(i, 8) * 5)]);
  stems.setMatrixAt(i, mat.compose(v(x, tall, z), q, v(big && 1, big && tall, big && 1)));
}
for (const o of [petals, stems]) {
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  yard.add(o);
}
const town = makeCity(
  (x, z, r) => x - r > 50 || (x + r < 12 && Math.hypot(x, z) > 12 + r && Math.abs(z) > 9),
);
yard.add(town);

const TINTS = ['#f2b8a0', '#a9cfd8', '#f3dcae', '#cdd9a8', '#e8c0d0'];
// Houses along the street and round the square.
for (const [n, [x, z, r]] of [
  [7.6, 13, 0.5],
  [7.6, 23, 0.5],
  [7.6, 33, 0.5],
  [7.6, -13, 0.5],
  [24.6, 13, -0.5],
  [24.6, 23, -0.5],
  [24.6, 33, -0.5],
  [7.6, 43, 0.5],
  [24.6, 43, -0.5],
  [34, 12.5, 1],
  [34, -12.5, 0],
  [25, -12.5, 0],
].entries()) {
  const h = house(TINTS[n % 5]);
  h.position.set(x, 0, z);
  h.rotation.y = r * Math.PI;
  yard.add(h);
}
for (const [n, [x, z, k]] of [
  [4.5, 3.6, 1],
  [8.5, -3.4, 1.1],
  [10.5, 4.4, 0.95],
  [3.4, -4.4, 1.15],
  [12, -5, 1],
  [7, 6.5, 1.2],
  [12.9, 3.1, 0.7],
  [12.9, 5.4, 0.7],
  [12.9, 7.7, 0.7],
  [18.35, 4.4, 0.7],
  [18.35, 7, 0.7],
  [18.35, -3.4, 0.7],
  [18.35, -5.6, 0.7],
  [18.35, 9.6, 0.7],
].entries()) {
  const o = tree(n);
  o.position.set(x, 0, z);
  o.scale.setScalar(k);
  yard.add(o);
}

// ---- What they meet. Here z runs along their way, as in the model.
const scape = new THREE.Group();
scape.rotation.y = Math.PI / 2;
scene.add(scape);
const cow = wholeCow();
cow.holder.scale.setScalar(3);
cow.holder.position.set(COW.x, 0, COW.z);
cow.holder.rotation.y = -Math.PI / 2;
// A mouth that can fall open, and what she was chewing.
const maw = mesh(new THREE.SphereGeometry(1, 32, 24), std('#5a2030', { roughness: 0.5 }));
const tongue = mesh(new THREE.SphereGeometry(1, 24, 16), std('#e8707a', { roughness: 0.4 }));
const snout = cow.holder.children[1].children[0];
snout.add(maw, tongue);
const daisy = group(
  mesh(
    one(
      Array.from({ length: 9 }, (_, i) =>
        new THREE.SphereGeometry(1, 14, 10)
          .scale(0.055, 0.11, 0.022)
          .translate(0, 0.14, 0)
          .rotateZ((i * Math.PI * 2) / 9),
      ),
    ),
    std('#fffdf6', { roughness: 0.6 }),
  ),
  mesh(
    new THREE.SphereGeometry(1, 20, 14).scale(0.085, 0.085, 0.05).translate(0, 0, 0.02),
    std('#ffc62e', { roughness: 0.6 }),
  ),
);
/** Its stalk ends in the corner of her mouth. */
const STALK = 0.42;
const stalk = mesh(
  new THREE.CylinderGeometry(0.022, 0.022, STALK, 8).translate(0, -STALK / 2, -0.02),
  std('#4d8a37', { roughness: 0.8 }),
);
daisy.add(stalk);
scape.add(daisy);
const cab = taxi();
cab.scale.setScalar(4);
cab.rotation.y = Math.PI;
cab.position.set(TAXI.x + 9.5, 0, TAXI.z);
// Warm lights, eyes that wait.
const lamps = new THREE.Mesh(
  one(
    [-1, 1].map((k) =>
      new THREE.SphereGeometry(1, 28, 20).scale(0.16, 0.42, 0.5).translate(0, 2.55, 2.1 * k),
    ),
  ),
  std('#e9dcb4', { emissive: '#ffe2a0', emissiveIntensity: 1, roughness: 0.2 }),
);
lamps.position.set(TAXI.x, 0, TAXI.z);
const guard = makeHamster();
guard.holder.scale.setScalar(0.95);
guard.holder.position.set(GUARD.x, GUARD.y, GUARD.z);
guard.holder.rotation.y = -Math.PI / 2 + 0.3;
const drum = podium(GUARD.y);
drum.position.set(GUARD.x, 0, GUARD.z);
const [post, rocks] = signpost();
post.position.set(POST.x, 0, POST.z);
const shop = stall();
shop.position.set(-0.1, 0, 110 + COUNTER);
const bin = { ...CRATE, z: CRATE.z.map((z) => 110 + z) };
const chest = crate(bin);
scape.add(cow.holder, cab, lamps, guard.holder, drum, post, shop, chest);

// ---- The cat and those who carry her.
const stage = new THREE.Group();
scene.add(stage);
const cat = anyCat(1);
stage.add(cat.holder);
const face = cat.neck.children[0];
/** Shell of each eye: [lid, line of sleep]. */
const shells = face.children.filter(
  (o) =>
    o.isGroup &&
    o.children.length === 2 &&
    o.children[0].isGroup &&
    o.children[1].geometry?.type === 'TorusGeometry',
);
/** The ball behind each lid. */
const balls = shells.map((o) =>
  face.children.find((e) => e !== o && e.position.distanceTo(o.position) < 1e-6),
);
// The tail she always has, but one that can steer.
const lying = cat.holder.children[0].children[1];
for (const o of lying.children.slice(-2)) o.visible = false;
const tail = steering(TAIL.rest);
const prey = oneFish();
prey.scale.setScalar(1.15);
/** What is left of it. */
const bones = skeleton();
bones.scale.setScalar(1.15);
lying.add(tail.all, prey, bones);
const skull = face.children[0];
groom(
  cat.holder,
  skull,
  balls.map((o) => o.position),
  shells.map((o) => o.children[0].children[1]),
);
const noseGap = seatNose(face, skull);
const whiskers = face.children.filter((o) => o.isMesh && o.geometry.type === 'TubeGeometry');
// From above, a flat ear is a spike.
for (const o of face.children)
  if (o.isGroup && o.children[0]?.geometry?.type === 'ConeGeometry') o.scale.z = 1.7;
/** A mouth, which the kit's cat does not have: she needs it for one bite. */
const mouth = new THREE.Group();
mouth.position.set(MOUTH.x, MOUTH.y, skinAt(skull, MOUTH.x, MOUTH.y));
mouth.rotation.x = 0.3;
mouth.add(
  mesh(
    new THREE.SphereGeometry(1, 40, 28).scale(MOUTH.wide, MOUTH.high, 0.0036),
    std('#4a1626', { roughness: 0.6 }),
  ),
  mesh(
    new THREE.SphereGeometry(1, 28, 20)
      .scale(MOUTH.wide * 0.62, MOUTH.high * 0.42, 0.0024)
      .translate(0, -MOUTH.high * 0.5, 0.0019),
    std('#f0808c', { roughness: 0.45 }),
  ),
);
face.add(mouth);
/** Nothing of the fish is drawn behind her lips. */
const lips = new THREE.Plane();
renderer.localClippingEnabled = true;
for (const o of [prey, bones])
  o.traverse((q) => {
    if (!q.isMesh) return;
    q.material.clippingPlanes = [lips];
    q.material.clipShadows = true;
  });
const mice = crowd(MICE.length);
stage.add(mice.all);

const UP = v(0, 1, 0);
const [basis, hangs, bitten] = [
  new THREE.Matrix4(),
  new THREE.Quaternion(),
  new THREE.Quaternion(),
];
/** How she gets the fish: from her right and a little from the front, in the measure of her body. */
const BITE = v(0.66, -0.06, -0.75).normalize();
const see = (s, x, z) => {
  const [dx, dy, dz] = [s.look[0] - x, s.look[1] - 0.07, s.look[2] - z];
  // Who stands in front of her rolls his eyes up and back, as far as eyes can go.
  return [
    clamp(Math.atan2(dx, Math.max(0.3, dz)), -0.62, 0.62) * s.see,
    clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.2, 0.62) * s.see,
  ];
};
function place(t) {
  const s = state(t);
  const { run, steps: n, fear } = s;
  stage.position.copy(turn([s.x, 0, s.z]));
  stage.rotation.y = Math.PI / 2 + s.turn;
  // She rocks like a boat: from side to side in four steps, up and down in two. What is low rests on them, so she never sinks in.
  const rock = 0.04 * run * Math.sin((n * Math.PI) / 2);
  const bob = 0.024 * run * (0.5 - 0.5 * Math.cos(n * Math.PI));
  cat.holder.position.set(-0.35 * rock, CARRIED + bob + 0.3 * Math.abs(rock), 0.028 * s.jolt);
  cat.holder.rotation.set(0.018 * s.jolt, 0, rock);
  cat.pose({
    down: 1,
    lid: 1,
    low: 1,
    head: [
      s.head[0],
      s.head[1] + 0.05 * s.gape + 0.03 * s.puff - 0.07 * s.gulp,
      s.head[2] + 0.7 * rock,
    ],
    breath: Math.sin((t / SECONDS) * Math.PI * 2 * 9),
  });
  stage.updateWorldMatrix(true, true);
  const eyes = turn(s.shot.from);
  s.lids.forEach((lid, i) => {
    const [l, line] = shells[i].children;
    l.rotation.x = -1.78 + 2.41 * lid;
    // From the side, the far one would stick out past her face.
    const eye = shells[i].getWorldPosition(v());
    const out = eye.clone().sub(face.getWorldPosition(v())).normalize();
    const seen = out.dot(eyes.clone().sub(eye).normalize());
    line.visible = lid > 0.55 && seen > (t >= T.fork && t < T.stall ? 0.3 : 0.15);
    // The line of the lashes stays on top of the fur.
    line.scale.y = 1.24 / (1 - 0.4 * lid * lid);
    // A shut eye lies flat in the fur; each one for itself, because she opens them one by one.
    for (const o of [shells[i], balls[i]])
      o.scale.z = (0.8 - 0.12 * lid * lid) * 0.72 * (1 - 0.4 * lid * lid);
  });
  FACE.gape.value = s.gape;
  FACE.puff.value = s.puff;
  // Full cheeks push the whiskers forward.
  for (const o of whiskers) o.position.z = 0.014 * s.puff;
  FACE.shut.value.set(...s.lids);
  mouth.visible = s.gape > 0.02;
  mouth.scale.set(0.55 + 0.45 * s.gape, Math.max(0.01, s.gape), 1);
  tail.lay(s.tail);
  rocks.rotation.z = s.wobble;
  prey.visible = Boolean(s.fish) && !s.fish.bare && !s.fish.inside;
  bones.visible = Boolean(s.fish?.bare) && !s.fish.inside;
  if (s.fish) {
    prey.position.set(...s.fish.at);
    // Its flat side is towards us.
    const k = s.fish.turn;
    hangs.setFromAxisAngle(UP, Math.PI / 2 - 0.25);
    const along = BITE.clone().negate();
    const flat = along.clone().cross(UP).normalize();
    basis.makeBasis(flat, along, flat.clone().cross(along));
    bitten.setFromRotationMatrix(basis);
    prey.quaternion.slerpQuaternions(hangs, bitten, k);
    prey.rotateX(-s.fish.spin);
    prey.scale.set(1.15 - 0.3 * k, 1.2, 1.15 - 0.42 * k);
    bones.scale.copy(prey.scale);
    stage.updateWorldMatrix(true, true);
    const at = mouth.getWorldPosition(v());
    // A little behind them, so that the lips themselves draw the edge.
    along.transformDirection(lying.matrixWorld);
    lips.setFromNormalAndCoplanarPoint(along, at.addScaledVector(along, -0.1));
  }
  bones.position.copy(prey.position);
  bones.quaternion.copy(prey.quaternion);
  for (const m of MICE) {
    const hero = m.hero ? s.hero : null;
    const [x, along] = spot(m, s);
    const z =
      along +
      (m.under
        ? 0
        : 0.03 * Math.sin(t * 5 + m.i) * run * (t < T.cow || t > T.again ? 1 : 0.6) +
          0.02 * s.jolt);
    const eyes = see(s, x, z);
    // What is behind them they see out of the corner of an eye: the board above, then the way to the left.
    if (s.heads) {
      const k = Math.min(1, 2 * s.heads);
      const left = clamp(2 * s.heads - 1);
      eyes[0] = lerp(eyes[0], -0.45, k);
      eyes[1] = lerp(eyes[1], 0.55 - 0.45 * left, k);
    }
    mice.pose(m.i, {
      x,
      z,
      // Who has room turns his whole head, one after the other.
      turn: m.under
        ? 0
        : 0.1 * (hash(m.i, 12) - 0.5) - (m.z > -0.6 ? 0.9 + 0.15 * hash(m.i, 13) : 0) * s.heads,
      scale: M * m.size,
      // Who cannot stop runs on the spot.
      stride:
        n +
        m.step +
        (hero ? 3.2 * hero.slip * (1 - smooth(FREEZE + 0.32, FREEZE + 0.52, t)) * (t - FREEZE) : 0),
      run: hero
        ? Math.max(run, hero.slip * (1 - smooth(FREEZE + 0.32, FREEZE + 0.52, t)))
        : m.under
          ? 0.85 * run
          : run,
      fear: hero?.patted ? fear * (1 - hero.patted) : fear,
      // Who lies on his back stares at us.
      see: [
        eyes[0] + 0.28 * (1 - s.see) * Math.sin(t * 7 + m.i * 2.1) * run,
        eyes[1] + 0.1 * (1 - s.see),
      ].map((a, k) => lerp(a, [-0.6, 0][k], clamp(hero?.flat ?? 0))),
      ears: m.flat
        ? 1
        : hero
          ? Math.max(0.35 * fear, 0.9 * hero.patted, 0.5 * hero.flat)
          : 0.35 * fear,
      shake: fear * 0.0016 * Math.sin((t + 0.02 * hash(m.i, 11)) * 95 + m.i * 2),
      tip: hero ? hero.teeter : 0,
      flat: hero ? hero.flat : 0,
      sweat: m.hero || (!m.under && m.z > 0.7 && m.i % 2) ? s.sweat : 0,
      clock: t,
      happy: hero && t > PAT.tap[0] - 0.05 && t < T.again ? 0.5 : 0,
    });
  }
  mice.done();
  // The cow forgets to chew.
  const c = t - T.cow;
  const amazed = smooth(AMAZED.sees, AMAZED.sees + 0.14, c);
  const gape = smooth(AMAZED.gapes, AMAZED.gapes + 0.13, c);
  cow.holder.visible = t < T.road || t >= T.again;
  cow.pose({
    chew: 2.9 * Math.min(c, AMAZED.sees + 0.07),
    nod: 0.42,
    turn: 0.3 + 0.35 * smooth(0.3, 1.8, c),
    look: [-0.1 + 0.2 * smooth(0.3, 1.8, c), -0.35],
    lid: 0.45 - 0.45 * amazed,
  });
  const munch = (1 - amazed) * Math.sin(c * 2.9 * Math.PI * 2);
  maw.position.set(0.03 * munch, -0.2 - 0.03 * gape, 0.395);
  maw.rotation.x = 0.5;
  maw.scale.set(0.12 + 0.01 * gape, 0.014 + 0.085 * gape, 0.06);
  tongue.position.set(0, -0.265, 0.4);
  tongue.scale.set(0.07, 0.03, 0.055).multiplyScalar(Math.max(0.001, gape));
  // The flower hangs out of the corner of her mouth; then it turns over once and lies on the path.
  daisy.visible = cow.holder.visible;
  if (daisy.visible) {
    cow.holder.updateWorldMatrix(true, true);
    const drop = clamp((c - AMAZED.drops) / (AMAZED.lands - AMAZED.drops));
    const corner = scape.worldToLocal(snout.localToWorld(v(0.1 + 0.03 * munch, -0.215, 0.42)));
    // Along the stalk, and where the blossom looks: at us.
    const stem = v(-0.12, -0.28 + 0.12 * munch, 0.95).normalize();
    const faces = v(-0.82, -0.1, 0.57);
    const across = stem.clone().cross(faces).normalize();
    basis.makeBasis(across, stem, across.clone().cross(stem));
    const hold = corner.addScaledVector(stem, 1.25 * (STALK - 0.05));
    daisy.position.set(
      lerp(hold.x, 1.75, drop),
      lerp(hold.y, 0.07, drop * drop),
      hold.z + 0.3 * drop,
    );
    daisy.quaternion.setFromRotationMatrix(basis);
    daisy.rotateZ(-5.5 * drop);
    daisy.scale.setScalar(1.25);
  }
  // They have only just come out again: the door is still swinging.
  const d = t - T.again;
  leaf.rotation.y =
    -1.25 +
    (d < 0 ? 0 : 1.05 * Math.exp(-3.4 * d) * Math.cos(5.2 * d) * (1 - smooth(1.5, 1.95, d)));
  const r = t - T.road;
  guard.pose({
    hand: [-0.6, 0.76 + 0.03 * Math.sin(r * 9), 0.34],
    turn: [0.25 * Math.sin(r * 2.4), 0.05],
    shut: smooth(1.35, 1.42, r) * (1 - smooth(1.5, 1.57, r)),
  });
  lamps.material.emissiveIntensity =
    0.12 + 2.6 * (Math.exp(-(((r - 0.9) / 0.1) ** 2)) + Math.exp(-(((r - 1.25) / 0.1) ** 2)));
  const view = s.shot;
  middle.copy(turn(view.middle));
  for (const { light } of lights) {
    const q = light.shadow.camera;
    if (q.right !== view.reach) {
      q.left = q.bottom = -view.reach;
      q.right = q.top = view.reach;
      q.updateProjectionMatrix();
    }
  }
  return {
    from: turn(view.from),
    look: turn(view.look),
    focus: turn(view.focus).toArray(),
    open: view.open,
    fov: view.fov,
  };
}
/** How deep anything goes into anything, every tenth of a second, in units of the scene (1 is 25 centimetres). */
window.measure = () => {
  // The ruler itself is tried out first: a cat who sinks by 3 hundredths has to be noticed.
  const sunk = ruler(0.03, 0.05);
  place(STALL.mouth);
  scene.updateMatrixWorld(true);
  const at = lying.worldToLocal(mouth.getWorldPosition(v())).toArray();
  return {
    ...ruler(0, SECONDS),
    control: sunk.body.many,
    // Above 0 the nose floats. The words have to stay between 20 and 580.
    noseGap: noseGap(),
    words: WORDS,
    mouth: at.map((x) => +x.toFixed(3)),
  };
};
function ruler(sink, until) {
  const out = { mice: [], props: [], tail: [], sets: [] };
  const note = (list, deep, ...more) => {
    if (deep > 0.004) list.push([+deep.toFixed(3), ...more]);
  };
  const parts = (m) => ({
    body: [0, 0.38, -0.06, 0.4, 0.37, 0.58],
    head: [0, 0.42, 0.56, 0.36, 0.33, 0.47],
    left: m.flat ? [-0.37, 0.5, 0.28, 0.2, 0.08, 0.2] : [-0.3, 0.7, 0.37, 0.25, 0.24, 0.1],
    right: m.flat ? [0.37, 0.5, 0.28, 0.2, 0.08, 0.2] : [0.3, 0.7, 0.37, 0.25, 0.24, 0.1],
  });
  const skinOf = (o, list, step = 1) => {
    o.traverseVisible((q) => {
      if (!q.isMesh || q.isInstancedMesh) return;
      const p = q.geometry.attributes.position;
      for (let i = 0; i < p.count; i += step)
        list.push(stage.worldToLocal(v().fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld)));
    });
    return list;
  };
  let points = 0;
  for (let t = 0; t < until; t += 0.1) {
    place(t);
    cat.holder.position.y -= sink;
    scene.updateMatrixWorld(true);
    const s = state(t);
    const at = Number(t.toFixed(1));
    // The cat and her tail against every mouse.
    tail.all.visible = false;
    const body = skinOf(cat.holder, [], 3).filter((q) => q.y < 0.17);
    tail.all.visible = true;
    const whip = skinOf(tail.all, [], 2);
    points += body.length + whip.length;
    for (const m of MICE) {
      const big = M * m.size;
      const [x, z] = spot(m, s);
      for (const [name, a] of Object.entries(parts(m)))
        for (const [list, skin] of [
          [out.mice, body],
          [out.tail, whip],
        ]) {
          let deep = 0;
          for (const q of skin) {
            if (q.y > 0.17 || Math.abs(q.x - x) > 0.1 || Math.abs(q.z - z) > 0.16) continue;
            const k = Math.hypot(
              ((q.x - x) / big - a[0]) / a[3],
              (q.y / big - a[1]) / a[4],
              ((q.z - z) / big - a[2]) / a[5],
            );
            if (k < 1) deep = Math.max(deep, (1 - k) * Math.min(a[3], a[4], a[5]) * big);
          }
          note(list, deep, at, m.i, name);
        }
    }
    // The tail against the cat's own face, and the mice against what stands about.
    for (const m of MICE) {
      const [x, z] = stand(m, s);
      const r = 0.11;
      for (const [name, px, pz, pr] of [
        ['post', POST.x, POST.z, 0.07],
        ['drum', GUARD.x, GUARD.z, 0.34],
      ])
        note(out.props, r + pr - Math.hypot(x - px, z - pz), at, m.i, name);
      for (const [name, a, b, c, d] of [
        ['crate', ...bin.x, ...bin.z],
        ['counter', -3, 3, 105, 110 + COUNTER],
        ['taxi', TAXI.x - 0.3, 20, 48, 57],
      ])
        note(out.props, Math.min(x + r - a, b - x + r, z + r - c, d - z + r), at, m.i, name);
    }
    if (t >= T.fork && t < T.stall) {
      // Her tail against the post and the boards, in the measure of the post.
      const near = [0, 0];
      tail.all.visible = false;
      const all = skinOf(cat.holder, [], 3);
      tail.all.visible = true;
      for (const [list, skin] of [
        [0, whip],
        [1, all],
      ])
        for (const q of skin) {
          const p = post.worldToLocal(stage.localToWorld(q.clone()));
          const wood = 0.065 - Math.hypot(p.x, p.z);
          if (p.y < 2.1) near[list] = Math.max(near[list], wood);
          rocks.worldToLocal(post.localToWorld(p));
          if (Math.abs(p.x - BOARD.x) < 0.75 && Math.abs(p.y) < 0.19)
            near[list] = Math.max(
              near[list],
              Math.min(p.z - BOARD.front + 0.065, BOARD.front - p.z),
            );
        }
      note(out.props, near[0], at, 'tail in the sign');
      note(out.props, near[1], at, 'cat in the sign');
    }
    const head = [];
    face.traverse((q) => {
      if (q.isMesh && !q.isInstancedMesh && q.geometry.attributes.position.count > 1500)
        skinOf(q, head, 5);
    });
    let least = 9;
    for (const a of whip) for (const b of head) least = Math.min(least, a.distanceTo(b));
    out.sets.push(Number(least.toFixed(2)));
  }
  const worst = (l) => ({ many: l.length, worst: l.sort((a, b) => b[0] - a[0]).slice(0, 8) });
  // Two mice are two long ellipses on the ground.
  const close = [];
  for (const a of MICE)
    for (const b of MICE) {
      if (a.i >= b.i) continue;
      const k = Math.hypot(
        (a.x - b.x) / (0.4 * M * (a.size + b.size)),
        (a.z - b.z) / (0.82 * M * (a.size + b.size)),
      );
      if (k < 1) close.push([Number(k.toFixed(2)), a.i, b.i, a.under, b.under]);
    }
  return {
    points,
    body: worst(out.mice),
    tail: worst(out.tail),
    props: worst(out.props),
    mice: close.sort((a, b) => a[0] - b[0]).slice(0, 8),
    tailToFace: Math.min(...out.sets),
  };
}
show({ studio: s, SECONDS, lights, place, near: 0.02, far: 1e5, samples: 16 });
