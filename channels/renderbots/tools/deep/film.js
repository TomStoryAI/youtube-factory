/** Film 041: a giant cat holds a turtle and a kitten over the sea, and she is falling asleep. */
import * as THREE from 'three';
import { anyCat } from '/bed/cats.js';
import { ball, cone, group, mesh, one, std, TAU } from '/kit/solids.js';
import { clamp, hash, lerp, show, smooth, studio, v, W, words } from '/kit/studio.js';
import { apart } from '/kit/touch.js';
import {
  BREATH,
  DEEP,
  dry,
  fin,
  giantLid,
  HIGH,
  kid,
  level,
  nod,
  SECONDS,
  sneeze,
  story,
  swell,
  TIMES,
  tease,
  tilt,
  turtleLid,
} from './model.mjs';
import { bubbles, sea } from './sea.js';
import { BELLY, duck, turtle } from './turtle.js';

const s = studio({ fine: 2, more: { logarithmicDepthBuffer: true } });
const { renderer, scene, sun, dome } = s;
const water = sea(scene, renderer);
sun.color.set('#fff0d2');
dome.color.set('#cfe6ff');
const T = TIMES;
const TALL = 18;
/** Her middle is a little behind the turtle, so that it sits between her ears. */
const GIANT = [0, 0, -1.4];

const she = anyCat(1);
const boat = turtle();
const giant = anyCat(2.4);
giant.holder.scale.setScalar(TALL);
const toy = duck();
boat.isle.add(she.holder);
scene.add(boat.all, giant.holder, toy);

// A few fish that mind their own business.
const fish = Array.from({ length: 9 }, (_, i) => {
  const skin = std(['#ff9d2e', '#ffd23e', '#ff6f5e'][i % 3], { roughness: 0.4 });
  const o = group(
    mesh(ball(0.16, 0, 0, 0, 1.25, 0.72, 0.42), skin),
    mesh(
      cone(0.12, 0.17, 0, 0, 0, 14)
        .scale(1, 1, 0.25)
        .rotateZ(-Math.PI / 2)
        .translate(-0.25, 0, 0),
      skin,
    ),
    mesh(one([-1, 1].map((k) => ball(0.026, 0.11, 0.03, 0.058 * k))), '#1b1420'),
  );
  scene.add(o);
  return o;
});
// The terror of the seas, seen from above. Below it is as long as her tail.
const grey = std('#56616d', { roughness: 0.45, side: THREE.DoubleSide });
const sail = new THREE.Shape();
sail.moveTo(-0.2, 0);
sail.quadraticCurveTo(-0.12, 0.3, -0.27, 0.52);
sail.quadraticCurveTo(0.08, 0.42, 0.2, 0);
const terror = group(
  mesh(ball(0.17, 0, 0, 0, 1.2, 0.95, 0.8), std('#ff6a12', { roughness: 0.35, clearcoat: 0.5 })),
  mesh(ball(0.12, 0.05, -0.05, 0, 1.15, 0.85, 1), std('#ffd9a0', { roughness: 0.4 })),
  mesh(
    cone(0.12, 0.17, 0, 0, 0, 14)
      .scale(1, 1, 0.25)
      .rotateZ(-Math.PI / 2)
      .translate(-0.27, 0, 0),
    '#ff8a3c',
  ),
  mesh(
    new THREE.ExtrudeGeometry(sail, {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      bevelSegments: 4,
      curveSegments: 24,
    }).translate(0, 0.13, -0.015),
    grey,
  ),
  // Tied on with a ribbon.
  mesh(
    new THREE.TorusGeometry(0.155, 0.018, 10, 40).rotateY(Math.PI / 2).scale(1, 1.04, 0.9),
    '#e8344e',
  ),
  mesh(one([-1, 1].map((k) => ball(0.05, 0.13, 0.045, 0.098 * k))), '#ffffff'),
  mesh(one([-1, 1].map((k) => ball(0.028, 0.158, 0.05, 0.125 * k))), '#1b1420'),
);
terror.scale.setScalar(1.28);
scene.add(terror);
const foam = bubbles(scene, 150);
// What runs off them when they come out of the sea.
const DROPS = 420;
const drops = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 10, 8),
  new THREE.MeshStandardMaterial({
    color: '#e6fbff',
    roughness: 0.1,
    emissive: '#7fd6e0',
    emissiveIntensity: 0.25,
  }),
  DROPS,
);
drops.frustumCulled = false;
scene.add(drops);

const middle = v();
sun.intensity = 2.3;
dome.intensity = 0.65;
scene.environmentIntensity = 0.6;
const lights = [
  { light: sun, dir: v(-0.42, 0.8, 0.72).normalize(), wide: 0.06, centre: middle, reach: 13 },
  { light: dome, dir: v(0.45, 0.8, 0.7).normalize(), wide: 0.9, centre: middle, reach: 13 },
];
/** [second, height of the camera, height it looks at, half of the picture's height, way to the island, x] */
const SHOTS = [
  [0, 0.55, -0.5, 4.1, 20, 0],
  [2.6, 0.55, -0.45, 4.1, 20, 0],
  [4.85, 0.55, 0, 4.15, 20, 0],
  [6.0, 0.55, -0.8, 4.2, 20, 0],
  [8.4, 0.5, -1.15, 4.55, 20, 0],
  [T.eyes - 0.1, 0.45, -1.2, 4.6, 20, 0],
  [T.eyes + 0.9, 0.8, -3.7, 8.4, 28, 0],
  [T.lift + 0.1, 0.9, -3.7, 8.5, 28, 0],
  [T.up, 4.6, 5.9, 10.2, 42, 0],
  [T.up + 0.8, 4.9, 6.35, 9.4, 42, 0],
  [T.sink, 4.9, 6.35, 9.4, 42, 0],
  [SECONDS, 0.55, -0.5, 4.1, 20, 0],
];
/** Where the nod ends: close to the kitten, with the sea at her paws. */
const CLOSE = [0, 0.5, 0.2, 2, 20, 0];
function along(t) {
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1][0]) i++;
  const [a, b] = [SHOTS[i], SHOTS[i + 1]];
  return a.map((x, j) => lerp(x, b[j], smooth(a[0], b[0], t)));
}
/** When the nose goes under and the duck floats off. Its way back ends after the first picture. */
const ASHORE = 20.38;
const q = new THREE.Matrix4();
const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
/** Between nearly shut and shut the lashes would sink into the fur, so a lid never stops there. */
const whole = (lid) => (lid < 0.62 ? lid : Math.max(lid, 0.92));
/** Where the duck is: it swims from the right to the place over the turtle's nose, rides on it, and swims back. */
function swim(t, nose) {
  // It stays beside her until the camera is far away: nothing may hide her face.
  const w = t < 4 ? t + SECONDS : t;
  const go = smooth(T.eyes + 0.2, T.lift + 0.5, w) * (1 - smooth(ASHORE, ASHORE + 1.3, w));
  // When all of them drop, it stays on the water, a little aside, and is picked up again.
  const under = smooth(T.nod + 0.4, T.nod + 0.85, t) * (1 - smooth(T.nod + 0.95, T.nod + 1.5, t));
  const [x, z] = [lerp(-1.72, nose.x, go) - 0.8 * under, lerp(1.5, nose.z, go)];
  return [x, Math.max(swell(x, z, t) - 0.02, go > 0.97 ? nose.y : -9), z, go];
}
/** Everything at one moment of the story. */
function tell(t) {
  const up = level(t);
  const cut = lerp(8, 12, smooth(T.eyes, T.lift + 1, t) * (1 - smooth(T.sink + 1, T.back, t)));
  water(t, cut);
  const breath = Math.sin((t / BREATH) * TAU);
  // ---- The turtle, and the island with it.
  const lean = tilt(t);
  boat.all.position.set(0, up, 0);
  boat.all.rotation.z = lean;
  const woke = smooth(T.wake, T.wake + 0.5, t) * (1 - smooth(T.sink + 1.3, T.sink + 2.4, t));
  const upwards =
    smooth(T.wake + 0.35, T.wake + 0.8, t) * (1 - smooth(T.eyes + 0.35, T.eyes + 0.6, t));
  const below =
    smooth(T.eyes + 0.45, T.eyes + 0.75, t) * (1 - smooth(T.lift + 0.1, T.lift + 0.5, t));
  const duckSeen = smooth(T.up - 0.1, T.up + 0.2, t) * (1 - smooth(T.sink, T.sink + 0.5, t));
  const shark = fin(t);
  // The nod of the giant frightens everybody on her head.
  const panic = smooth(T.nod + 0.1, T.nod + 0.25, t) * (1 - smooth(T.sink, T.sink + 0.5, t));
  boat.pose({
    lid: turtleLid(t),
    look: [
      // With half an eye it follows the terror of the seas.
      0.45 * clamp(shark.x, -1, 1) * smooth(6.3, 6.6, t) * (1 - smooth(7.3, 7.5, t)),
      0.55 * tease(t).up +
        woke * (0.55 * upwards - 0.55 * below + 0.22 * duckSeen * (1 - panic) - 0.5 * panic),
    ],
    cross: 0.42 * duckSeen * (1 - panic),
    nod: 0.03 * breath * (1 - woke) + 0.2 * upwards - 0.12 * below,
    flap:
      0.05 * breath +
      0.35 * nod(t) * Math.sin(t * 19) +
      0.3 *
        smooth(T.lift, T.lift + 0.3, t) *
        Math.sin((t - T.lift) * 13) *
        (1 - smooth(T.lift + 1, T.up, t)),
    kick:
      t > T.twitch && t < T.twitch + 1.6
        ? 0.75 * Math.sin((t - T.twitch) * 11) * Math.exp(-(t - T.twitch) * 2.2)
        : 0,
    wind: (t / SECONDS) * TAU * 3,
  });
  // ---- The giant.
  const crown = 0.985 * TALL;
  giant.pose({
    lid: whole(giantLid(t)),
    head: [0, 0, 0],
    breath: 0,
  });
  giant.holder.position.set(GIANT[0], up + BELLY - crown, GIANT[2]);

  // ---- The kitten.
  const k = kid(t);
  she.holder.position.set(k.at[0], k.at[1] - 0.018, k.at[2]);
  const dir = [
    [T.hop1, 0.35],
    [T.hop2, -0.35],
    [T.hop3, 0],
  ].reduce((turn, [hop, to]) => lerp(turn, to, smooth(hop, hop + 0.35, t)), 0.5);
  const calm = smooth(T.lift - 0.2, T.lift + 0.3, t);
  const home = smooth(T.down1, T.down1 + 0.8, t);
  she.holder.rotation.y = lerp(dir, 0.5, home);
  const a = sneeze(t);
  const fright = smooth(T.wake + 0.5, T.wake + 0.7, t) * (1 - calm);
  const watch = 1 - smooth(T.up - 0.4, T.up, t) + smooth(T.nod, T.nod + 0.25, t);
  const seen = smooth(5.15, 5.4, t) * (1 - smooth(8.9, 9.1, t));
  const glance =
    0.2 * Math.sin((t / SECONDS) * TAU * 5) * (1 - fright) * (1 - seen) +
    seen * 0.75 * clamp(shark.x * 0.8, -1, 1);
  const awake =
    0.06 +
    0.86 *
      smooth(T.sneeze - 0.35, T.sneeze - 0.1, t) *
      (1 - smooth(T.sneeze + 0.25, T.sneeze + 0.4, t));
  // The nearer the sea in the fall, the smaller she makes herself.
  const scare = nod(t) ** 2;
  she.pose({
    lid: whole(
      awake +
        0.38 * smooth(T.up, T.up + 0.4, t) * (1 - panic) * (1 - smooth(T.sink, T.sink + 0.25, t)),
    ),
    flat:
      k.flat +
      0.28 * Math.max(fright, 0.8 * panic) +
      0.55 * scare +
      0.2 * smooth(6.5, 7, t) * (1 - fright) * (t < T.lift ? 1 : 0) +
      0.5 * Math.max(0, a),
    head: [
      glance + 0.05 * scare * Math.sin(t * 75),
      lerp(0.04, -0.34, clamp(watch)) - 0.12 * fright + 0.3 * scare - 0.55 * a,
      0.1 * Math.sin((t / SECONDS) * TAU * 4),
    ],
    breath: Math.sin((t / SECONDS) * TAU * 10),
  });
  scene.updateMatrixWorld(true);

  // ---- The duck, afloat or on the nose.
  const nose = boat.face.localToWorld(v(0, 0.27, 1.83));
  const [x, y, z, go] = swim(t, nose);
  toy.position.set(x, y, z);
  toy.rotation.set(
    0.07 * Math.sin((t / SECONDS) * TAU * 11),
    0.7 - 0.7 * go,
    0.09 * Math.sin((t / SECONDS) * TAU * 9),
  );

  // ---- The fin, and who wears it.
  terror.visible = shark.on;
  const wag = Math.sin(t * 17);
  terror.position.set(shark.x, swell(shark.x, 2.2, t) - 0.29, 2.2);
  terror.rotation.set(0, (Math.PI / 2) * (1 - shark.facing) + 0.13 * wag, 0.05 * wag);

  // ---- Bubbles from its nose, one breath after the other; and from the kick and the sneeze.
  const life = 2 * BREATH;
  for (let i = 0; i < 110; i++) {
    const n = i % 10;
    const born = n * BREATH + 0.02 + 0.055 * Math.floor(i / 10) + (i >= 80 ? 0.6 * hash(i, 9) : 0);
    const d = (((t - born) % SECONDS) + SECONDS) % SECONDS;
    const from = level(born % SECONDS);
    const side = i % 2 ? 1 : -1;
    const size = 0.035 + 0.12 * hash(i, 2) ** 2;
    const speed = 1.1 + 2.6 * size;
    const high = from - 2.3 + d * speed;
    const quiet = from > 0.4 || (born > T.wake && born < T.back);
    if (d > life || high > -0.03 || quiet) foam.set(i, 0, -99, 0, 0);
    else
      foam.set(
        i,
        side * 0.2 +
          side * 0.35 * smooth(0, 1.2, d) * (0.3 + hash(i, 3)) +
          0.07 * Math.sin(d * 5 + i),
        high,
        5.35 + 0.25 * smooth(0, 0.6, d),
        size * smooth(0, 0.16, d) * smooth(-0.03, -0.18, high),
      );
  }
  for (let i = 110; i < 150; i++) {
    const nods = t > T.nod;
    const d = nods ? t - T.nod - 0.35 - 0.7 * hash(i, 1) : t - T.lift - 1.6 * hash(i, 1);
    const w = hash(i, 4) * 12 - 6;
    const high = -9 + d * (3 + 3 * hash(i, 5));
    if (d < 0 || high > -0.05) foam.set(i, 0, -99, 0, 0);
    else foam.set(i, w, high, 7.5 + hash(i, 6), 0.08 + 0.22 * hash(i, 7));
  }
  foam.done();

  // ---- Water that runs off.
  const mouth = she.neck.localToWorld(v(0, 0.12, 0.44));
  for (let i = 0; i < DROPS; i++) {
    const born = T.lift + 0.55 + 2.9 * hash(i, 1) ** 1.3;
    // The first few belong to the sneeze.
    if (i < 60 && t > T.nod && t < T.sink) {
      // The sea slaps against her stone and throws a ring of drops.
      const e = t - T.nod - 0.56 - 0.12 * hash(i, 1);
      // Left and right of her, never before her face.
      const round = (i % 2 ? 1 : -1) * (0.75 + 1.9 * hash(i, 2));
      const wide = 0.95 + e * (0.5 + 1.5 * hash(i, 3));
      const y = e * (1.4 + 3.2 * hash(i, 4)) - 6 * e * e;
      const w = 0.01 + 0.02 * hash(i, 5) ** 2;
      if (e < 0 || e > 0.55 || y < -0.05) drops.setMatrixAt(i, hidden);
      else
        drops.setMatrixAt(
          i,
          q
            .makeScale(w, w * (1.3 + 1.2 * Math.abs(1.4 + 3.2 * hash(i, 4) - 12 * e)), w)
            .setPosition(-0.02 + wide * Math.sin(round), y, -0.22 + wide * Math.cos(round)),
        );
      continue;
    }
    if (i < 26) {
      const e = t - T.sneeze - 0.02 - 0.08 * hash(i, 1);
      const far = 3 * hash(i, 2) + 1.5;
      const side = 5 * (hash(i, 3) - 0.5);
      const y = mouth.y + e * (1.6 - 2 * hash(i, 4)) - 5 * e * e;
      if (e < 0 || y < 0) drops.setMatrixAt(i, hidden);
      else
        drops.setMatrixAt(
          i,
          q.makeScale(0.02, 0.02, 0.02).setPosition(mouth.x + side * e, y, mouth.z + far * e),
        );
      continue;
    }
    const d = t - born;
    const ang = hash(i, 2) * Math.PI - Math.PI / 2;
    const big = i % 3 === 0;
    const r = big ? 6.2 : 3.35;
    const base = level(born) + (big ? BELLY - 1.5 - 3 * hash(i, 5) : -2.95);
    const high = base - 7 * d * d - 0.4 * d;
    // In the fall the tower overtakes its own drops: they would fly up before her face.
    const above = t > T.nod && t < T.sink && high > up - 2.6;
    if (d < 0 || d > 1.6 || high < 0 || base < 0.2 || above) {
      drops.setMatrixAt(i, hidden);
      continue;
    }
    const w = 0.028 + 0.035 * hash(i, 3);
    q.makeScale(w, w * (1.6 + 5 * d), w).setPosition(
      Math.sin(ang) * r,
      high,
      Math.cos(ang) * r * (big ? 1.05 : 1) + (big ? -1 : 0),
    );
    drops.setMatrixAt(i, q);
  }
  drops.instanceMatrix.needsUpdate = true;

  fish.forEach((o, i) => {
    // They come when the picture is wide: before a face they are only in the way.
    const on = smooth(T.lift, T.lift + 1.6, t) * (1 - smooth(T.sink + 0.4, T.sink + 1.4, t));
    o.visible = on > 0;
    const way = i % 2 ? 1 : -1;
    const turns = 1 + (i % 2);
    const u = (((t / SECONDS) * turns + hash(i, 1)) % 1) * 2 - 1;
    o.position.set(
      way * u * 7 + 12 * (1 - on) * (i % 2 ? 1 : -1),
      -3.6 - 2.6 * hash(i, 2) + 0.12 * Math.sin((t / SECONDS) * TAU * 6 + i),
      7.8 + 0.9 * hash(i, 3),
    );
    o.rotation.set(
      0,
      (way > 0 ? 0 : Math.PI) + 0.22 * Math.sin((t / SECONDS) * TAU * 30 + i * 2),
      0,
    );
    o.scale.setScalar(0.75 + 0.5 * hash(i, 4));
  });

  // ---- The camera.
  // On the way down it rides with them, and stands still when the film begins again.
  const down = clamp((up - level(0)) / (HIGH - level(0))) ** 1.4;
  const nods = t > T.nod && t < T.sink;
  const [, high, straight, half, far, sx] = nods
    ? CLOSE.map((x, i) => lerp(x, SHOTS.at(-2)[i], clamp((up - DEEP) / (HIGH - DEEP)) ** 1.3))
    : t < T.sink
      ? along(t)
      : SHOTS.at(-1).map((x, i) => lerp(x, SHOTS.at(-2)[i], down));
  // Halfway her head would come behind the words: there it looks higher.
  const above = clamp(up - level(0), 0, HIGH - level(0));
  const free = up + 1.75 + 0.35 * Math.min(1, above) - 0.6 * half;
  const look = nods
    ? Math.max(straight, up + 2.7 - 0.6 * half)
    : t < T.sink
      ? straight
      : Math.max(straight, lerp(straight, free, smooth(0, 1.6, above)));
  const shake = [T.twitch, T.lift].reduce((m, x) => m + (t > x ? Math.exp(-(t - x) * 3) : 0), 0);
  middle.set(0, clamp(up * 0.5, -2, 5), 1);
  return {
    from: [sx, high + 0.02 * shake * Math.sin(t * 50), far],
    look: [0, look + 0.05 * shake * Math.sin(t * 43), 0],
    focus: [0, up > 3 ? 4 : 0, 2.5],
    open: 0.05,
    fov: (Math.atan(half / far) * 360) / Math.PI,
  };
}
const place = (film) => tell(story(film));
/** What is at stake, how much of it is left, and what the number means: always all three, so that nobody has to guess. */
function over(g, film) {
  const n = dry(story(film));
  const near = n < 10;
  words(g, 'DON’T FALL ASLEEP!', W / 2, 128, 98, '#ffffff');
  words(
    g,
    `${n} cm`,
    W / 2 + (near ? 5 * Math.sin(film * 70) : 0),
    246,
    138,
    near ? '#ff4a3c' : '#ffd23c',
  );
  words(g, 'above the water', W / 2, 344, 58, '#ffffff');
}
show({ studio: s, SECONDS, lights, place, over, cover: 9.7, samples: 16, near: 0.5, far: 1500 });
/** Least way between skins, and how high she is over the water. */
window.measure = () => {
  const out = {};
  const least = (name, x, t) => {
    if (!out[name] || x < out[name][0]) out[name] = [+x.toFixed(3), +t.toFixed(2)];
  };
  const box = new THREE.Box3();
  for (let t = 0; t < SECONDS; t += 0.35) {
    tell(t);
    scene.updateMatrixWorld(true);
    least('duck to kitten', apart(toy, she.holder, { most: 250 }), t);
    if (terror.visible)
      for (const [name, o] of [
        ['fin to island', boat.isle],
        ['fin to duck', toy],
      ])
        least(name, apart(terror, o, { most: 250 }), t);
    least('kitten to turtle face', apart(she.holder, boat.face, { most: 250 }), t);
    const p = she.holder.getWorldPosition(v());
    least('paws over water', p.y - swell(p.x, p.z, t), t);
  }
  tell(15.2);
  scene.updateMatrixWorld(true);
  out.shellToGiant = +apart(boat.shell, giant.holder, { most: 1500 }).toFixed(2);
  box.setFromObject(giant.neck);
  out.giantHead = [box.min.toArray(), box.max.toArray()].map((l) => l.map((x) => +x.toFixed(1)));
  box.setFromObject(boat.all);
  out.turtle = [box.min.toArray(), box.max.toArray()].map((l) => l.map((x) => +x.toFixed(1)));
  return out;
};
