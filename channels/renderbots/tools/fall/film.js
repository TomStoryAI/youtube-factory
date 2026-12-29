import * as THREE from 'three';
import { ORANGE, STRIPE } from '/domino/cat.js';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { duck } from '/snow/props.js';
import { sittingCat } from '/table/cat.js';
import { makeHamster } from '/wheel/hamster.js';
import { makeWheel } from '/wheel/wheel.js';
import {
  ahead,
  BALL,
  CORE,
  clamp,
  depth,
  place as fallen,
  hash,
  heat,
  LONG,
  label,
  lerp,
  ROOMS,
  train as rails,
  SECONDS,
  SHAFT,
  smooth,
  startled,
  TAP,
  TOP,
  turned,
} from './model.mjs';
import {
  ball,
  board,
  bowling,
  dinosaur,
  drill,
  floorLamp,
  gear,
  group,
  kiwi,
  lamp,
  mesh,
  mole,
  one,
  pipe,
  round,
  std,
  train,
  v,
} from './props.js';

const [W, H] = [1080, 1920];
const renderer = stage(W, H);
const scene = new THREE.Scene();
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#77808c');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 5, 5, 3, '#fff0d8', 8],
    [7, 3, 4, 2, 6, '#cfe4ff', 5],
    [0, 9, 0, 6, 6, '#dfeaff', 2],
  ]) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
}
const sun = new THREE.DirectionalLight('#ffedd2', 2.7);
const dome = new THREE.DirectionalLight('#c4d8ff', 0.9);
for (const [light, size] of [
  [sun, 4096],
  [dome, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.02;
}
const lights = [
  { light: sun, dir: v(-0.4, 0.5, 1), wide: 0.1, centre: v(0, 0, -1), reach: 7.5 },
  { light: dome, dir: v(0.35, 0.8, 0.7), wide: 0.7, centre: v(0, 0, -1), reach: 7.5 },
];
/** Two lamps go along; each room says how bright they are and what colour they have. */
const near = [
  new THREE.PointLight('#ffffff', 0, 0, 1.6),
  new THREE.PointLight('#ffffff', 0, 0, 1.6),
];
scene.add(...near);
const hot = new THREE.PointLight('#ff7a1c', 0, 9, 1.8);
scene.add(hot);

// ---- The Earth: slabs of rock with a groove for the shaft, and caves between them.
const earth = new THREE.Group();
scene.add(earth);
const NOISE = `
  float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fb(vec3 p){ return .5*n3(p)+.25*n3(p*2.03+3.)+.125*n3(p*4.1+7.)+.0625*n3(p*8.3); }`;
const time = { value: 0 };
const rock = std('#ffffff', { roughness: 0.92 });
rock.onBeforeCompile = (s) => {
  s.uniforms.time = time;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vO;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vO=normal;');
  s.fragmentShader = s.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>\nvarying vec3 vP; varying vec3 vO; uniform float time; vec3 fire; ${NOISE}`,
    )
    .replace(
      '#include <color_fragment>',
      `float s=min(-vP.y, ${LONG.toFixed(1)}+vP.y); bool other=-vP.y>${CORE.toFixed(1)};
      float bend=fb(vP*vec3(.35,.5,.35))*2.2; float y=s+bend-1.;
      vec3 soil=mix(vec3(.17,.085,.04),vec3(.29,.16,.075),fb(vP*3.));
      vec3 clay=mix(vec3(.46,.23,.10),vec3(.60,.34,.16),smoothstep(.3,.7,sin(y*5.)*.5+.5));
      vec3 grey=mix(vec3(.23,.23,.27),vec3(.36,.35,.38),smoothstep(.2,.8,sin(y*3.4+fb(vP*2.)*3.)*.5+.5));
      vec3 dark=mix(vec3(.09,.075,.10),vec3(.17,.13,.16),fb(vP*2.4));
      vec3 c=mix(soil,clay,smoothstep(1.6,2.6,y)); c=mix(c,grey,smoothstep(9.,12.,y)); c=mix(c,dark,smoothstep(28.,33.,y));
      // Stones in the soil, crystals in the rock, cracks that glow further down.
      vec3 q=vP*vec3(1.5,1.5,1.5); vec3 cell=floor(q); vec3 o=vec3(h3(cell+1.),h3(cell+5.),h3(cell+9.))*.5+.25; float d=length((fract(q)-o)*vec3(1.,1.4,1.));
      float r=.12+.2*h3(cell+13.); float in1=step(.45,h3(cell+17.))*(1.-smoothstep(r-.03,r,d));
      c=mix(c, mix(vec3(.50,.45,.40),vec3(.62,.58,.54),h3(cell+21.))*(1.-.5*smoothstep(0.,r,d)), in1*(1.-smoothstep(10.,20.,y)));
      vec3 gem=.5+.5*cos(6.28*(h3(cell+25.)+vec3(0.,.33,.67))); c=mix(c,gem*.8+.1,in1*step(.8,h3(cell+29.))*smoothstep(14.,18.,y)*(1.-smoothstep(34.,38.,y)));
      float deep=smoothstep(34.,56.,s); float vein=abs(fb(vP*1.1+vec3(0.,time*.03,0.))-.47);
      fire=(vec3(1.,.26,.03)*(1.-smoothstep(.0,.035,vein))*2.6+vec3(1.,.55,.1)*(1.-smoothstep(.0,.012,vein))*2.5)*smoothstep(35.,43.,s)+vec3(.55,.07,.01)*deep*.55;
      if(s<.35 && vO.y*vO.y<.5) { float g=.16+.14*n3(vP*vec3(9.,1.,9.)); if(s<g) c=vec3(.16,.42,.07); }
      if(s<.02) c=mix(vec3(.17,.46,.07),vec3(.30,.60,.12),fb(vP*vec3(2.5,1.,2.5)));
      diffuseColor.rgb=c*(.62+.62*fb(vP*7.))*(.86+.28*n3(vP*22.));`,
    )
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=fire;');
};
function slab(from, to) {
  const s = new THREE.Shape();
  s.moveTo(-7, 0);
  s.lineTo(-SHAFT, 0);
  s.absarc(0, 0, SHAFT, Math.PI, 0, true);
  s.lineTo(7, 0);
  s.lineTo(7, 9);
  s.lineTo(-7, 9);
  s.closePath();
  // The shape lies in x and depth, and is pulled down.
  const g = new THREE.ExtrudeGeometry(s, {
    depth: to - from,
    bevelEnabled: false,
    curveSegments: 40,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, -to, 0);
  const o = mesh(g, rock);
  o.userData.span = [from, to];
  earth.add(o);
}
const rooms = Object.values(ROOMS);
slab(0, rooms[0].from);
for (let i = 0; i < rooms.length; i++) slab(rooms[i].to, rooms[i + 1]?.from ?? LONG);

const paper = (a, b, kind) => {
  const m = std('#ffffff', { roughness: 0.9 });
  // Without its own key Three.js would paper every cave like the first one.
  m.customProgramCacheKey = () => `${a} ${b} ${kind}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vP; ${NOISE}\nvec3 A=vec3(${new THREE.Color(a).toArray()}),B=vec3(${new THREE.Color(b).toArray()});`,
      )
      .replace(
        '#include <color_fragment>',
        kind === 'stripes'
          ? 'diffuseColor.rgb=mix(A,B,smoothstep(.48,.52,abs(fract(vP.x*1.4)-.5)*2.));'
          : kind === 'tiles'
            ? 'vec2 q=vP.xy*vec2(1.6,3.2); q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5); diffuseColor.rgb=mix(A*(.92+.12*h3(vec3(floor(q),1.))),B,step(.47,max(f.x,f.y*.94)));'
            : 'diffuseColor.rgb=mix(A,B,fb(vP*1.3))*(.8+.4*n3(vP*9.));',
      );
  };
  return m;
};
/** A cave: its things stand on its floor. On the far side the floor is where our ceiling is. */
function cave(id, wall, light, far = false) {
  const { from, to } = ROOMS[id];
  const o = new THREE.Group();
  o.position.y = far ? -from : -to;
  if (far) o.rotation.z = Math.PI;
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(14, to - from).translate(0, (to - from) / 2, -3.4),
    wall,
  );
  back.receiveShadow = true;
  o.add(back);
  earth.add(o);
  return { id, o, high: to - from, light, from, to };
}
const caves = {
  mole: cave('mole', paper('#e9b872', '#d98f4e', 'stripes'), ['#ffc987', 15]),
  metro: cave('metro', paper('#f4f1e6', '#b9b3a2', 'tiles'), ['#e8f2ff', 13]),
  dino: cave('dino', paper('#6d4b34', '#a27a55'), ['#ffd9a8', 15]),
  drill: cave('drill', paper('#2f3140', '#55586b'), ['#cfe0ff', 13]),
  iron: cave('iron', paper('#4a0d04', '#8a1c06'), ['#ff7a2a', 20]),
  core: cave('core', lamp('#ffffff', 1), ['#ffd9a0', 14]),
  far: cave('far', paper('#4b3222', '#7a563a'), ['#ffcf9a', 14], true),
};

// Three metres down: somebody lives here.
const digger = mole();
digger.scale.setScalar(1.12);
digger.position.set(-1.42, 0, -2.05);
digger.rotation.y = 0.35;
{
  const l = floorLamp();
  l.position.set(1.45, 0, -2.2);
  l.scale.setScalar(1.1);
  const rug = mesh(
    pipe(1, 1, 0.04, 0.15, 0.02, -2, 60).scale(1.7, 1, 0.8),
    std('#2f7f86', { roughness: 1 }),
  );
  const picture = board(['HOME', 'SWEET', 'HOLE'], 1.15, 0.95, { size: 190, frame: '#f3c13a' });
  picture.position.set(1.35, 3.25, -3.3);
  const plant = group(
    mesh(pipe(0.2, 0.15, 0.32, 0, 0.16), std('#c8643c')),
    ...[0, 1, 2, 3, 4].map((i) =>
      mesh(
        ball(
          0.13,
          0.16 * Math.cos(i * 1.26),
          0.5 + 0.05 * (i % 2),
          0.16 * Math.sin(i * 1.26),
          0.7,
          1.7,
          0.7,
        ),
        std('#f08a24'),
      ),
    ),
  );
  plant.position.set(1.75, 0, -1.1);
  caves.mole.o.add(digger, l, rug, picture, plant);
}
// Thirty metres: the underground.
const metro = train();
metro.position.set(0, 0.12, -2.05);
{
  const track = mesh(
    one([
      round(14, 0.1, 0.1, 0.02, 0, 0.06, -1.55),
      round(14, 0.1, 0.1, 0.02, 0, 0.06, -2.55),
      ...Array.from({ length: 18 }, (_, i) =>
        round(0.28, 0.07, 1.7, 0.02, -6.6 + i * 0.78, 0, -2.05),
      ),
    ]),
    std('#5b4a40'),
  );
  const sign = board(['MIND THE BALL'], 2.5, 0.52, {
    size: 150,
    back: '#1f4fbf',
    ink: '#ffffff',
    frame: '#ffffff',
  });
  sign.position.set(0, 4.05, -3.25);
  caves.metro.o.add(metro, track, sign);
}
// A hundred and twenty: something old.
const rex = dinosaur();
rex.scale.setScalar(1.18);
// Behind the way of the ball, or the ball would go through its nose.
rex.position.set(-2.05, 2.35, -1.45);
{
  const bones = mesh(
    one([
      ...Array.from({ length: 5 }, (_, i) =>
        new THREE.TorusGeometry(0.62 - i * 0.05, 0.06, 10, 30, 2.4)
          .rotateZ(2.2)
          .translate(1.1 + i * 0.32, 0.75, -2.6),
      ),
      pipe(0.09, 0.09, 1.9)
        .rotateZ(Math.PI / 2)
        .translate(1.75, 1.35, -2.6),
      ball(0.13, 0.75, 0.12, -1.3),
      ball(0.13, 1.55, 0.12, -1.1),
      pipe(0.07, 0.07, 0.8)
        .rotateZ(Math.PI / 2 - 0.02)
        .rotateY(-0.25)
        .translate(1.15, 0.12, -1.2),
    ]),
    std('#efe3c6', { roughness: 0.7 }),
  );
  caves.dino.o.add(rex, bones);
}
// Twelve kilometres: the deepest hole people ever made.
{
  const d = drill(3.4);
  d.position.set(1.42, 0.9, -1.5);
  const sign = board(['HUMANS', 'GAVE UP', 'HERE'], 1.55, 1.35, { size: 230 });
  sign.position.set(-1.32, 2.15, -1.6);
  sign.rotation.set(0, 0.16, 0.04);
  const post = mesh(round(0.14, 1.6, 0.1, 0.03, -1.32, 0.75, -1.68), std('#7a4a26'));
  const helmet = group(
    mesh(
      new THREE.SphereGeometry(0.3, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      std('#ffc21f', { clearcoat: 1, roughness: 0.2 }),
    ),
    mesh(pipe(0.38, 0.38, 0.035), std('#ffc21f', { clearcoat: 1, roughness: 0.2 })),
  );
  helmet.position.set(-1.7, 0.03, -0.9);
  helmet.rotation.z = 0.1;
  caves.drill.o.add(d, sign, post, helmet);
}
// Three thousand kilometres: a sea of iron. Somebody is on holiday.
const glow = new THREE.ShaderMaterial({
  uniforms: { time },
  vertexShader:
    'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 p; uniform float time; ${NOISE}
    void main(){ float f=fb(vec3(p.x*.9,p.y*.9-time*.35,p.z)+fb(p*1.7+time*.2)); vec3 c=mix(vec3(.45,.03,.0),vec3(.95,.22,.015),smoothstep(.28,.5,f)); c=mix(c,vec3(1.,.62,.12),smoothstep(.5,.68,f)); c+=vec3(.35,.2,.05)*smoothstep(.12,0.,abs(p.y-4.6));
      gl_FragColor=vec4(c*.82,1.); }`,
});
const SEA = 4.6;
const float = duck();
float.scale.setScalar(0.95);
{
  const sea = new THREE.Mesh(
    new THREE.BoxGeometry(14, SEA, 2.4, 60, 1, 1).translate(0, SEA / 2, -2.2),
    glow,
  );
  const shades = mesh(
    one([
      round(0.02, 0.16, 0.22, 0.008, -0.66, 0.82, 0.13),
      round(0.02, 0.16, 0.22, 0.008, -0.66, 0.82, -0.13),
      round(0.02, 0.05, 0.5, 0.008, -0.66, 0.88, 0),
    ]),
    std('#111111', { roughness: 0.08, clearcoat: 1 }),
  );
  float.add(shades);
  caves.iron.o.add(sea, float);
}
const bubbles = Array.from({ length: 9 }, (_, i) => {
  const o = new THREE.Mesh(ball(1), lamp('#ffb03a', 1.2));
  o.userData = { x: (hash(i, 1) - 0.5) * 4.4, big: 0.09 + 0.16 * hash(i, 2), late: hash(i, 3) };
  caves.iron.o.add(o);
  return o;
});
// The middle of the Earth: this is why it turns.
caves.core.o.children[0].material = new THREE.ShaderMaterial({
  uniforms: { time },
  vertexShader:
    'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 p; uniform float time; ${NOISE}
    void main(){ vec2 q=p.xy-vec2(0.,${(ROOMS.core.to - CORE).toFixed(2)}); float r=length(q); float a=atan(q.y,q.x);
      float ray=.5+.5*sin(a*14.+time*.8); float f=fb(vec3(q*.7,time*.25));
      vec3 c=mix(vec3(.98,.60,.16),vec3(.50,.10,.02),smoothstep(.4,4.6,r+f)); c+=vec3(.16,.09,.015)*ray*smoothstep(6.,1.,r);
      gl_FragColor=vec4(c*.62,1.); }`,
});
const wheel = makeWheel();
const hamster = makeHamster();
const engine = new THREE.Group();
const BIG = 1.42;
const MID = ROOMS.core.to - CORE;
{
  wheel.turning.scale.setScalar(BIG);
  hamster.holder.scale.setScalar(0.967 * BIG);
  hamster.holder.rotation.y = Math.PI / 2;
  hamster.holder.position.y = -0.985 * BIG;
  engine.add(wheel.turning, hamster.holder);
  engine.position.set(0, MID, -1.85);
  const steel = std('#8d98a3', { metalness: 0.8, roughness: 0.35 });
  const legs = mesh(
    one(
      [-1, 1].map((k) =>
        round(0.2, MID + 0.2, 0.2, 0.05)
          .rotateZ(k * 0.24)
          .translate(k * 0.98, MID / 2 - 0.05, -2.75),
      ),
    ),
    steel,
  );
  const sign = board(['EARTH MOTOR', 'DO NOT DISTURB'], 2.9, 1.05, {
    size: 170,
    back: '#ffd21f',
    ink: '#1b1420',
    frame: '#1b1420',
  });
  sign.position.set(0, MID + 2.75, -2.3);
  caves.core.o.add(engine, legs, sign);
}
const gears = [
  [-1.75, MID - 2.35, 0.95, 14, '#c98a2e', 1],
  [1.72, MID - 2.45, 0.82, 12, '#a8b2bc', -1],
  [-1.95, MID + 1.75, 0.7, 10, '#a8b2bc', -1],
  [1.98, MID + 1.7, 0.8, 12, '#c98a2e', 1],
].map(([x, y, r, n, c, way]) => {
  const o = gear(r, n, c);
  o.position.set(x, y, -2.9);
  o.userData = { way: way / r };
  caves.core.o.add(o);
  return o;
});
// Almost there: two who only know this side.
const birds = [
  [-1.45, -1.3, 0.25, 1.15],
  [1.5, -1.75, Math.PI - 0.3, 0.92],
].map(([x, z, turn, big]) => {
  const o = kiwi();
  o.position.set(x, 0, z);
  o.rotation.y = -turn;
  o.scale.setScalar(big * 1.25);
  caves.far.o.add(o);
  return o;
});
{
  const egg = mesh(ball(0.26, 0, 0.3, 0, 0.8, 1.1, 0.8), std('#fff6e4', { roughness: 0.4 }));
  egg.position.set(0.2, 0, -2.6);
  const nest = mesh(
    new THREE.TorusGeometry(0.42, 0.14, 12, 40).rotateX(Math.PI / 2).translate(0.2, 0.12, -2.6),
    std('#b98a4a', { roughness: 1 }),
  );
  caves.far.o.add(egg, nest);
}

// ---- The two ends of the shaft.
function meadow(words, night) {
  const o = new THREE.Group();
  const blades = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.022, 0.24, 5).translate(0, 0.1, 0),
    std('#ffffff', { roughness: 0.8 }),
    5200,
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  for (let i = 0; i < 5200; i++) {
    const x = (hash(i, 1) - 0.5) * 8;
    const z = -0.02 - 6 * hash(i, 2) ** 1.8;
    const free = Math.hypot(x, z) > SHAFT + 0.05;
    q.setFromEuler(new THREE.Euler((hash(i, 3) - 0.5) * 0.7, 0, (hash(i, 4) - 0.5) * 0.7));
    m.compose(v(x, 0, z), q, v(1, 1, 1).multiplyScalar(free ? 0.6 + 0.8 * hash(i, 5) : 0));
    blades.setMatrixAt(i, m);
    blades.setColorAt(
      i,
      c
        .set(night ? '#2f6a3a' : '#5aa52c')
        .lerp(new THREE.Color(night ? '#4f8a4c' : '#a8d04a'), hash(i, 6)),
    );
  }
  blades.receiveShadow = true;
  blades.frustumCulled = false;
  const hills = [
    [-3.4, -9.5, 4.2, '#4f9a34'],
    [3.6, -10.5, 5, '#6bb23f'],
    [0.4, -13, 5.6, '#86c25a'],
  ].map(([x, z, r, color]) =>
    mesh(
      ball(r, x, -r * 0.62, z, 1.25, 0.8, 0.6),
      std(night ? new THREE.Color(color).multiplyScalar(0.3) : color, { roughness: 1 }),
    ),
  );
  const sign = board([words], words.length > 6 ? 1.75 : 1.2, 0.5, { size: 230 });
  sign.position.set(1.45, 1.35, -1.75);
  sign.rotation.set(0, -0.12, -0.035);
  const post = mesh(round(0.11, 1.4, 0.09, 0.03, 1.45, 0.65, -1.83), std('#7a4a26'));
  o.add(blades, ...hills, sign, post);
  earth.add(o);
  return o;
}
const SEAT = -1.02;
function sitter(grey) {
  const kept = [ORANGE.clone(), STRIPE.clone()];
  if (grey) {
    ORANGE.set('#8f9aa8');
    STRIPE.set('#3d4654');
  }
  const cat = sittingCat(SECONDS);
  if (grey)
    cat.holder.traverse((o) => {
      if (o.material?.color?.getHexString() === 'd9782a') o.material.color.set('#7d8896');
    });
  ORANGE.copy(kept[0]);
  STRIPE.copy(kept[1]);
  cat.holder.position.x = SEAT;
  return cat;
}
const here = { land: meadow('SPAIN', false), cat: sitter(false) };
const there = { land: meadow('NEW ZEALAND', true), cat: sitter(true) };
here.land.add(here.cat.holder);
there.land.add(there.cat.holder);
there.land.position.y = -LONG;
there.land.rotation.z = Math.PI;

const sky = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: { night: { value: 0 } },
    vertexShader:
      'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform float night; ${NOISE}
      void main(){ float y=p.y; vec3 day=mix(vec3(.93,.95,.88),vec3(.22,.55,.98),smoothstep(-1.,11.,y));
        float cl=smoothstep(.45,.7,fb(vec3(p.x*.22,p.y*.5,2.))); day=mix(day,vec3(1.1),cl*.75*smoothstep(0.,3.,y));
        vec3 dark=mix(vec3(.07,.09,.24),vec3(.012,.02,.08),smoothstep(0.,10.,y));
        for(int k=0;k<2;k++){ vec2 q=p*(1.3+float(k)*1.4); vec2 i=floor(q); float r=h3(vec3(i,float(k))); vec2 o=vec2(h3(vec3(i,3.)),h3(vec3(i,9.)))*.7+.15; dark+=step(.72,r)*exp(-dot(fract(q)-o,fract(q)-o)*(260.+500.*h3(vec3(i,5.))))*vec3(.8,.86,1.); }
        vec2 m=p-vec2(-3.1,8.2); float d=length(m); dark=mix(dark,vec3(.98,.95,.84)*(.86+.14*fb(vec3(m*2.,1.))),1.-smoothstep(1.1,1.16,d)); dark+=vec3(.25,.27,.35)*exp(-d*.7)*.6;
        gl_FragColor=vec4(mix(day,dark,night),1.); }`,
  }),
);
sky.position.set(0, 0, -20);
sky.renderOrder = -5;
scene.add(sky);

const { o: red, m: skin } = bowling(BALL);
scene.add(red);
const soft = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const s = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  s.addColorStop(0, 'rgba(255,255,255,.5)');
  s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const steam = Array.from({ length: 16 }, () => {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: soft, color: '#dfe6f2', transparent: true, depthWrite: false }),
  );
  scene.add(s);
  return s;
});

const pulse = (t, at, wide = 0.1) => Math.max(0, 1 - Math.abs(t - at) / wide);
/** The paw comes from above, touches the ball at `at` and goes down with it for a moment. */
function paw(t, at, y) {
  const k = smooth(at - 0.4, at - 0.04, t) * (1 - smooth(at + 0.3, at + 0.62, t));
  const rest = [0.32, 0.55, 0.12];
  const follow = Math.min(0, y - 0.3);
  const on = [-SEAT - 0.12, Math.max(0.02, 0.3 + BALL + 0.2 + follow), 0.02];
  const p = rest.map((a, i) => lerp(a, on[i], k));
  p[1] += 0.42 * Math.sin(k * Math.PI) * (t < at ? 1 : 0.4);
  return { at: p, press: k };
}
const wrap = (t) => (t > SECONDS / 2 ? t - SECONDS : t);

function place(t) {
  time.value = t;
  const s = fallen(t);
  const roll = turned(t);
  const front = ahead(t);
  // The ball stays in the middle; the Earth moves and turns around it.
  const eye = 1.05 * front;
  earth.rotation.z = roll;
  earth.position.set(-Math.sin(roll) * s, Math.cos(roll) * s, 0);
  earth.updateMatrixWorld(true);
  const world = (x, y, z) => v(x, y, z).applyMatrix4(earth.matrixWorld);
  for (const o of earth.children)
    if (o.userData.span) o.visible = s > o.userData.span[0] - 6 && s < o.userData.span[1] + 6;
  for (const c of Object.values(caves)) c.o.visible = s > c.from - 6.5 && s < c.to + 6.5;
  here.land.visible = s < 7;
  there.land.visible = s > LONG - 7;
  const night = s > CORE ? 1 : 0;
  sky.material.uniforms.night.value = night;
  sky.visible = here.land.visible || there.land.visible;
  sky.position.y = night ? s - LONG : s;

  // Light: the sun only reaches the top; below every cave has its own.
  const top = Math.max(1 - smooth(2, 6, s), 0);
  const dark = smooth(LONG - 8, LONG - 3, s);
  sun.intensity = lerp(lerp(1.45, 2.9, top), 1.15, dark);
  sun.color.set('#ffedd2').lerp(new THREE.Color('#b9cdff'), dark);
  dome.intensity = lerp(lerp(0.7, 1, top), 0.55, dark);
  scene.environmentIntensity = lerp(lerp(0.42, 0.72, top), 0.34, dark);
  const by = Object.values(caves)
    .map((c) => ({ c, d: Math.max(0, c.from - s, s - c.to) }))
    .sort((a, b) => a.d - b.d);
  near.forEach((l, i) => {
    const { c, d } = by[i];
    l.color.set(c.light[0]);
    l.intensity = c.light[1] * (1 - smooth(2.5, 6, d));
    const y = c.o.rotation.z ? -c.from - c.high * 0.68 : -c.to + c.high * 0.68;
    l.position.copy(world(0.9, y, 0.6));
  });

  // The ball.
  const h = heat(t);
  red.position.set(0, 0, 0);
  red.rotation.set(s * 0.55, 0.5 + s * 0.13, 0);
  skin.emissive.set('#ff4a08');
  skin.emissiveIntensity = 2.1 * h;
  hot.position.set(0, 0, 1);
  hot.intensity = 14 * h;
  steam.forEach((o, i) => {
    const u = (t * 0.8 + hash(i, 1)) % 1;
    const k = smooth(TOP - 0.6, TOP, t) * (1 - smooth(TAP, TAP + 0.25, t));
    o.visible = k > 0;
    o.position.set(
      (hash(i, 2) - 0.5) * 0.7 + 0.2 * Math.sin(u * 5 + i),
      0.3 + 1.6 * u,
      0.1 * hash(i, 3),
    );
    o.scale.setScalar(0.35 + 0.7 * u);
    o.material.opacity = 0.35 * k * (1 - u);
  });

  // Who sees it go by.
  const passing = (room, wide = 1.6) => {
    const c = caves[room];
    return { d: s - (c.from + c.to) / 2, k: Math.exp(-(((s - (c.from + c.to) / 2) / wide) ** 2)) };
  };
  {
    const { d, k } = passing('mole', 1.5);
    const after = smooth(-0.6, 1.2, d) * (1 - smooth(6, 9, d));
    digger.head.rotation.set(
      0.32 - 0.3 * k + 0.42 * after,
      0.75 * k + 0.5 * after,
      0.12 * Math.sin(t * 3) * k,
    );
    digger.news.rotation.set(-0.25 - 0.5 * k, 0, 0.08 * Math.sin(t * 40) * k);
    digger.news.position.y = 0.78 - 0.12 * after;
  }
  metro.position.x = rails(t);
  {
    const { d, k } = passing('dino', 2);
    // It waits with its mouth open. It has had practice at being too late.
    const open = smooth(-7, -2.4, d) * (1 - smooth(0.55, 0.85, d));
    const back = t > TAP ? 0.6 * k : 0;
    rex.jaw.rotation.z = -0.62 * Math.max(open * (t < TOP ? 1 : 0), back);
    rex.skull.rotation.z = 0.24 * open - 0.12 * smooth(0.6, 1, d) * (1 - smooth(4, 7, d));
    rex.eye.children[1].position.set(0.02 * clamp(-d), -0.05 * clamp(d, -1, 1), 0);
  }
  float.position.set(
    -1.25 + 0.12 * Math.sin(t * 1.3),
    SEA - 0.12 + 0.07 * Math.sin(t * 3.1),
    -1.55,
  );
  float.rotation.set(0.06 * Math.sin(t * 2.3), Math.PI + 0.5, 0.08 * Math.sin(t * 2.7));
  for (const b of bubbles) {
    const { x, big, late } = b.userData;
    const u = (t * 0.55 + late) % 1;
    b.position.set(x, SEA - 0.25 + 0.4 * smooth(0, 0.7, u), -1.4 - 0.5 * late);
    b.scale.setScalar(u < 0.82 ? big * smooth(0, 0.7, u) : 0.0001);
  }
  {
    const fear = startled(t);
    const run = 1 - fear;
    // Whole turns, so that the film can begin again; it slows down while he hangs on.
    const slip = 4 * (smooth(9.95, 10.2, t) * Math.max(0, Math.min(t, 11.3) - 9.95));
    wheel.turning.rotation.z = -(t * 7 - slip);
    hamster.holder.position.y =
      -0.985 * BIG +
      0.35 * fear * Math.abs(Math.sin((t - 9.95) * 9)) * Math.exp(-Math.max(0, t - 9.95) * 2.5);
    hamster.pose({ stride: t * 6.5, run, turn: [-1.2 * fear, 0.1 * fear] });
    engine.rotation.z = 0.04 * fear * Math.sin(t * 38);
    for (const g of gears) g.rotation.z = g.userData.way * t * 1.6 * (1 - 0.6 * fear);
  }
  birds.forEach((o, i) => {
    const { d, k } = passing('far', 2.2);
    o.head.rotation.z = clamp(-d * 0.16, -0.5, 0.55) + 0.15 * k;
    o.position.y =
      0.22 *
      Math.max(0, Math.sin(clamp((d + 0.2 - 0.3 * i) / 2.4) * Math.PI)) *
      (t < TOP ? 1 : 0.5);
  });

  // The cats.
  {
    const u = wrap(t);
    const gone = smooth(0.15, 0.5, u) * (u < 5 ? 1 : 0);
    const waits = u < 0 ? smooth(-1.1, -0.7, u) : 1;
    let lid = lerp(0.42, 0.22, waits);
    for (const b of [0.95]) lid = lerp(lid, 1, pulse(u, b));
    here.cat.pose({ ...paw(u, 0, -s), look: [0.62, lerp(-0.12, -0.55, gone)], tilt: 0.06, lid, t });
  }
  {
    const up = LONG - s;
    const sees = smooth(12.6, 13.3, t);
    const wow = smooth(TOP - 0.5, TOP - 0.1, t) * (1 - smooth(TAP - 0.35, TAP - 0.15, t));
    let lid = lerp(0.45, 0.02, wow);
    lid = lerp(lid, 1, Math.max(pulse(t, 14.2, 0.09), pulse(t, 14.38, 0.09)));
    there.cat.pose({
      ...paw(t, TAP, -up),
      look: [0.62, lerp(-0.45, 0, sees) - 0.4 * smooth(TAP + 0.1, TAP + 0.4, t)],
      tilt: 0.1 * wow,
      lid,
      t,
    });
  }

  const shake =
    0.012 * smooth(4, 8, Math.abs(fallen(t + 0.01) - fallen(t - 0.01)) / 0.02) * (t > 7 ? 1 : 0.4);
  const wave = (n) => (Math.sin(t * 61 + n * 2.1) + Math.sin(t * 97 + n * 4.7)) * shake;
  return {
    from: v(0.25 + wave(1), eye + 0.35 + wave(2), 12.9),
    look: v(wave(3), eye + wave(4), 0),
    open: 0.06,
    focus: v(0, 0, -0.5),
    fov: 34,
  };
}

const drawAll = lens({ renderer, scene, W, H, SECONDS, SAMPLES: 24, lights, place, far: 120 });
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');
function text(words, x, y, size, fill, { pop = 0, alpha = 1 } = {}) {
  if (alpha <= 0 || !words) return;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px "Arial Black", Arial`;
  g.translate(x, y);
  const fit = Math.min(1, 980 / g.measureText(words).width) * (1 + pop);
  g.scale(fit, fit);
  g.lineWidth = size * 0.17;
  g.strokeStyle = '#1b1420';
  g.strokeText(words, 0, 0);
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
function picture(t) {
  drawAll(t);
  g.drawImage(renderer.domElement, 0, 0);
  const title = t < 3 ? 1 - smooth(1.15, 1.3, t) : smooth(SECONDS - 0.5, SECONDS - 0.3, t);
  text('A HOLE THROUGH', W / 2, 175, 100, '#ffffff', { alpha: title });
  text('THE EARTH', W / 2, 295, 128, '#ffd23c', { alpha: title });
  const s = fallen(t);
  const landed = t > TOP - 0.35 && t < TAP + 0.25;
  if (!landed)
    text(
      Math.abs(s - 35.1) < 2.2 && t < TOP ? '12,262 m' : label(depth(s)),
      W / 2,
      215,
      150,
      '#ffd23c',
      {
        // Out of the way before the second cat comes into the picture.
        alpha: (1 - title) * (t < 3 ? smooth(1.2, 1.35, t) : 1) * (1 - smooth(81, 83, s)),
      },
    );
  else
    text('OTHER SIDE!', W / 2, 215, 130, '#ffffff', {
      pop: 0.3 * Math.exp(-(t - TOP + 0.35) * 10),
    });
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(9.9);
recorder(canvas, picture);
/** How much air there is between the ball and everything else, measured on every corner of every shape: [least, thing, moment]. */
window.measure = () => {
  const least = {};
  const p = v();
  for (let t = 0; t < SECONDS; t += 1 / 30) {
    place(t);
    scene.updateMatrixWorld(true);
    const look = (name, o) => {
      if (!o.visible) return;
      o.traverse((m) => {
        if (!m.isMesh || m.isInstancedMesh) return;
        const at = m.geometry.attributes.position;
        for (let i = 0; i < at.count; i += at.count > 9000 ? 5 : 1) {
          const d = p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).length() - BALL;
          if (!least[name] || d < least[name][0])
            least[name] = [Number(d.toFixed(3)), Number(t.toFixed(2))];
        }
      });
    };
    for (const c of Object.values(caves)) look(c.id, c.o);
    look('here', here.land);
    look('there', there.land);
  }
  return least;
};
window.ready = true;
