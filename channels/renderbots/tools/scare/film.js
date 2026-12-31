/** Film 037: T-Rex, dog, shark, monster — she is bored. Then a hamster rolls a cucumber to her. */
import * as THREE from 'three';
import { makeCity } from '/domino/city.js';
import { at, ball, box, group, mesh, one, pipe, std, TAU } from '/kit/solids.js';
import { clamp, hash, lerp, popped, room, show, smooth, studio, v, W, words } from '/kit/studio.js';
import { apart } from '/kit/touch.js';
import { cucumber } from '/magnet/props.js';
import { sittingCat } from '/table/cat.js';
import { earthMap } from '/table/earth.js';
import { makeHamster } from '/wheel/hamster.js';
import { dog, giant, rex, shark } from '/zoo/heads.js';
import {
  fear,
  GUESTS,
  height,
  helper,
  roar,
  roll,
  SECONDS,
  SMALL,
  THICK,
  TIMES,
  up,
} from './model.mjs';

/** `opening` of show.json: 'jaws' (the owner's choice), 'above' or 'behind'. The film ends where it begins, so the last second belongs to it too. */
const { opening = 'jaws', times } = await (await fetch('/show.json')).json();
const s = studio({ fine: 2 });
const { renderer, scene, sun, dome } = s;
const HAZE = new THREE.Color('#cfe3f2');
scene.environment = room(renderer, { sky: '#9cc4ea', soil: '#8a7a5c' });
scene.fog = new THREE.Fog(HAZE, 26, 190);
const night = { value: 0 };
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(400, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { night, haze: { value: HAZE } },
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform float night; uniform vec3 haze;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.42,.66,.95), smoothstep(.0,.3,y)); c=mix(c, vec3(.16,.40,.85), smoothstep(.3,.95,y));
        float cl=smoothstep(.5,.74,fbm(e.xz/(y+.2)*1.3+5.))*smoothstep(.04,.2,y);
        c=mix(c, vec3(1.08,1.0,.97), cl*.85);
        vec3 q=e*70., id=floor(q); float a=h3(id); vec3 f=fract(q)-.5-(vec3(h3(id+3.),h3(id+7.),h3(id+11.))-.5)*.6;
        vec3 dark=vec3(.008,.01,.028)+step(.95,a)*exp(-dot(f,f)*150.)*vec3(1.,.95,.85)*2.6*(.4+a)+vec3(.09,.04,.16)*fbm(e.xy*3.+e.z)*.6;
        gl_FragColor=vec4(mix(c,dark,night),1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
scene.add(sky);

// ---- Down here: a garden wall, behind it the town.
const world = new THREE.Group();
scene.add(world);
const stone = (() => {
  const blocks = [];
  for (let row = 0; row < 7; row++)
    for (let i = -7; i <= 7; i++) {
      const x = i * 1.15 + (row % 2) * 0.57;
      const g = box(1.11, 0.46, 1.5 - 0.05 * hash(i, row), 0.05, x, -0.42 - row * 0.5, 0.25);
      const c = new THREE.Color('#d8bfa0').multiplyScalar(0.86 + 0.26 * hash(i + 20, row));
      const n = g.attributes.position.count;
      g.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(
          Array.from({ length: n * 3 }, (_, k) => [c.r, c.g, c.b][k % 3]),
          3,
        ),
      );
      blocks.push(g);
    }
  return mesh(one(blocks), std('#ffffff', { vertexColors: true, roughness: 0.9 }));
})();
const top = mesh(
  one(
    Array.from({ length: 9 }, (_, i) => box(1.95, 0.18, 1.9, 0.045, (i - 4) * 1.98, -0.09, 0.25)),
  ),
  std('#efdcc0', { roughness: 0.75 }),
);
const joints = mesh(box(18, 3.6, 1.3, 0.02, 0, -2, 0.25), std('#a98f74', { roughness: 1 }));
world.add(stone, top, joints);
const lawn = mesh(
  new THREE.CircleGeometry(300, 60).rotateX(-Math.PI / 2),
  std('#86b552', { roughness: 1 }),
);
lawn.position.y = -4;
world.add(lawn);
const city = makeCity((_x, z, r) => z + r < -16);
city.scale.setScalar(0.24);
city.rotation.y = 0.35;
city.position.set(-24, -4, -8);
world.add(city);
for (const [x, z, k, c] of [
  [-4.6, -4.6, 1.5, '#6aa040'],
  [5.2, -5.2, 1.75, '#79ab45'],
  [-7.4, -9, 2, '#5f9a3e'],
  [8.4, -10, 2.2, '#e79ab4'],
])
  world.add(
    at(
      group(
        mesh(pipe(0.14 * k, 0.2 * k, 2 * k, 0, k, 0), std('#7a5236')),
        mesh(
          one(
            [
              ball(0.95, 0, 2.4, 0),
              ball(0.62, 0.65, 2, 0.2),
              ball(0.66, -0.6, 2.1, -0.1),
              ball(0.55, 0.05, 3.1, 0),
            ].map((g) => g.scale(k, k, k)),
          ),
          std(c, { roughness: 0.9 }),
        ),
      ),
      x,
      -4,
      z,
    ),
  );

// ---- She.
const cat = sittingCat(SECONDS);
const she = new THREE.Group();
const place = cat.holder.children[0].position.clone();
cat.holder.position.set(-place.x, 0, -place.z);
she.add(cat.holder);
scene.add(she);

// ---- And they.
const beasts = { rex: rex(), dog: dog(), shark: shark(), giant: giant() };
const PLACES = {
  rex: { from: [0.75, -3.6, -3.3], to: [0.7, 3.5, -2.9], size: 1.75, turn: -0.3 },
  dog: { from: [-2.5, -2.6, -1.9], to: [-2.0, 1.5, -1.85], size: 1.5, turn: 0.42 },
  shark: { from: [2.6, -3.2, -2.1], to: [2.32, 1.0, -1.9], size: 1.35, turn: -0.42 },
  giant: { from: [0, -9, -11.6], to: [-0.35, 7.35, -11.2], size: 3.5, turn: 0.04 },
};
for (const [id, p] of Object.entries(PLACES)) {
  beasts[id].scale.setScalar(p.size);
  world.add(beasts[id]);
}
/** Where everybody is in the first and in the last picture. turn: which way he looks; bow: how far he leans over. */
const HOOK = {
  above: {
    rex: { spot: [0.95, 2.7, -3.6], size: 1.55, turn: -0.12, bow: -0.75, jaw: 1 },
    dog: { spot: [-1.75, 1.0, -2.1], size: 1.35, turn: 0.2, bow: -0.6, jaw: 1 },
    shark: { spot: [1.95, 0.6, -2.0], size: 1.2, turn: -0.2, bow: -0.55, jaw: 1 },
    giant: { spot: [-0.9, 1.2, -7.4], size: 2.0, turn: 0.05, bow: -0.8, jaw: 1 },
    shot: { from: [0, 11.2, 6.6], look: [0, 1.0, -1.75], fov: 43 },
    gaze: 0.75,
  },
  jaws: {
    rex: { spot: [0, 2.25, -5.5], size: 4.5, turn: 0, bow: -0.5, jaw: 1.5 },
    shot: { from: [0.05, 1.7, 6.2], look: [0.05, 1.9, 0], fov: 43 },
    gaze: 0,
  },
}[opening];
/** How much the hook rules: 1 in the first picture, 0 while the others come one by one, 1 at the end again. */
const hooked = (t) =>
  HOOK ? 1 - smooth(1.45, 2.4, t) + smooth(SECONDS - 1.05, SECONDS - 0.1, t) : 0;
const green = cucumber();
green.scale.setScalar(THICK / 0.105);
const ham = makeHamster();
ham.holder.scale.setScalar(SMALL);
world.add(green, ham.holder);
// Dust where she sat, and a trail behind her.
const puffs = Array.from({ length: 46 }, (_, i) => {
  const m = mesh(new THREE.SphereGeometry(1, 20, 14), std('#fff6ea', { roughness: 1 }));
  m.castShadow = false;
  scene.add(m);
  return { m, i };
});

// ---- Up there.
const space = new THREE.Group();
const { map } = earthMap();
const globe = mesh(
  new THREE.SphereGeometry(1, 96, 64),
  new THREE.MeshStandardMaterial({ map, roughness: 0.9 }),
);
globe.scale.setScalar(13);
globe.position.set(0, -15.2, -9);
globe.rotation.set(1.05, 1.3, 0);
const moon = mesh(new THREE.SphereGeometry(1, 64, 48), std('#d9d4ca', { roughness: 1 }));
moon.scale.setScalar(1.5);
moon.position.set(3.4, 4.6, -8);
const holes = one(
  Array.from({ length: 16 }, (_, i) => {
    const d = v(hash(i, 1) - 0.5, hash(i, 2) - 0.5, 0.25 + hash(i, 3) * 0.6).normalize();
    const g = new THREE.CircleGeometry(0.07 + 0.16 * hash(i, 4), 28);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 0, 1), d)).translate(
      d.x * 1.004,
      d.y * 1.004,
      d.z * 1.004,
    );
    return g;
  }),
);
moon.add(new THREE.Mesh(holes, std('#b6b0a6', { roughness: 1 })));
space.add(globe, moon);
scene.add(space);

const middle = v();
const lights = [
  { light: sun, dir: v(-0.62, 0.72, 0.8).normalize(), wide: 0.07, centre: middle, reach: 13 },
  { light: dome, dir: v(0.5, 1, 0.6).normalize(), wide: 1, centre: middle, reach: 9 },
];
const mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
// Close to the two of them, then a step back for every new one.
const SHOTS = [
  [0, [0.1, 2.0, 7.3], [0.1, 2.5, 0], 43],
  [2.5, [0.05, 2.0, 7.1], [0.05, 2.45, 0], 43],
  [3.4, [-0.25, 2.0, 8.0], [-0.15, 2.4, 0], 43],
  [5.6, [0.1, 2.1, 8.7], [0.05, 2.4, 0], 43],
  [8.2, [0.05, 2.0, 10.9], [0.05, 3.75, 0], 43],
  [10.9, [0.05, 2.0, 10.4], [0.05, 3.65, 0], 43],
  [12.1, [0.75, 1.8, 7.9], [0.62, 1.35, 0], 40],
  [13.6, [0.8, 1.7, 7.2], [0.62, 1.3, 0], 40],
  [14.3, [0.75, 1.7, 7.2], [0.56, 1.5, 0], 43],
];
const AFTER = [
  [17.5, [0.3, 2.1, 10.9], [0.15, 3.75, 0], 43],
  [18.3, [0.3, 2.1, 10.6], [0.15, 3.65, 0], 43],
  [19.1, [0.55, 1.9, 8.4], [0.45, 2.15, 0], 43],
  [20.2, [0.15, 1.95, 7.5], [0.12, 2.3, 0], 43],
  [SECONDS, [0.1, 2.0, 7.3], [0.1, 2.5, 0], 43],
];
function along(list, t) {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const [a, b] = [list[i], list[i + 1]];
  const k = smooth(a[0], b[0], t);
  return { from: mix(a[1], b[1], k), look: mix(a[2], b[2], k), fov: lerp(a[3], b[3], k) };
}

function place_(t) {
  const up_ = t >= TIMES.space - 0.12 && t < TIMES.back;
  world.visible = !up_;
  space.visible = up_;
  night.value = up_
    ? 1
    : smooth(TIMES.space - 0.6, TIMES.space - 0.12, t) * (t < TIMES.back ? 1 : 0);
  scene.environmentIntensity = up_ ? 0.3 : 0.6;
  sun.intensity = 2.9;
  dome.intensity = up_ ? 0.35 : 0.9;

  // ---- Everybody who wants to frighten her.
  for (const guest of GUESTS) {
    const b = beasts[guest.id];
    const p = PLACES[guest.id];
    const k = up(guest, t);
    const loud = roar(guest, t);
    const hook = HOOK?.[guest.id];
    const w = hook ? hooked(t) : 0;
    b.visible = k > 0.01 || w > 0.01;
    const shake = loud * 0.035 * p.size;
    const spot = mix(mix(p.from, p.to, k), hook?.spot ?? p.to, w);
    b.scale.setScalar(lerp(p.size, hook?.size ?? p.size, w));
    b.position.set(
      spot[0] + shake * Math.sin(t * 71),
      spot[1] + shake * Math.sin(t * 83 + 1) + 0.04 * Math.sin(t * 1.9 + p.size),
      spot[2] + 0.18 * loud * p.size * 0.5,
    );
    // After the bang they look up behind her, then at the thing on the wall.
    const above =
      smooth(TIMES.go + 0.05, TIMES.go + 0.35, t) * (1 - smooth(TIMES.look, TIMES.look + 0.25, t));
    const seen = smooth(TIMES.look, TIMES.look + 0.25, t) * (t < TIMES.land ? 1 : 0);
    const gaze = [
      (spot[0] > 1 ? -0.3 : spot[0] < -1 ? 0.3 : 0) + 0.35 * seen * (spot[0] > 1 ? 0 : 1),
      -0.3 + 0.8 * above - 0.3 * seen,
    ];
    b.rotation.set(
      (-0.16 * loud - 0.5 * above + 0.16 * seen) * (1 - w) + (hook?.bow ?? 0) * w,
      lerp(p.turn, hook?.turn ?? 0, w) + 0.03 * Math.sin(t * 1.3 + p.size),
      0.03 * Math.sin(t * 2.1 + p.size * 3),
      'YXZ',
    );
    b.act({
      jaw: lerp(
        0.12 + 0.88 * loud + 0.4 * above,
        (hook?.jaw ?? 1) * (0.72 + 0.28 * roar(GUESTS[0], t)),
        w,
      ),
      open: 0.15 + 0.85 * loud + 0.6 * above + 0.8 * seen,
      wave: Math.max(loud, seen) * Math.sin(t * 24),
      lid: clamp(0.3 - 0.35 * Math.max(above, seen) - 0.1 * loud),
      anger: 0.42 * (1 - Math.max(above, seen)),
      look: gaze,
    });
  }
  // ---- She.
  const h = height(t);
  const wide =
    smooth(TIMES.know, TIMES.know + 0.18, t) * (1 - smooth(TIMES.land + 0.25, TIMES.land + 1.1, t));
  const see = smooth(TIMES.see, TIMES.see + 0.55, t) * (1 - smooth(TIMES.go, TIMES.go + 0.2, t));
  const yawn = smooth(9.5, 9.9, t) * (1 - smooth(10.9, 11.2, t));
  const blinks = [1.7, 4.5, 6.9, 20.9].reduce((m, b) => Math.max(m, 1 - Math.abs(t - b) / 0.13), 0);
  cat.pose({
    at: [place.x + 0.2, 0.1, place.z + 0.47],
    press: 0,
    look: [
      0.62 * see,
      (HOOK?.gaze ?? 0) * hooked(t) - 0.24 * see + 0.02 * Math.sin((t / SECONDS) * TAU * 3),
    ],
    tilt: 0.05 * Math.sin((t / SECONDS) * TAU * 4) * (1 - wide),
    lid: clamp(lerp(0.44 + 0.5 * Math.max(blinks, yawn), -0.05, wide)),
    sly: 0.1 * (1 - wide),
    t,
  });
  cat.eyes.forEach((e, i) => {
    e.scale.setScalar(1 + 0.24 * wide);
    e.rotation.set(0.12 * see, 0.42 * see * (1 - 0.4 * wide) + (i ? 1 : -1) * 0.02, 0);
  });
  // Before the jump she gets small, in the air she gets long, on landing she is a cushion for a moment.
  const crouch = smooth(TIMES.go - 0.3, TIMES.go - 0.04, t) * (t < TIMES.go ? 1 : 0);
  const long =
    smooth(TIMES.go, TIMES.go + 0.12, t) * (1 - smooth(TIMES.space - 0.4, TIMES.space, t));
  const hit =
    t > TIMES.land ? Math.exp(-(t - TIMES.land) * 7) * Math.cos((t - TIMES.land) * 20) : 0;
  const tall = 1 - 0.13 * crouch + 0.22 * long - 0.13 * hit;
  she.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
  const tremble = smooth(TIMES.know, TIMES.know + 0.1, t) * (t < TIMES.go ? 0.012 : 0);
  if (up_) {
    const u = (t - TIMES.space + 0.12) / (TIMES.back - TIMES.space + 0.12);
    she.position.set(
      lerp(-0.9, 0.7, u),
      lerp(-0.5, 0.55, Math.sin(Math.PI * Math.min(1, u * 1.05))),
      0,
    );
    she.rotation.set(0.25 * Math.sin(u * 3), 0.3 - 0.5 * u, lerp(0.5, -0.75, u));
  } else {
    she.position.set(tremble * Math.sin(t * 170), h, 0);
    she.rotation.set(0, 0, 0);
  }
  const c = roll(t);
  green.visible = c.seen;
  green.position.set(...c.at);
  green.rotation.set(0, 1.2, 0);
  green.rotateX(-c.turn);
  // ---- He.
  const he = helper(t);
  ham.holder.visible = he.seen;
  ham.holder.position.set(...he.at);
  ham.holder.rotation.y = he.yaw;
  // His paws walk on the back of it while it turns under them.
  const paw = (side) => {
    const a = 0.62 + 0.3 * Math.sin(he.stride * TAU + (side > 0 ? Math.PI : 0));
    const out = THICK + 0.022;
    const on = [
      side * 0.2,
      (THICK + out * Math.sin(a)) / SMALL,
      (he.at[0] - c.at[0] - out * Math.cos(a)) / SMALL,
    ];
    return mix([side * 0.17, 0.05, 0.34], on, he.push);
  };
  const wave = 0.07 * Math.sin((t - TIMES.look) * 21);
  ham.pose({
    stride: he.stride,
    run: he.run,
    push: he.push > 0.02 ? [paw(-1), paw(1)] : undefined,
    hand:
      he.hello > 0.02 ? mix([-0.17, 0.05, 0.34], [-0.42 + wave, 0.82, 0.3], he.hello) : undefined,
    turn: [-0.55 * he.her, -0.12 * he.push + 0.42 * he.her + 0.75 * he.up + 0.16 * he.hello],
    tilt: 0.12 * he.her * Math.sin((t - TIMES.rest) * 5) + 0.1 * he.hello,
    shut: he.hello,
  });

  // ---- Dust.
  const dust = t < TIMES.land ? t - TIMES.go : t - TIMES.land;
  for (const { m, i } of puffs) {
    const trail = i >= 26;
    const u = trail ? t - TIMES.go - 0.02 * (i - 26) - 0.03 : dust;
    const on = u > 0 && u < 0.9 && !up_ && !(trail && t > TIMES.space);
    m.visible = on;
    if (!on) continue;
    const a = hash(i, 1) * TAU;
    const far = trail ? 0.12 : 0.5 + 1.25 * (1 - Math.exp(-u * 5)) * (0.6 + 0.6 * hash(i, 2));
    const size =
      (trail ? 0.2 : 0.13) * (0.6 + 0.8 * hash(i, 3)) * Math.sin(Math.PI * clamp(u / 0.9) ** 0.6);
    m.position.set(
      Math.cos(a) * far,
      (trail ? 0.35 + (i - 26) * 0.42 : 0.08) + u * (0.5 + 0.7 * hash(i, 4)),
      0.05 + Math.sin(a) * far * 0.6,
    );
    m.scale.setScalar(Math.max(0.001, size));
  }

  let shot;
  if (up_) {
    shot = { from: [0, 1.2, 8.6], look: [0, 1.0, 0], fov: 44 };
  } else if (t < TIMES.space) {
    shot = along(SHOTS, t);
    // The camera is late: she is already out of the picture when it looks after her.
    const chase = smooth(TIMES.go + 0.1, TIMES.space - 0.1, t);
    shot.look = [
      shot.look[0] * (1 - chase),
      shot.look[1] + 60 * chase ** 2,
      shot.look[2] - 9 * chase,
    ];
  } else shot = along(AFTER, t);
  if (HOOK) {
    const w = hooked(t);
    shot = {
      from: mix(shot.from, HOOK.shot.from, w),
      look: mix(shot.look, HOOK.shot.look, w),
      fov: lerp(shot.fov, HOOK.shot.fov, w),
    };
  }
  const quake =
    Math.max(...GUESTS.map((g) => roar(g, t))) * 0.012 +
    0.05 * Math.exp(-Math.abs(t - TIMES.land) * 9) * (t >= TIMES.land ? 1 : 0);
  shot.look = [
    shot.look[0] + quake * Math.sin(t * 57),
    shot.look[1] + quake * Math.sin(t * 69 + 2),
    shot.look[2],
  ];
  middle.set(0, up_ ? 1 : 2.4, -1.5);
  return { ...shot, focus: up_ ? [0, 1, 0.3] : [0, 1.4, 0.4], open: up_ ? 0.02 : 0.045 };
}

function over(g, t) {
  const first = 1 - smooth(2.3, 2.5, t) + smooth(SECONDS - 0.3, SECONDS - 0.08, t);
  words(g, 'NOTHING SCARES', W / 2, 168, 104, '#ffffff', { alpha: first });
  words(g, 'THIS CAT', W / 2, 296, 150, '#ffd23c', { alpha: first });
  const on = smooth(2.5, 2.65, t) * (1 - smooth(SECONDS - 0.55, SECONDS - 0.35, t));
  const names = [
    ...GUESTS.slice(1).map((x) => [x.at, x.name]),
    [TIMES.all, 'ALL OF THEM'],
    [TIMES.roll, 'CUCUMBER'],
  ];
  const now = names.findLast(([a]) => t >= a);
  const calm = t > TIMES.land;
  if (now && !calm)
    words(g, now[1], W / 2, 168, 118, now[1] === 'CUCUMBER' ? '#8fe04a' : '#ffffff', {
      alpha: on,
      pop: popped(t, now[0]),
    });
  const f = fear(t);
  const hot = f > 0;
  words(
    g,
    `SCARED: ${f}%`,
    W / 2 + (hot && t < TIMES.back ? 7 * Math.sin(t * 90) : 0),
    296,
    118,
    hot ? '#ff4a3c' : '#ffd23c',
    { alpha: on },
  );
  const flash = Math.max(
    smooth(TIMES.space - 0.3, TIMES.space - 0.12, t) *
      (1 - smooth(TIMES.space - 0.12, TIMES.space + 0.15, t)),
    smooth(TIMES.back - 0.15, TIMES.back, t) * (1 - smooth(TIMES.back, TIMES.back + 0.2, t)),
  );
  if (flash > 0) {
    g.fillStyle = `rgba(255,250,242,${0.85 * flash})`;
    g.fillRect(0, 0, W, 1920);
  }
}
/** Air between everybody and everybody, on their real skins; `times` of show.json asks for a few moments only. */
window.measure = () => {
  const least = {};
  const names = { she, wall: top, cucumber: green, hamster: ham.holder, ...beasts };
  const pairs = [
    ...Object.keys(beasts).flatMap((b) => [
      ['she', b],
      ['wall', b],
      ['cucumber', b],
    ]),
    ['she', 'cucumber'],
    ['she', 'hamster'],
    ['hamster', 'cucumber'],
    ['hamster', 'dog'],
    ['hamster', 'shark'],
    ['rex', 'dog'],
    ['rex', 'shark'],
    ['rex', 'giant'],
    ['dog', 'giant'],
    ['shark', 'giant'],
  ];
  const all = [];
  for (let t = 0; t < SECONDS; t += t > TIMES.roll ? 0.15 : 0.45) all.push(t);
  for (const t of times ?? all) {
    if (t > TIMES.space - 0.2 && t < TIMES.back) continue;
    place_(t);
    scene.updateMatrixWorld(true);
    for (const [a, b] of pairs) {
      if (!names[a].visible || !names[b].visible) continue;
      const d = apart(names[a], names[b], { most: 260 });
      const key = `${a} – ${b}`;
      if (d < (least[key]?.[0] ?? 99)) least[key] = [Number(d.toFixed(3)), Number(t.toFixed(2))];
    }
  }
  return least;
};
show({
  studio: s,
  SECONDS,
  lights,
  place: place_,
  over,
  cover: 0.6,
  samples: 16,
  near: 0.1,
  far: 900,
});
