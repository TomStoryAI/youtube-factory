// Film 004: which balloon would you grab? An island falls apart, three strings hang down, only the scary one is right.
import * as THREE from 'three';
import {
  around,
  badge,
  bar,
  clamp,
  cloud,
  confetti,
  flow,
  honeycomb,
  mix,
  mod,
  node,
  oval,
  pip,
  polygon,
  pop,
  rand,
  ribbon,
  sheet,
  smooth,
  soft,
  string,
  TAU,
} from './paper.js';

export const seconds = 22;
const T = seconds;
const H = 30; // height of the next island: the film ends there and starts again
const HOLD = 2.1; // from the middle of a balloon down to the hand

// The look of the channel: dusk, lanterns, a big paper moon.
const look = {
  sky: ['#ffbe7a', '#ff9a78', '#ee7584', '#bf5590', '#7d4193', '#4c307f', '#2c2163'],
  moon: '#ffe9b0',
  moonGlow: 1.25,
  far: ['#a34f8e', '#b85f93', '#cc7099'],
  middle: ['#8a4a99', '#a95ca3', '#c874ab'],
  near: ['#d9739f', '#f093a6', '#ffb9ae'],
  front: ['#33246b', '#43307d', '#573c8e'],
  hemi: ['#b9b4ff', '#7a3f6e', 1.5],
  key: ['#ffe6c8', 2.9],
  rim: ['#ff9d6b', 2.2],
  star: '#ffe08a',
  line: '#fff3dc',
};

const sway = (t, n, phase = 0) => Math.sin((t / T) * TAU * n + phase);
const next = (t) => t > 17; // from here on the new island is the one in the picture

// ---- where everything is -------------------------------------------------------------------------------------------
const REST = { a: [-2.15, 5], b: [0, 5.55], c: [2.15, 5] };
const resting = (k, t) => [
  REST[k][0] + 0.07 * sway(t, 5, REST[k][0]),
  REST[k][1] + 0.12 * sway(t, 7, REST[k][0] * 2) + (next(t) ? H : 0),
  0,
];
const WHIZZ = [3.85, 6.1];
const FRONT = 1.7; // balloon A races in front of the others, never through them
/** The way of balloon A once the air comes out. */
const WAY = 24;
const gone = (t) => WAY * clamp((t - WHIZZ[0]) / (WHIZZ[1] - WHIZZ[0])) ** 1.35;
/** Point after `d` units of that way; before its start it comes straight from below, where Pip hangs. */
function along(d) {
  if (d < 0) return [-1.35, 8 + d];
  const a = (d / WAY) * 5 * Math.PI;
  return [-1.35 * Math.cos(a), 8 + 1.7 * Math.sin(a) - (0.3 * d) / WAY];
}
const spin = (t) => along(gone(t));
function balloonA(t) {
  if (t < 2.75 || next(t)) return resting('a', t);
  if (t < WHIZZ[0]) {
    const [x, y] = resting('a', 2.75);
    return [
      flow(
        [
          [2.75, x],
          [3.6, -1.35],
          [3.85, -1.35],
        ],
        t,
      ),
      flow(
        [
          [2.75, y],
          [2.95, y - 0.35],
          [3.75, 8],
          [3.85, 8],
        ],
        t,
      ),
      FRONT * smooth(2.75, 3.15, t),
    ];
  }
  if (t < WHIZZ[1]) return [...spin(t), FRONT];
  const dt = t - WHIZZ[1];
  return [1.35 + dt * 0.8 + 0.25 * Math.sin(dt * 9), 7.7 - dt * 2.4 - dt * dt * 1.5, FRONT];
}
const POP = 10.2;
function balloonB(t) {
  const [x, y] = resting('b', t);
  if (t < 7.85 || next(t)) return [x, y, 0];
  return [
    flow(
      [
        [7.85, resting('b', 7.85)[0]],
        [8.6, 0.12],
        [9.4, -0.1],
        [10.2, 0],
      ],
      t,
    ),
    flow(
      [
        [7.85, resting('b', 7.85)[1]],
        [8.05, 5.2],
        [9.5, 8.5],
        [10.2, 8.8],
      ],
      t,
    ),
    0,
  ];
}
const CATCH = 12.95;
const DROP = 20.05;
function balloonC(t) {
  if (t < CATCH) return resting('c', t);
  const [x, y] = resting('c', CATCH);
  return [
    flow(
      [
        [CATCH, x],
        [14.3, 2],
        [15.7, -0.55],
        [17, 0.35],
        [18.3, -0.5],
        [20, -0.75],
        [22, -1.1],
      ],
      t,
    ),
    flow(
      [
        [CATCH, y],
        [13.2, 4.55],
        [14.15, 4.65],
        [14.4, 4.25],
        [16, 14.5],
        [17.6, 22.5],
        [18.7, H + 12.2], // out of the picture, so that he comes down in front of the waiting balloons
        [19.1, H + 12.2],
        [DROP, H + 5.9],
        [20.35, H + 5.9],
        [21.8, H + 14],
      ],
      t,
    ),
    flow(
      [
        [16.4, 0],
        [17.5, -3.2],
        [18.65, -3.2],
        [19.1, 2.4],
        [22, 2.4],
      ],
      t,
    ),
  ];
}

/** Hand and body angle while Pip hangs on a balloon. */
function hang(k, t) {
  const [x, y, z] = { a: balloonA, b: balloonB, c: balloonC }[k](t);
  if (k === 'a') {
    const calm = 0.16 * Math.sin((t - 2.75) * 6) * (1 - smooth(WHIZZ[0], WHIZZ[0] + 0.3, t));
    if (t < WHIZZ[0]) return { hand: [x, y - HOLD], z, rot: calm };
    // Pip follows on the same way, a string length behind.
    const d = gone(t) - mix(HOLD, 1.5, clamp((t - WHIZZ[0]) / 1.5));
    const hand = along(d);
    const feet = along(d - 1.6);
    return { hand, z, rot: calm + Math.atan2(-(hand[0] - feet[0]), hand[1] - feet[1]) };
  }
  const at = k === 'b' ? 7.85 : CATCH;
  const calm = Math.exp(-(t - at) * 0.9);
  const before = { b: balloonB, c: balloonC }[k](Math.max(at, t - 0.25))[0];
  const rot = 0.28 * calm * Math.sin((t - at) * 5.5) + clamp((x - before) * -0.35, -0.4, 0.4);
  const reach = HOLD * (1 + 0.05 * calm * Math.cos((t - at) * 9));
  return { hand: [x + Math.sin(rot) * 0.5, y - reach], z, rot };
}
const GRIP = [0.72, 2.55];
function hanging(k, t) {
  const { hand, rot, z } = hang(k, t);
  const [c, s] = [Math.cos(rot), Math.sin(rot)];
  return [hand[0] - (GRIP[0] * c - GRIP[1] * s), hand[1] - (GRIP[0] * s + GRIP[1] * c), z, rot];
}
const between = (a, b, k, arc = 0) =>
  a.map((v, i) => mix(v, b[i], k) + (i === 1 ? arc * 4 * k * (1 - k) : 0));
/** Feet of Pip: [x, y, z, angle]. */
function place(time) {
  if (time < 0) {
    const p = place(time + T);
    return [p[0], p[1] - H, p[2], p[3]];
  }
  const t = time;
  const ground = [0, 0, 0, 0];
  const fall = (from, a, b, to) => {
    const u = clamp((t - a) / (b - a));
    const turn = Math.atan2(Math.sin(from[3]), Math.cos(from[3]));
    return [
      mix(from[0], to[0], u),
      mix(from[1], to[1], u * u),
      mix(from[2], to[2], u),
      turn * (1 - smooth(0, 0.8, u)),
    ];
  };
  if (t < 2.42) return ground;
  if (t < 2.75) return between(ground, hanging('a', 2.75), (t - 2.42) / 0.33, 0.5);
  if (t < 6.1) return hanging('a', t);
  if (t < 6.8) return fall(hanging('a', 6.1), 6.1, 6.8, ground);
  if (t < 7.58) return ground;
  if (t < 7.85) return between(ground, hanging('b', 7.85), (t - 7.58) / 0.27, 0.25);
  if (t < POP) return hanging('b', t);
  if (t < 10.6) return between(hanging('b', POP), hanging('b', POP), 0, 0);
  if (t < 11.25) return fall(hanging('b', POP), 10.6, 11.25, ground);
  if (t < 12.6) return [0, 0, 0, 0];
  if (t < CATCH) return between(ground, hanging('c', CATCH), (t - 12.6) / 0.35, 0.45);
  if (t < DROP) return hanging('c', t);
  if (t < 20.4) return fall(hanging('c', DROP), DROP, 20.4, [0, H, 0, 0]);
  return [0, H, 0, 0];
}
const LANDINGS = [6.8, 11.25, 20.4];
const JUMPS = [2.42, 7.58, 12.6];

// ---- the picture ---------------------------------------------------------------------------------------------------
export function film(scene, camera) {
  camera.fov = 30;
  camera.updateProjectionMatrix();
  const follow = node(scene); // goes with the camera

  // Sky: sheets with a wavy hole, one behind the other, open around the moon.
  const sky = node(follow, 0, 0, -30);
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshBasicMaterial({ color: look.sky[0] }),
  );
  back.position.z = -3;
  sky.add(back);
  const rings = look.sky.slice(1).map((color, i) => {
    const r = 5.4 + i * 2.7 + i * i * 0.25;
    const shape = oval(42);
    const waves = 9 + i;
    const hole = around(
      (a) => r * (1 + 0.045 * Math.sin(a * waves) + 0.02 * Math.sin(a * 2 * waves + i)),
      360,
    );
    shape.holes.push(new THREE.Path(hole.getPoints().reverse()));
    const m = sheet(sky, shape, color, {
      z: i * 1.5,
      depth: 0.25,
      edge: 0.3,
      bevel: 0.05,
      glow: 0.22,
    });
    return { m, turn: ((i % 2 ? 1 : -1) * TAU) / waves };
  });
  const moon = node(sky, 0, 0, -1.5);
  const glowing = (color, k) =>
    new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
  const disc = (r, material, x, y, z) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 96), material);
    m.position.set(x, y, z);
    moon.add(m);
  };
  disc(3.9, glowing(look.moon, look.moonGlow * 0.72), 0, 0, 0);
  disc(3.45, glowing(look.moon, look.moonGlow), 0, 0, 0.2);
  for (const [r, x, y] of [
    [0.75, -1.3, 1],
    [0.45, 1.2, 1.7],
    [0.95, 0.9, -1.2],
    [0.35, -1.7, -0.9],
    [0.28, -0.2, 2.3],
  ])
    disc(r, glowing(look.moon, look.moonGlow * 0.86), x, y, 0.3);

  // Clouds, stars on threads and lanterns repeat every H, so that the next island has the same sky.
  const drifting = [];
  const layer = (count, z, colors, size, seed, edge) => {
    for (let i = 0; i < count; i++) {
      const w = size * (0.75 + 0.5 * rand(seed + i));
      const side = i % 2 ? 1 : -1;
      drifting.push({
        g: cloud(scene, w, seed + i * 11, colors),
        x: side * (edge + rand(seed + i + 0.4) * edge * 0.55),
        y: ((i + 0.5 * rand(seed + i + 0.7)) / count) * H,
        z: z - rand(seed + i + 0.9) * 0.8,
        drift: 0.35 + 0.3 * rand(seed + i),
        n: 1 + (i % 2),
      });
    }
  };
  layer(9, -13, look.far, 7.5, 3, 4.6);
  layer(8, -8, look.middle, 5.6, 41, 4);
  layer(7, -4, look.near, 4, 77, 3.35);
  layer(4, 5.5, look.front, 3.6, 131, 3.3);

  const starShape = around((a) => 0.34 * (0.72 + 0.28 * Math.cos(a * 5 - Math.PI / 2)) * 1.25, 90);
  const stars = Array.from({ length: 9 }, (_, i) => {
    const x = (rand(i + 500) - 0.5) * 11;
    const z = -10.5 - rand(i + 520) * 3;
    const g = node(scene);
    sheet(g, starShape, look.star, { depth: 0.08, glow: 0.55 }).castShadow = false;
    g.scale.setScalar(0.6 + rand(i + 540) * 0.8);
    const thread = new THREE.Mesh(
      new THREE.PlaneGeometry(0.022, 60),
      new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.2 }),
    );
    thread.position.set(x, 0, z - 0.05);
    follow.add(thread);
    return { g, x, z, y: rand(i + 560) * H };
  });
  const lanterns = Array.from({ length: 8 }, (_, i) => {
    const g = node(scene);
    sheet(
      g,
      soft(
        [
          [-0.16, 0.24],
          [0.16, 0.24],
          [0.2, -0.1],
          [0.12, -0.2],
          [-0.12, -0.2],
          [-0.2, -0.1],
        ],
        0.3,
      ),
      '#ffb45e',
      { depth: 0.1, glow: 1.1 },
    ).castShadow = false;
    sheet(g, bar(0.3, 0.07, 0.03), '#a8433f', { y: 0.22, z: 0.03, depth: 0.1 }).castShadow = false;
    sheet(g, bar(0.22, 0.06, 0.03), '#a8433f', {
      y: -0.25,
      z: 0.03,
      depth: 0.1,
    }).castShadow = false;
    g.scale.setScalar(1.25);
    return { g, x: (rand(i + 300) - 0.5) * 12, y: rand(i + 320) * H, z: -6 - rand(i + 340) * 6 };
  });

  scene.add(new THREE.HemisphereLight(...look.hemi));
  const key = new THREE.DirectionalLight(...look.key);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, {
    left: -13,
    right: 13,
    top: 13,
    bottom: -13,
    near: 1,
    far: 75,
  });
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 6;
  const rim = new THREE.DirectionalLight(...look.rim);
  scene.add(key, key.target, rim, rim.target);

  // The island: five pieces of layered paper. They fall one after the other.
  const PIECES = [
    { from: -3.25, to: -2.1, deep: 1.5, falls: 1.5 },
    { from: -2.1, to: -1.05, deep: 2.3, falls: 11.3 },
    { from: -1.05, to: 1.05, deep: 3.3, falls: 12.62 },
    { from: 1.05, to: 2.15, deep: 2.4, falls: 6.85 },
    { from: 2.15, to: 3.25, deep: 1.4, falls: 0.35 },
  ];
  const island = PIECES.map((p, n) => {
    const g = node(scene);
    const w = p.to - p.from - 0.05;
    const slab = (color, top, deep, z, depth, seed) => {
      const low = [];
      for (let i = 0; i <= 5; i++)
        low.push([
          w / 2 - (i / 5) * w,
          top - deep * (0.62 + 0.38 * Math.sin((i / 5) * Math.PI)) - 0.22 * rand(seed + i),
        ]);
      sheet(g, polygon([[-w / 2, top], [w / 2, top], ...low]), color, { z, depth });
    };
    slab('#6d3b5e', -0.1, p.deep, -0.75, 0.3, n + 10);
    slab('#8d4a63', -0.12, p.deep * 0.8, -0.4, 0.35, n + 20);
    slab('#b9626a', -0.16, p.deep * 0.56, 0, 0.35, n + 30);
    slab('#e08a72', -0.2, p.deep * 0.33, 0.4, 0.25, n + 40);
    const lawn = (color, z, y, seed) => {
      const points = [
        [-w / 2, y - 0.3],
        [-w / 2, y],
      ];
      const blades = Math.round(w * 5);
      for (let i = 0; i < blades; i++) {
        points.push([-w / 2 + ((i + 0.5) / blades) * w, y + 0.13 + 0.12 * rand(seed + i)]);
        points.push([-w / 2 + ((i + 1) / blades) * w, y]);
      }
      points.push([w / 2, y - 0.3]);
      sheet(g, polygon(points), color, { z, depth: 0.08 });
    };
    lawn('#2f8f7a', -0.7, 0.06, n * 9);
    lawn('#49b583', -0.35, 0, n * 9 + 3);
    lawn('#8fd67a', 0.62, -0.12, n * 9 + 6);
    if (n !== 2)
      for (const k of [0, 1]) {
        const flower = node(g, (k - 0.5) * w * 0.55, 0.2 + 0.14 * k, 0.3 - k * 0.6);
        sheet(flower, bar(0.03, 0.34), '#2f8f7a', { y: -0.34, depth: 0.03 });
        sheet(
          flower,
          around((a) => 0.13 * (0.75 + 0.25 * Math.cos(a * 6))),
          k ? '#ffd35c' : '#ff7fa0',
          { depth: 0.04 },
        );
        sheet(flower, oval(0.045), '#fff6e6', { z: 0.06, depth: 0.03 });
      }
    return { ...p, g, x: (p.from + p.to) / 2, side: Math.sign(p.from + p.to) || 0.4 };
  });

  // Balloons
  const make = (letter, badgeColor, o) => {
    const root = node(scene);
    return {
      root,
      comb: honeycomb(root, o),
      tag: badge(scene, letter, badgeColor),
      line: string(scene, look.line),
    };
  };
  const gold = make('A', '#ff8a2b', { colors: ['#ffd23e', '#ffb114'], glow: 0.35 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    sheet(gold.root, starShape, '#fffbe0', {
      x: Math.cos(a) * 0.5,
      y: Math.sin(a) * 0.55 + 0.05,
      z: 0.85,
      depth: 0.03,
      glow: 0.8,
    }).scale.setScalar(0.42);
  }
  const neat = make('B', '#2f9fe0', {
    colors: ['#ff4f6d', '#ff4f6d', '#fff4e4', '#fff4e4'],
    fins: 32,
    glow: 0.12,
  });
  const grim = () => {
    const b = make('C', '#8d5cff', {
      radius: 0.98,
      colors: ['#3b2a63', '#251a45'],
      fins: 30,
      teeth: 0.24,
    });
    const face = node(b.root, 0, 0.05, 1.12);
    const lids = [];
    const pupils = [];
    for (const s of [-1, 1]) {
      const eye = node(face, s * 0.34, 0.16);
      sheet(eye, oval(0.29), '#ffe14d', { depth: 0.05, glow: 0.7 });
      pupils.push(sheet(eye, oval(0.1, 0.17), '#1a1030', { z: 0.07, depth: 0.03 }));
      const lid = sheet(
        eye,
        soft(
          [
            [-0.36, 0.42],
            [0.36, 0.42],
            [0.34, 0.05],
            [-0.34, 0.05],
          ],
          0.2,
        ),
        '#251a45',
        { z: 0.1, depth: 0.05 },
      );
      lids.push({ lid, s });
    }
    const mouth = node(face, 0, -0.36);
    sheet(
      mouth,
      soft(
        [
          [-0.46, 0.06],
          [0, 0.0],
          [0.46, 0.06],
          [0.3, -0.2],
          [-0.3, -0.2],
        ],
        0.5,
      ),
      '#d8365e',
      { depth: 0.04 },
    );
    const teeth = node(mouth, 0, 0, 0.06);
    for (let i = 0; i < 5; i++)
      sheet(
        teeth,
        polygon([
          [-0.075, 0.05],
          [0.075, 0.05],
          [0, -0.13],
        ]),
        '#fff6e6',
        { x: (i - 2) * 0.16, y: -0.01, depth: 0.03 },
      );
    const one = node(mouth, 0.12, 0, 0.06);
    sheet(
      one,
      polygon([
        [-0.07, 0.04],
        [0.07, 0.04],
        [0, -0.1],
      ]),
      '#fff6e6',
      { depth: 0.03 },
    );
    const cheeks = [-1, 1].map((s) =>
      sheet(face, oval(0.13, 0.09), '#ff7fa8', {
        x: s * 0.62,
        y: -0.16,
        z: -0.05,
        depth: 0.03,
        glow: 0.3,
      }),
    );
    return {
      ...b,
      /** nice: 0 grim, 1 friendly. */
      mood(nice, look2, wide) {
        for (const { lid, s } of lids) {
          lid.position.y = mix(0.02, 0.5, nice) + wide * 0.14;
          lid.rotation.z = s * mix(0.42, 0, nice);
          lid.scale.setScalar(Math.max(0.01, 1 - nice));
        }
        for (const p of pupils) {
          p.position.set(look2[0] * 0.1, look2[1] * 0.1, 0.07);
          p.scale.set(mix(0.75, 1.75, nice), mix(1.05, 1.1, nice), 1);
        }
        mouth.scale.set(mix(1, 0.85, nice), mix(0.9, 1.25, nice), 1);
        teeth.visible = nice < 0.5;
        one.visible = !teeth.visible;
        for (const c of cheeks) c.scale.setScalar(Math.max(0.01, nice));
      },
    };
  };
  const scary = grim();
  const waiting = grim();

  // The bird that ends balloon B
  const bird = node(scene);
  const birdBody = node(bird);
  sheet(
    birdBody,
    soft(
      [
        [-0.55, 0.12],
        [-0.15, 0.3],
        [0.2, 0.34],
        [0.38, 0.1],
        [0.2, -0.2],
        [-0.15, -0.2],
      ],
      0.5,
    ),
    '#38c6d9',
    { depth: 0.12 },
  );
  sheet(birdBody, oval(0.2, 0.15), '#c9f4f2', { x: 0.08, y: -0.04, z: 0.13, depth: 0.03 });
  const wing = node(birdBody, -0.02, 0.1, 0.18);
  sheet(
    wing,
    soft(
      [
        [-0.1, 0],
        [0.14, 0.04],
        [0.1, 0.5],
        [-0.12, 0.6],
        [-0.22, 0.3],
      ],
      0.5,
    ),
    '#1f93b8',
    { depth: 0.05 },
  );
  sheet(
    birdBody,
    polygon([
      [0, 0.07],
      [0.62, -0.02],
      [0, -0.05],
    ]),
    '#ffb52e',
    { x: 0.32, y: 0.12, z: 0.03, depth: 0.06 },
  );
  sheet(birdBody, oval(0.085), '#ffffff', { x: 0.2, y: 0.18, z: 0.13, depth: 0.02 });
  sheet(birdBody, oval(0.042), '#1b1420', {
    x: 0.225,
    y: 0.175,
    z: 0.17,
    depth: 0.01,
    bevel: 0.004,
  });

  const hero = pip(scene);
  const scarf = [ribbon(scene, '#27b6a4', 0.24), ribbon(scene, '#1d9a90', 0.22)];

  const count = [
    ['3', '#f0454a', 0.05, 0.8],
    ['2', '#ff9f1c', 0.82, 1.55],
    ['1', '#2fb872', 1.57, 2.35],
  ].map(([text, color, from, to]) => ({ g: badge(follow, text, color, 0.62), from, to }));

  // Cross and tick
  const cross = [
    [6.95, -1.95, 2.3],
    [11.4, 0, 2.6],
  ].map(([at, x, y]) => {
    const g = node(follow, 0, 0.4, 3);
    for (const s of [-1, 1]) {
      const m = sheet(
        g,
        polygon([
          [-0.16, -0.85],
          [0.16, -0.85],
          [0.16, 0.85],
          [-0.16, 0.85],
        ]),
        '#f0343f',
        { z: s * 0.06, depth: 0.08 },
      );
      m.rotation.z = s * 0.78;
    }
    return { g, at, x, y };
  });
  const tick = node(follow, 0, 0, 3);
  sheet(
    tick,
    polygon([
      [-0.75, 0.05],
      [-0.5, 0.3],
      [-0.2, 0],
      [0.55, 0.8],
      [0.8, 0.55],
      [-0.2, -0.5],
    ]),
    '#35c46f',
    { depth: 0.1 },
  );

  const GOLD = ['#ffd23e', '#fff3b0', '#ff9f1c'];
  const pieces = confetti(scene, [
    ...Array.from({ length: 12 }, (_, i) => {
      const t = WHIZZ[0] + 0.05 + i * 0.18;
      return { t, at: [...spin(t - 0.08), FRONT], n: 16, colors: GOLD, speed: 1.6, life: 1.3 };
    }),
    {
      t: POP,
      at: [0, 8.8],
      n: 150,
      colors: ['#ff4f6d', '#fff4e4', '#ff9fb0'],
      speed: 6,
      life: 2.2,
    },
    ...[
      [6.8, 0],
      [11.25, 0],
      [20.4, H],
    ].map(([t, y]) => ({
      t,
      at: [0, y + 0.1, 0.4],
      n: 26,
      colors: ['#8fd67a', '#49b583'],
      speed: 2.4,
      life: 0.9,
    })),
    ...PIECES.map((p) => ({
      t: p.falls,
      at: [(p.from + p.to) / 2, -0.5, 0.4],
      n: 14,
      colors: ['#e08a72', '#b9626a', '#8fd67a'],
      speed: 1.6,
      life: 1,
    })),
    {
      t: 14.0,
      at: [2, 4.8, 1.2],
      n: 50,
      colors: ['#ff7fa8', '#ffd35c', '#ffffff'],
      speed: 3.6,
      life: 1.3,
    },
  ]);

  const camX = [
    [2.5, 0],
    [2.85, -0.75],
    [3.7, 0],
    [12.7, 0],
    [13.25, 1.55],
    [14.1, 1.55],
    [15.6, 0],
    [22, 0],
  ];
  const camY = [
    [0, 2.75],
    [2.7, 2.75],
    [3.75, 6.4],
    [6.1, 6.7],
    [6.75, 2.75],
    [7.8, 2.75],
    [9.5, 6.7],
    [10.6, 6.7],
    [11.25, 2.75],
    [12.7, 2.75],
    [13.25, 3.4],
    [14.2, 3.4],
    [14.7, 4.6],
    [16, 12.6],
    [17.6, 20.6],
    [18.9, H + 2.6],
    [20, H + 2.75],
    [22, H + 2.75],
  ];
  const camZ = [
    [0, 22],
    [12.7, 22],
    [13.25, 13.5],
    [14.1, 13.5],
    [15.3, 21],
    [16.6, 16.5],
    [17.6, 18],
    [18.9, 22],
    [22, 22],
  ];

  function line(b, at, hand, t) {
    const [x, y, z] = at;
    const s = b.root.scale.y;
    const rot = b.root.rotation.z;
    const top = [x + Math.sin(rot) * 1.15 * s, y - Math.cos(rot) * 1.15 * s, z];
    const end = hand ?? [x + 0.12 * sway(t, 9, x), y - 2.45, z];
    const bend = hand ? 0.05 : 0.14;
    const middle = [(top[0] + end[0]) / 2 + bend * sway(t, 11, x), (top[1] + end[1]) / 2, z];
    b.line([top, middle, end]);
    b.tag.visible = true;
    const low = hand ? middle : end;
    b.tag.position.set(low[0], low[1] - (hand ? 0 : 0.2), z + 0.12);
    b.tag.rotation.z = 0.1 * sway(t, 8, x);
    b.tag.scale.setScalar(hand ? 0.8 : 1);
  }
  const hide = (b) => {
    b.root.visible = false;
    b.tag.visible = false;
    b.line(undefined);
  };

  return (t) => {
    const p = place(t);
    // Camera
    let shake = 0;
    for (const at of LANDINGS)
      if (t >= at) shake += Math.exp(-(t - at) * 9) * Math.sin((t - at) * 55) * 0.13;
    const cy = flow(camY, t);
    const cx = flow(camX, t);
    camera.position.set(cx + 0.35 * sway(t, 2), cy + shake + 0.12 * sway(t, 3), flow(camZ, t));
    camera.lookAt(cx, cy + shake, 0);
    follow.position.set(cx, cy, 0);
    key.position.set(cx - 9, cy + 15, 24);
    key.target.position.set(cx, cy, -4);
    rim.position.set(cx + 6, cy + 5, -16);
    rim.target.position.set(cx, cy, 0);

    // Sky
    const ride = smooth(14.4, 16, t) * (1 - smooth(17.8, 19.4, t));
    sky.position.set(mix(1.5, 0, ride), mix(3.4, 0.4, ride), -30);
    sky.scale.setScalar(mix(0.92, 1.12, ride));
    for (const { m, turn } of rings) m.rotation.z = (t / T) * turn;
    for (const c of drifting) {
      c.g.position.set(
        c.x + c.drift * sway(t, c.n, c.y),
        cy + mod(c.y - cy + H / 2, H) - H / 2 + 0.12 * sway(t, 3, c.x),
        c.z,
      );
      c.g.rotation.z = 0.02 * sway(t, 2, c.y);
    }
    for (const s of stars) {
      s.g.position.set(s.x, cy + mod(s.y - cy + H / 2, H) - H / 2, s.z);
      s.g.rotation.y = 0.9 * sway(t, 3, s.x);
    }
    lanterns.forEach((l, i) => {
      l.g.position.set(
        l.x + 0.4 * sway(t, 2, i),
        cy + mod(l.y + (t / T) * H - cy + H / 2, H) - H / 2,
        l.z,
      );
      l.g.rotation.z = 0.15 * sway(t, 4, i);
    });

    // Island
    for (const piece of island) {
      const dt = next(t) ? -9 : t - piece.falls;
      const fear = dt < 0 ? smooth(-0.7, 0, dt) : 0;
      const d = Math.max(0, dt);
      piece.g.visible = d < 1.6;
      let sink = 0;
      if (!next(t))
        for (const at of LANDINGS)
          if (t >= at) sink += 0.16 * Math.exp(-(t - at) * 7) * Math.cos((t - at) * 16);
      if (t >= 20.4) sink = 0.16 * Math.exp(-(t - 20.4) * 7) * Math.cos((t - 20.4) * 16);
      piece.g.position.set(
        piece.x + fear * 0.035 * Math.sin(t * 34 + piece.x) + piece.side * d * 0.5,
        (next(t) ? H : 0) - 5.2 * d * d - sink - fear * 0.07,
        0,
      );
      piece.g.rotation.z = -piece.side * (d * 0.9 + fear * 0.05);
    }

    // Balloon A: rises, loses its air, races around
    const a = balloonA(t);
    if (t > 7.6 && !next(t)) hide(gold);
    else {
      gold.root.visible = true;
      const u = smooth(WHIZZ[0], WHIZZ[1], t) * (next(t) ? 0 : 1);
      const puff = 1 + 0.16 * smooth(3.45, 3.8, t) * (1 - smooth(3.8, 3.95, t));
      const flap = u > 0 ? 1 + 0.12 * Math.sin(t * 31) : 1;
      gold.root.position.set(...a);
      gold.root.scale.set(
        mix(1, 0.3, u) * puff * flap,
        (mix(1, 0.48, u) * puff) / flap,
        mix(1, 0.3, u) * puff,
      );
      let turn = 0.05 * sway(t, 6);
      if (t > WHIZZ[0] && t < WHIZZ[1]) {
        const [x0, y0] = along(gone(t) - 0.1);
        const [x1, y1] = along(gone(t) + 0.1);
        turn = Math.atan2(-(x1 - x0), y1 - y0);
      } else if (t >= WHIZZ[1] && !next(t)) turn = Math.PI + (t - WHIZZ[1]) * 3;
      gold.root.rotation.z = turn;
      gold.comb.ball.rotation.y = (t / T) * TAU * 2;
      const held = t >= 2.75 && t < 6.1;
      line(gold, a, held ? [...hang('a', t).hand, a[2] + 0.3] : undefined, t);
      if (t > WHIZZ[0] && !next(t)) gold.tag.visible = false;
      if (t > WHIZZ[1] && !next(t)) gold.line(undefined);
    }

    // Balloon B: calm, until the bird sits down
    const b = balloonB(t);
    const popped = !next(t) && t >= POP;
    if (popped && t > POP + 0.9) hide(neat);
    else {
      neat.root.visible = true;
      neat.root.position.set(...b);
      const peck =
        t > 9.5 && t < POP ? 0.05 * Math.exp(-(t - 9.5) * 6) * Math.sin((t - 9.5) * 30) : 0;
      neat.root.scale.set(1 + peck, 1 - peck, 1 + peck);
      neat.root.rotation.z = 0.05 * sway(t, 5, 1);
      neat.comb.ball.rotation.y = (t / T) * TAU;
      neat.comb.burst(popped ? clamp((t - POP) / 0.9) : 0);
      if (popped) {
        neat.line(undefined);
        neat.tag.visible = false;
      } else line(neat, b, t >= 7.85 && !next(t) ? [...hang('b', t).hand, 0.3] : undefined, t);
    }

    // Balloon C, and the one that already waits at the next island
    const c = balloonC(t);
    const nice = smooth(13.85, 14.05, t);
    scary.root.visible = true;
    scary.root.position.set(...c);
    scary.root.rotation.z =
      0.05 * sway(t, 4, 2) - 0.14 * nice * Math.sin((t - 14) * 3) * (1 - smooth(18, 20, t));
    const growl = smooth(13.1, 13.75, t) * (1 - nice);
    const cheer = t > 13.9 ? 0.16 * Math.exp(-(t - 13.9) * 5) * Math.cos((t - 13.9) * 16) : 0;
    scary.root.scale.set(1 + growl * 0.14 - cheer, 1 + growl * 0.14 + cheer, 1 + growl * 0.14);
    scary.comb.ball.rotation.y = 0.3 * sway(t, 3);
    const eyeing = t < CATCH ? [-0.7, -0.5 + 0.2 * sway(t, 5)] : [-0.35, -0.9];
    scary.mood(
      nice,
      nice > 0.5 && t > DROP ? [0.6, -0.8] : eyeing,
      t > 11.5 && t < 14 ? smooth(11.5, 11.8, t) : 0,
    );
    line(scary, c, t >= CATCH && t < DROP ? [...hang('c', t).hand, c[2] + 0.3] : undefined, t);
    if (next(t)) {
      waiting.root.visible = true;
      const w = resting('c', t);
      waiting.root.position.set(...w);
      waiting.root.rotation.z = 0.05 * sway(t, 4, 2);
      waiting.root.scale.setScalar(1);
      waiting.comb.ball.rotation.y = 0.3 * sway(t, 3);
      waiting.mood(0, [-0.7, -0.5 + 0.2 * sway(t, 5)], 0);
      line(waiting, w, undefined, t);
      if (t > 14.6) scary.tag.visible = t < 14.6;
    } else {
      hide(waiting);
      if (t > 14.6) scary.tag.visible = false;
    }

    // Bird
    bird.visible = t > 8.5 && t < 11.4;
    if (bird.visible) {
      const top = balloonB(Math.min(t, POP));
      const into = smooth(8.6, 9.5, t);
      const off = smooth(POP, 11.4, t);
      bird.position.set(
        mix(mix(5, top[0] - 0.05, into), 6, off),
        mix(mix(11.5, top[1] + 1.22, into), 13, off),
        0.3,
      );
      bird.scale.setScalar(1.15);
      bird.scale.x *= into < 1 ? -1 : 1;
      const flying = into < 1 || off > 0;
      wing.rotation.x = flying ? 1.1 * Math.sin(t * 34) : 0;
      wing.rotation.z = flying ? 0 : 1.9;
      birdBody.rotation.z =
        -0.9 *
        (smooth(9.95, 10.03, t) * (1 - smooth(10.05, 10.12, t)) * 0.5 +
          smooth(10.13, POP, t) * (1 - smooth(POP, 10.4, t)));
    }

    // Pip
    hero.root.position.set(p[0], p[1], p[2]);
    hero.root.rotation.z = p[3];
    const held = (t >= 2.75 && t < 6.1) || (t >= 7.85 && t < POP) || (t >= CATCH && t < DROP);
    const air =
      held ||
      JUMPS.some((j) => t >= j && t < j + 0.36) ||
      (t >= POP && t < 11.25) ||
      (t >= 6.1 && t < 6.8) ||
      (t >= DROP && t < 20.4);
    let squash = 0;
    for (const at of LANDINGS)
      if (t >= at) squash += 0.34 * Math.exp(-(t - at) * 8) * Math.cos((t - at) * 15);
    for (const at of JUMPS)
      squash +=
        0.24 * smooth(at - 0.2, at - 0.05, t) * (1 - smooth(at - 0.05, at + 0.04, t)) -
        0.16 * smooth(at, at + 0.06, t) * (1 - smooth(at + 0.12, at + 0.4, t));
    if ((t > 6.15 && t < 6.8) || (t > 10.65 && t < 11.25)) squash -= 0.1;
    const breathe = air ? 0 : 0.018 * sway(t, 20);
    // Looks: from string to string, at the balloon, at the bird, into the camera, at the grim one.
    const lookX = flow(
      [
        [0, -0.9],
        [0.45, -0.9],
        [0.65, 1],
        [1.05, 1],
        [1.3, 0.1],
        [1.7, -1],
        [6.8, -0.2],
        [7.1, 0],
        [8.7, 0.4],
        [9.4, 0.3],
        [10.2, 0],
        [11.5, 0],
        [11.8, 1],
        [13.8, 0.8],
        [15, 0.3],
        [20.4, 0],
        [20.9, 0],
        [21.3, -0.9],
        [22, -0.9],
      ],
      t,
    );
    const lookY = flow(
      [
        [0, 0.9],
        [2.4, 0.9],
        [6.1, 0.4],
        [6.7, -1],
        [7, 0.2],
        [7.3, 1],
        [10.1, 1],
        [10.3, 0],
        [10.55, 0],
        [10.8, -1],
        [11.3, 0],
        [11.8, 0.9],
        [13.8, 0.9],
        [15.2, 0.2],
        [18, 0],
        [19.6, -0.8],
        [20.5, 0.9],
        [22, 0.9],
      ],
      t,
    );
    const fear = flow(
      [
        [0, 0.75],
        [2.4, 0.6],
        [2.8, 0],
        [3.7, 0],
        [3.9, 1],
        [6.8, 1],
        [7.2, 0.3],
        [7.8, 0.2],
        [8.1, 0],
        [9.5, 0],
        [10.2, 0.6],
        [10.3, 1],
        [11.3, 1],
        [11.7, 0.8],
        [12.6, 1],
        [13.85, 1],
        [14.1, 0],
        [20.9, 0],
        [21.4, 0.75],
        [22, 0.75],
      ],
      t,
    );
    const blink = [0.95, 7.25, 9.1, 10.42, 11.55, 15.6, 17.3, 20.8].reduce(
      (m, at) => Math.max(m, 1 - clamp(Math.abs(t - at) / 0.07)),
      0,
    );
    const kick = held
      ? t < WHIZZ[0] || t > 7
        ? 0.1 * Math.sin(t * 5)
        : 0.3 * Math.sin(t * 26)
      : 0;
    const flail = Math.sin(t * 24) * 0.25;
    const hands = [
      [-0.62, 0.55 + 0.05 * Math.sin(t * 6)],
      [0.62, 0.55 - 0.05 * Math.sin(t * 6)],
    ];
    if (held) {
      hands[1] = GRIP;
      hands[0] = t < WHIZZ[0] || t > 7 ? [-0.75 + kick * 0.5, 0.75 + kick] : [-0.95, 1.1 + flail];
      const cheering = smooth(14.5, 15, t) * (1 - smooth(18.6, 19.4, t));
      hands[0] = [
        mix(hands[0][0], -1.0, cheering),
        mix(hands[0][1], 1.7 + 0.18 * Math.sin(t * 9), cheering),
      ];
    } else if (air) {
      const up = JUMPS.some((j) => t >= j && t < j + 0.36);
      hands[1] = up ? GRIP : [0.95, 1.55 + flail];
      hands[0] = up ? [-0.7, 0.9] : [-0.95, 1.55 - flail];
      if (t >= POP && t < 10.6) {
        // For a moment he does not know it yet.
        hands[1] = GRIP;
        hands[0] = [-0.7, 0.75];
      }
    } else if (fear > 0.4) {
      const k = smooth(0.4, 0.7, fear);
      hands[0] = [mix(-0.62, -0.72, k), mix(0.55, 1.05, k) + 0.04 * Math.sin(t * 30)];
      hands[1] = [mix(0.62, 0.72, k), mix(0.55, 1.05, k) - 0.04 * Math.sin(t * 30)];
    }
    if (t > 20.5 && t < 21.4) {
      const wave = smooth(20.5, 20.7, t) * (1 - smooth(21.15, 21.4, t));
      hands[1] = [
        mix(hands[1][0], 1.0 + 0.16 * Math.sin(t * 17), wave),
        mix(hands[1][1], 1.95, wave),
      ];
    }
    const feet = air
      ? [
          [-0.24 - kick, 0.08 + Math.abs(kick) * 0.4],
          [0.24 + kick * 0.6, 0.02],
        ]
      : [
          [-0.24, 0.12],
          [0.24, 0.12],
        ];
    hero.pose({
      squash: squash + breathe,
      look: [lookX, lookY],
      fear,
      blink,
      nod: (held ? -0.08 : 0) - lookX * 0.07 + (air ? 0 : 0.03 * sway(t, 11)),
      lean: 0,
      hands,
      feet,
    });

    // The scarf follows the way Pip came.
    scarf.forEach((draw, n) => {
      const neck = (time) => {
        const q = place(time);
        const [cos, sin] = [Math.cos(q[3]), Math.sin(q[3])];
        const [x, y] = [-0.3, 1.13 * (1 - Math.max(-0.2, squash))];
        return [q[0] + x * cos - y * sin, q[1] + x * sin + y * cos, q[2]];
      };
      const now = neck(t);
      draw((k) => {
        const old = neck(t - k * (0.2 + n * 0.05));
        const wave = Math.sin(k * 6 - t * TAU * 1.5 + n) * 0.1 * k;
        return [
          now[0] + (old[0] - now[0]) * 0.55 - k * (0.75 + n * 0.12),
          now[1] + (old[1] - now[1]) * 0.55 - k * k * (0.35 + n * 0.25) + wave,
          now[2] + 0.21 - n * 0.02 - k * 0.15,
        ];
      });
    });

    // Signs
    for (const { g, from, to } of count) {
      g.visible = t >= from && t < to;
      g.position.set(0, 4.75, 1);
      g.scale.setScalar(Math.max(0.01, pop(from, from + 0.22, t) * (1 - smooth(to - 0.1, to, t))));
    }
    for (const { g, at, x, y } of cross) {
      g.visible = t >= at && t < at + 0.8;
      g.position.set(x, y, 0.6);
      g.scale.setScalar(
        Math.max(0.01, pop(at, at + 0.2, t) * (1 - smooth(at + 0.65, at + 0.8, t))),
      );
    }
    tick.visible = t > 14.05 && t < 15.1;
    tick.position.set(-1.0, 2.3, 1);
    tick.scale.setScalar(Math.max(0.01, 0.75 * pop(14.05, 14.3, t) * (1 - smooth(14.9, 15.1, t))));
    pieces(t);
  };
}
