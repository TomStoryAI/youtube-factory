/** Film 038: one of these breads is a cat. */
import * as THREE from 'three';
import {
  at,
  ball,
  box as brick,
  cone,
  group,
  mesh,
  one,
  paint,
  pipe,
  std,
  TAU,
} from '/kit/solids.js';
import { clamp, hash, popped, room, show, smooth, studio, v, W, words } from '/kit/studio.js';
import { apart } from '/kit/touch.js';
import { makeHamster } from '/wheel/hamster.js';
import { wholeCow } from '/zoo/cow.js';
import { box, COW, front, HAM, LEVELS, left, pusher, SECONDS, SHELF, turns } from './model.mjs';
import { bread, loafCat } from './props.js';

const s = studio({ fine: 2 });
const { renderer, scene, sun, dome } = s;
scene.environment = room(renderer, {
  sky: '#e8c9a0',
  soil: '#7a4c2c',
  key: '#ffe2b8',
  cool: '#ffe9d0',
});
scene.environmentIntensity = 0.5;

// ---- The bakery: tiles, two lamps, a counter.
const tiles = paint(1024, 1024, (g) => {
  g.fillStyle = '#c9b293';
  g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 4; x++) {
      const k = 236 - 16 * hash(x, y);
      g.fillStyle = `rgb(${k * 0.55},${k * 0.8},${k * 0.78})`;
      g.beginPath();
      g.roundRect(x * 256 + 5 + (y % 2) * 128 - 0, y * 128 + 5, 246, 118, 12);
      g.fill();
      if (y % 2 && x === 3) {
        g.beginPath();
        g.roundRect(-128 + 5, y * 128 + 5, 246, 118, 12);
        g.fill();
      }
    }
});
tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
tiles.repeat.set(5, 5);
const wall = mesh(
  new THREE.PlaneGeometry(16, 16),
  std('#ffffff', { map: tiles, roughness: 0.25, clearcoat: 0.6 }),
);
wall.position.z = -4.6;
const counter = mesh(
  brick(14, 0.5, 6.4, 0.08, 0, -3.62, -0.9),
  std('#8f6243', { roughness: 0.4, clearcoat: 0.4 }),
);
scene.add(wall, counter);
const lamps = [-1, 1].map((k) =>
  at(
    group(
      mesh(pipe(0.015, 0.015, 3, 0, 1.75, 0), std('#33343f')),
      mesh(
        cone(0.55, 0.5, 0, 0.1, 0, 48),
        std('#e2593c', { roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide }),
      ),
      new THREE.Mesh(
        ball(0.16, 0, -0.13, 0),
        new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe3a8').multiplyScalar(2.4) }),
      ),
    ),
    k * 2.25,
    2.9,
    -2.6,
  ),
);
scene.add(...lamps);

// ---- One shelf for every level, back to back.
const wood = std('#b08762', { roughness: 0.6 });
const inside = std('#6a4a36', { roughness: 0.8 });
const shelves = LEVELS.map((level, n) => {
  const { wide, high, deep, board } = SHELF;
  const parts = [];
  for (let r = 0; r <= level.rows; r++)
    parts.push(
      brick(wide + board, board, deep, 0.012, 0, high / 2 - (r * high) / level.rows, -deep / 2),
    );
  for (let c = 0; c <= level.cols; c++)
    parts.push(
      brick(board, high + board, deep, 0.012, -wide / 2 + (c * wide) / level.cols, 0, -deep / 2),
    );
  const o = new THREE.Group();
  o.add(mesh(one(parts), wood), mesh(brick(wide, high, 0.05, 0.01, 0, 0, -deep + 0.03), inside));
  // The sides are seen for a moment while it turns: a paw, burnt into the wood.
  const print = [
    [0, 0, 0.5, 0.42],
    [-0.52, 0.5, 0.19, 0.24],
    [-0.19, 0.78, 0.19, 0.25],
    [0.19, 0.78, 0.19, 0.25],
    [0.52, 0.5, 0.19, 0.24],
  ];
  for (const k of [-1, 1])
    o.add(
      mesh(
        one(
          print.map(([x, y, a, b]) =>
            new THREE.CircleGeometry(1, 40).scale(a, b, 1).translate(x, y - 0.2, 0),
          ),
        )
          .rotateY((k * Math.PI) / 2)
          .translate(k * (wide / 2 + board / 2 + 0.004), 0, -deep / 2),
        inside,
      ),
    );
  const goods = Array.from({ length: level.cols * level.rows }, (_, i) => {
    const b = box(level, i);
    const when = turns(level, i);
    const fine = [1, 0.8, 0.62, 0.45][n];
    const cat = when === undefined ? undefined : loafCat(n < 2 ? 1 : n === 2 ? 0.8 : 0.6);
    const thing = cat
      ? cat.holder
      : bread(
          [
            [0, 0],
            [5, 3, 2, 0, 0, 5],
            [5, 2, 0, 5, 1, 0, 0, 5, 3, 5, 4, 5],
          ][n][i],
          i + n * 20 + 1,
          Math.max(0.6, fine),
        );
    const spot = group(thing);
    spot.position.set(b.x, b.y, b.z);
    spot.scale.setScalar(b.size);
    if (!cat) spot.rotation.y = 0.5 * (hash(i, n) - 0.5);
    o.add(spot);
    // A warm light in the box when she is found.
    const glow = mesh(
      new THREE.PlaneGeometry(b.w, b.h),
      new THREE.MeshBasicMaterial({ color: '#ffc877', transparent: true, opacity: 0 }),
    );
    glow.castShadow = false;
    glow.position.set(b.x, b.y + b.h / 2, -deep + 0.075);
    o.add(glow);
    return { spot, cat, when, i, glow, b };
  });
  const pivot = new THREE.Group();
  o.position.z = deep;
  pivot.add(o);
  pivot.position.set(0, -0.62, -deep);
  scene.add(pivot);
  return { pivot, goods, level, n };
});
// The post the shelves turn on.
scene.add(
  mesh(pipe(0.5, 0.62, 0.3, 0, -3.28, -SHELF.deep), std('#6d4526')),
  mesh(ball(0.16, 0, 2.12, -SHELF.deep), std('#e8b84a', { metalness: 1, roughness: 0.25 })),
);

// ---- The two who turn it.
const TOP = -3.37;
const ham = makeHamster();
ham.holder.scale.setScalar(HAM);
const cow = wholeCow();
cow.holder.scale.setScalar(COW);
scene.add(ham.holder, cow.holder);
function crew(t) {
  const [h, c] = [pusher('ham', t), pusher('cow', t)];
  cow.holder.visible = Boolean(c);
  if (c) {
    cow.holder.position.set(c.at[0], TOP, c.at[2]);
    cow.holder.rotation.y = c.yaw;
    // On her way she looks at us: she does not know either why she is here.
    const us = 1 - smooth(-0.35, -0.2, c.u);
    cow.pose({
      stride: c.stride,
      run: c.run,
      chew: t * 1.6,
      nod: 0.12 * c.push,
      turn: 0.75 * us,
      look: [0.3 * us, 0],
      lid: 0.34,
    });
  }
  const rides = c?.rides;
  ham.holder.visible = Boolean(h || rides);
  if (rides) {
    const hop = 0.06 * Math.abs(Math.sin(c.stride * TAU));
    const back = v(0, 1.13, -0.42)
      .multiplyScalar(COW)
      .applyAxisAngle(v(0, 1, 0), c.yaw);
    ham.holder.position.set(c.at[0] + back.x, TOP + back.y + hop, c.at[2] + back.z);
    ham.holder.rotation.y = c.yaw;
    ham.pose({
      hand: [-0.42 + 0.08 * Math.sin(t * 20), 0.85, 0.28],
      turn: [0.6, 0.15],
      tilt: 0.1,
      shut: 1,
    });
  } else if (h) {
    ham.holder.position.set(h.at[0], TOP, h.at[2]);
    ham.holder.rotation.y = h.yaw;
    const paw = (k) =>
      [k * 0.17, 0.05, 0.34].map((x, i) =>
        THREE.MathUtils.lerp(x, [k * 0.2, 0.52, 0.8][i], h.push),
      );
    ham.pose({
      stride: h.stride * (1 + h.heave),
      run: h.run,
      push: h.push > 0.02 ? [paw(-1), paw(1)] : undefined,
      turn: [0, 0.1 * h.heave],
      tilt: 0.07 * h.heave * Math.sin(t * 38),
      shut: 0.6 * h.heave,
    });
  }
  // He pushes with all he has: the shelf only trembles.
  return h ? 0.006 * h.heave * Math.sin(t * 55) : 0;
}
const middle = v(0, -0.4, -0.6);
const lights = [
  { light: sun, dir: v(-0.5, 0.75, 1.15).normalize(), wide: 0.1, centre: middle, reach: 5 },
  { light: dome, dir: v(0.5, 0.7, 1).normalize(), wide: 0.9, centre: middle, reach: 5 },
];
sun.intensity = 2.6;
dome.intensity = 1.1;
sun.color.set('#fff0dc');
dome.color.set('#fff2e4');

function place(t) {
  const p = front(t);
  const tremble = crew(t);
  for (const { pivot, goods, level, n } of shelves) {
    // The first one is also the one after the last.
    const d = [n - p, n + LEVELS.length - p].reduce((a, b) => (Math.abs(a) < Math.abs(b) ? a : b));
    pivot.visible = Math.abs(d) < 0.999;
    pivot.rotation.y = Math.PI * d + tremble;
    if (!pivot.visible) continue;
    const next = n === 0 && t > SECONDS / 2;
    const now = next ? t - SECONDS : t;
    for (const { spot, cat, when, i, glow } of goods) {
      const out = when === undefined ? 0 : clamp((now - when) / 0.55);
      glow.material.opacity = 0.7 * smooth(0.2, 0.7, out);
      glow.visible = out > 0;
      if (!cat) continue;
      const breath = Math.sin(((now + i * 0.37) / 2.2) * TAU);
      const seen = smooth(when + 0.8, when + 1.0, now);
      const blink = Math.max(0, 1 - Math.abs(now - when - 1.15) / 0.12);
      cat.pose({
        out,
        ears: n === 0 ? 1 : 0,
        peep: n === 1 ? 1 : 0,
        breath: breath * (n === 3 ? 0.35 : 1),
        lid: clamp(0.42 + 0.6 * blink - (n === 3 ? 0.12 : 0)),
        look: [0.12 * Math.sin(i * 2.1) * seen, 0.04],
        // An ear twitches: that is the first movement of the film.
        tilt:
          n === 0 && now < level.show
            ? 0.05 * Math.sin(now * 17) * Math.exp(-(((now - 0.35) / 0.28) ** 2))
            : 0.06 * Math.sin(i * 3.3) * seen,
      });
      spot.position.y = box(level, i).y + 0.05 * Math.sin(Math.PI * out) * box(level, i).size;
    }
  }
  const k = 0.5 + 0.5 * Math.cos((t / SECONDS) * TAU * 2);
  const swing = Math.abs(p - Math.round(p));
  return {
    from: [0.22 * Math.sin((t / SECONDS) * TAU), 0.05 + 0.05 * k, 11.35 + 0.7 * swing],
    look: [0, -0.42, -0.6],
    fov: 42,
    focus: [0, 0, -0.3],
    open: 0.035,
  };
}

function over(g, t) {
  const level = LEVELS.findLast((x) => t >= x.from - 0.12) ?? LEVELS[0];
  const again = t > SECONDS - 0.32;
  const now = again ? LEVELS[0] : level;
  const clock = again ? 1 : left(now, t);
  const found = !again && t > now.show;
  const all_ = now.cat < 0;
  if (!found) {
    words(g, 'WHICH ONE IS', W / 2, 118, 84, '#ffffff');
    words(g, 'THE CAT?', W / 2, 226, 128, '#ffd23c');
    // The time runs out: green, yellow, red.
    const long = 560;
    g.fillStyle = '#1b1420';
    g.beginPath();
    g.roundRect(W / 2 - long / 2 - 8, 306, long + 16, 40, 20);
    g.fill();
    g.fillStyle = clock > 0.55 ? '#6fd35a' : clock > 0.28 ? '#ffd23c' : '#ff5a48';
    g.beginPath();
    g.roundRect(W / 2 - long / 2, 314, Math.max(24, long * clock), 24, 12);
    g.fill();
  } else {
    const pop = popped(t, now.show);
    words(
      g,
      all_ ? (t > now.show + 1.3 ? 'ALL OF THEM.' : 'WAIT…') : 'FOUND HER!',
      W / 2,
      200,
      all_ ? 128 : 124,
      all_ ? '#ffd23c' : '#7be36a',
      { pop: all_ && t > now.show + 1.3 ? popped(t, now.show + 1.3) : pop },
    );
  }
  words(g, now.name, W / 2, 1625, 80, all_ ? '#ff6a55' : '#ffffff', { pop: popped(t, now.from) });
}
window.measure = () => {
  const least = {};
  for (let t = 3; t <= SECONDS; t += 0.04) {
    place(t);
    if (!ham.holder.visible && !cow.holder.visible) continue;
    scene.updateMatrixWorld(true);
    const note = (name, d) => {
      if (d < (least[name]?.[0] ?? 99)) least[name] = [Number(d.toFixed(3)), Number(t.toFixed(2))];
    };
    for (const { pivot } of shelves.filter((x) => x.pivot.visible))
      for (const [name, o] of [
        ['hamster', ham],
        ['cow', cow],
      ])
        if (o.holder.visible)
          note(`shelf – ${name}`, apart(pivot.children[0].children[0], o.holder, { most: 400 }));
    if (ham.holder.visible && cow.holder.visible)
      note('cow – hamster', apart(cow.holder, ham.holder, { most: 400 }));
  }
  for (let t = 0; t < SECONDS; t += 0.25) {
    place(t);
    scene.updateMatrixWorld(true);
    for (const { goods, n, pivot } of shelves) {
      if (!pivot.visible) continue;
      const boards = pivot.children[0].children[0];
      for (const { spot, cat, i } of goods) {
        if (!cat || (n === 3 && i % 3)) continue;
        for (const other of goods) {
          if (other.i === i + 1 && n < 3) {
            const d = apart(spot, other.spot, { most: 260 });
            if (d < (least[`${n} next`]?.[0] ?? 99)) least[`${n} next`] = [Number(d.toFixed(3)), t];
          }
        }
        // Up and to the sides; she stands on the board below.
        const reach = new THREE.Box3().setFromObject(spot);
        const room_ = new THREE.Box3().setFromObject(boards);
        least[`${n} depth`] = [
          Number(
            Math.min(least[`${n} depth`]?.[0] ?? 99, room_.max.z + 0.4 - reach.max.z).toFixed(3),
          ),
        ];
      }
    }
  }
  return least;
};
show({ studio: s, SECONDS, lights, place, over, cover: 0.4, samples: 16, near: 0.5, far: 60 });
