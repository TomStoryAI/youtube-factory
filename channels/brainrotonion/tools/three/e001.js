// Film 001: one onion eats an apple, turns into a pear, jumps off a bridge, becomes orange juice and is drunk at an onion rave.
// Scenes sit on beats (see beat.js), so the film gets faster together with the music.
import * as THREE from 'three';
import { beatOf, CUT, DROP, SECONDS, timeOf } from './beat.js';
import {
  ball,
  bodyGeometry,
  Creature,
  clamp,
  Drops,
  decay,
  material,
  mesh,
  mix,
  Noodle,
  rand,
  smooth,
  spring,
  TAU,
  walking,
} from './kit.js';
import { flyingWords, labels } from './label.js';

export const seconds = SECONDS;
const SKINS = [
  ['#a8480f', '#f0a040'],
  ['#6d0f45', '#c94f8f'],
  ['#b8721a', '#f6cf7a'],
];
const pulse = (b, speed = 4) => Math.exp(-(b - Math.floor(b)) * speed);

export function film(scene, camera) {
  // One set of lights for all scenes; every scene only changes colours and strength.
  scene.environment = studioLight();
  scene.fog = new THREE.Fog(0xffffff, 10, 60);
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  for (const side of ['left', 'bottom']) sun.shadow.camera[side] = -8;
  for (const side of ['right', 'top']) sun.shadow.camera[side] = 8;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  const sky = new THREE.HemisphereLight(0xffffff, 0x445533, 1);
  const red = new THREE.PointLight(0xff3010, 0, 0, 1.4);
  const blue = new THREE.PointLight(0x2050ff, 0, 0, 1.4);
  scene.add(sun, sun.target, sky, red, blue);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color() },
        low: { value: new THREE.Color() },
        tint: { value: new THREE.Color() },
        trip: { value: 0 },
        spin: { value: 0 },
      },
      vertexShader:
        'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; uniform vec3 top, low, tint; uniform float trip, spin;
        void main(){
          vec3 d=normalize(p);
          vec3 sky=mix(low,top,smoothstep(-.05,.55,d.y));
          vec2 q=d.xy-vec2(0.,.12);
          float s=sin(atan(q.y,q.x)*6.+log(length(q)+.02)*9.-spin);
          gl_FragColor=vec4(mix(sky,tint,trip*smoothstep(-.3,.3,s)),1.);
        }`,
    }),
  );
  scene.add(dome);
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 4),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  );
  veil.renderOrder = 999;
  veil.position.z = -0.5;
  camera.add(veil);
  scene.add(camera);

  const light = ({
    top,
    low,
    fog = low,
    near = 14,
    far = 70,
    key = '#fff0d0',
    strength = 3,
    from = [5, 9, 7],
    fill = 1,
    env = 0.5,
    glow = [0, 0],
    trip = 0,
    tint = low,
  }) => {
    // The sky turns into a spiral. It turns slowly, so that it never flickers.
    dome.material.uniforms.trip.value = trip;
    dome.material.uniforms.tint.value.set(tint);
    dome.material.uniforms.spin.value = now * 1.3;
    dome.material.uniforms.top.value.set(top);
    dome.material.uniforms.low.value.set(low);
    scene.fog.color.set(fog);
    scene.fog.near = near;
    scene.fog.far = far;
    sun.color.set(key);
    sun.intensity = strength;
    sun.position.set(...from);
    sky.intensity = fill;
    scene.environmentIntensity = env;
    red.intensity = glow[0];
    blue.intensity = glow[1];
  };
  let now = 0;
  const look = (from, to, lens = 42, tilt = 0) => {
    // The camera loses its mind together with everybody else and calms down at the door.
    const wild = smooth(7, 60, now) * (1 - smooth(70, 71, now)) * (now >= 56 && now < 60 ? 0.3 : 1);
    const fov = lens * (1 + 0.09 * wild * pulse(now, 3));
    const roll = tilt + 0.2 * wild * Math.sin(now * Math.PI * 0.5);
    camera.position.set(...from);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(...to);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };
  /** Shaking that stays slow enough not to flicker. */
  const shake = (t, size) => [Math.sin(t * 31) * size, Math.sin(t * 27 + 1) * size];
  const blend = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

  const groups = [
    meadowScene(),
    bridgeScene(),
    shaftScene(),
    glassScene(),
    raveScene(),
    throatScene(),
  ].map(({ group, play }) => {
    scene.add(group);
    return { group, play };
  });

  const write = labels(camera, [
    [-3, 'ONE ONION', 0],
    [3, 'ONE APPLE', 0.1],
    [6, 'CHOMP', 0.7],
    [7, 'CHOMP|CHOMP', 0.8],
    [9.3, 'GULP', 0.7],
    [11.2, 'UH OH', 0.4],
    [13, 'ONION IS|NOW A PEAR', 0.8],
    [18, 'PEAR GOES|FOR A WALK', 0.35],
    [24, 'NICE|BRIDGE', 0.4],
    [27.3, 'CANNONBALL', 1],
    [30, 'WEEEEEEE', 0.9, true],
    [33.5, 'JUICER|AHEAD', 1, true],
    [38, 'PEAR IS|NOW JUICE', 0.8],
    [43.6, 'ONIONS ARE|THIRSTY', 0.5],
    [48, 'ONION|RAVE', 1],
    [52, 'DRINK|THE PEAR', 0.9],
    [56, 'DJ ONION', 1],
    [60, 'ONION|TORNADO', 1],
    [63, 'TOO MANY|EYES', 1],
    [66, 'ONION IN|ONION', 1],
    [68, 'ONION IN ONION|IN ONION', 1],
    [70, 'PARTY|IS OVER', 0.4],
    [72, 'STILL HUNGRY', 0.15],
  ]);

  const words = flyingWords(camera, ['ONION', 'PEAR', 'JUICE', 'BONK', 'ZWIEBEL', 'AAAAA', 'RAVE']);

  const pose = (time) => {
    // The last second is the time before the first one, so the loop has no seam.
    const cut = beatOf(time) >= CUT;
    const t = cut ? time - seconds : time;
    const b = beatOf(t);
    now = b;
    const n = b < 18 ? 0 : b < 30 ? 1 : b < 38 ? 2 : b < DROP ? 3 : b >= 66 && b < 70 ? 5 : 4;
    groups.forEach(({ group }, i) => {
      group.visible = i === n;
    });
    veil.material.opacity = 0;
    groups[n].play(b, t);
    veil.visible = veil.material.opacity > 0.002;
    write(b);
    words(
      b,
      Math.max(
        0.9 * smooth(33, 34.5, b) * (b < 38 ? 1 : 0),
        b >= 60 && b < 63 ? 1 : 0,
        b >= 66 && b < 70 ? 1 : 0,
      ),
    );
  };
  // For the collision test.
  pose.rave = groups[4].play.parts;
  return pose;

  // ------------------------------------------------ 1 one onion eats one apple and turns into a pear
  function meadowScene() {
    const group = new THREE.Group();
    const ground = mesh(
      new THREE.CircleGeometry(70, 64),
      material('#6fae3d', { roughness: 0.95 }),
      group,
    );
    ground.rotation.x = -Math.PI / 2;
    for (const [x, z, r, color] of [
      [-16, -34, 13, '#5d9e3a'],
      [15, -40, 17, '#4f9138'],
      [0, -55, 20, '#7bb551'],
    ]) {
      const hill = mesh(ball, material(color, { roughness: 1 }), group);
      hill.position.set(x, -4, z);
      hill.scale.set(r, r * 0.55, r * 0.6);
    }
    const stone = material('#efe6d2', { roughness: 0.7 });
    for (const x of [-3.6, 3.6])
      for (const z of [-5, -11]) {
        const column = mesh(new THREE.CylinderGeometry(0.5, 0.58, 7, 20), stone, group);
        column.position.set(x, 3.5, z);
        for (const y of [0.2, 7])
          mesh(new THREE.BoxGeometry(1.6, 0.4, 1.6), stone, group).position.set(x, y, z);
      }
    for (const z of [-5, -11])
      mesh(new THREE.BoxGeometry(9.4, 0.8, 1.7), stone, group).position.set(0, 7.6, z);
    // The apple stands on a plinth, like a work of art.
    const HOME = [1.4, 0.5, 0.35];
    const plinth = mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.4, 32), stone, group);
    plinth.position.set(HOME[0], 0.2, HOME[2]);
    const slab = mesh(new THREE.BoxGeometry(1.15, 0.12, 1.15), stone, group);
    slab.position.set(HOME[0], 0.44, HOME[2]);
    const grass = new Drops(
      group,
      1100,
      material('#86c24a', { roughness: 0.9 }),
      new THREE.ConeGeometry(0.05, 0.5, 4),
    );
    grass.mesh.castShadow = false;
    const petals = new Drops(group, 90, material('#fff6e0'));
    const hearts = new Drops(group, 90, material('#f4b21e'));
    const hero = new Creature(group, { skin: SKINS[1], seed: 2 });
    const apple = new Creature(group, { skin: ['#8e1015', '#8e1015'], seed: 9 });
    const pulp = new Drops(group, 120, material('#f6e6ae', { roughness: 0.3 }));
    const peels = new Drops(
      group,
      40,
      material('#a03a78', { roughness: 0.4, side: THREE.DoubleSide }),
      new THREE.SphereGeometry(1, 10, 8, 0, 1.1, 0.7, 1.3),
    );
    const BITES = [6, 7, 8, 9];
    const GULP = 10;
    const SIZE = 1.1;
    const SMALL = 0.62;

    const play = (b, t) => {
      const sick = smooth(9, 18, b);
      light({
        top: blend('#4f9fe0', '#3a1750', sick),
        low: blend('#dff0f2', '#e0644a', sick),
        near: 16,
        far: 90,
        key: blend('#fff0cc', '#ff9a5a', sick),
        strength: mix(3.4, 2.7, sick),
        from: [5, 9, 7],
        fill: mix(1.3, 0.8, sick),
        env: mix(0.6, 0.4, sick),
        trip: 0.65 * smooth(10, 14, b),
        tint: '#8a1f7a',
      });
      grass.set((i, d) => {
        const a = rand(i) * TAU;
        const r = 3.2 + rand(i + 0.5) * 17;
        d.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
        d.rotation.set(0, a, Math.sin(t * TAU * 0.2 + r) * 0.2);
        d.scale.setScalar(0.7 + rand(i + 0.2));
      });
      const flower = (i, d, y, s, flat) => {
        const a = rand(i + 40) * TAU;
        const r = 2.9 + rand(i + 40.5) * 10;
        d.position.set(Math.cos(a) * r, y, Math.sin(a) * r - 1);
        d.scale.set(s, s * flat, s);
      };
      petals.set((i, d) => flower(i, d, 0.42, 0.17, 0.3));
      hearts.set((i, d) => flower(i, d, 0.46, 0.075, 0.7));

      // --- the onion
      let bite = 0; // mouth opens before a bite
      let snap = 0; // head and apple come together
      for (const at of BITES) {
        bite = Math.max(
          bite,
          smooth(at - 0.5, at - 0.15, b) * (1 - smooth(at - 0.06, at + 0.05, b)),
        );
        snap = Math.max(snap, smooth(at - 0.3, at, b) * (1 - smooth(at + 0.08, at + 0.45, b)));
      }
      const swallow = smooth(GULP - 0.6, GULP - 0.25, b) * (1 - smooth(GULP, GULP + 0.12, b));
      const chew = b > BITES[0] && b < 11.4 ? 0.1 * Math.abs(Math.sin(b * TAU)) : 0;
      const wide = Math.max(bite, swallow);
      const hold = smooth(4.1, 5.3, b);
      const done = smooth(GULP, GULP + 1, b);
      const greed = smooth(2, 9, b);
      const arrive = b < 0 ? smooth(0, -1.3, b) : 0;
      let k = 0;
      for (let step = 13; step < 17; step++) k += spring(b - step) / 4;
      const pain = smooth(11, 12, b) * (1 - smooth(16.4, 17, b));
      const proud = smooth(16.4, 17.2, b);
      const throb = pain * pulse(b, 3);
      const bob = Math.sin(b * Math.PI) ** 2;
      const x = b < 0 ? -0.85 - 0.62 * b * b : mix(-0.85, 0, smooth(10.8, 12, b));
      const turn = mix(mix(mix(0.5, 1.2, hold), 1.35, arrive), 0.05, done);
      const lump = smooth(GULP + 0.1, GULP + 0.5, b) * (1 - smooth(14, 16, b));
      const pose = {
        at: [x, 0.05 * throb, 0],
        turn,
        size: SIZE,
        kind: [1 - k, k, 0],
        squash: 1 + 0.03 * bob * (1 - hold) + 0.1 * throb - 0.07 * swallow,
        lean: [0.05 + 0.2 * snap - 0.12 * bite, 0.03 * Math.sin(b * Math.PI) + 0.12 * throb],
        wobble: 0.05 * throb,
        // The apple is still in there and does not want to be.
        dents:
          lump > 0
            ? [
                [
                  Math.sin(b * 1.9) > 0 ? 1.02 : -1.02,
                  0.72 + 0.22 * Math.sin(b * 3.8),
                  0.42,
                  -0.5 * lump * Math.abs(Math.sin(b * 1.9)),
                  0.36,
                ],
              ]
            : [],
        eye: 0.29 + 0.05 * greed + 0.06 * pain,
        pupil: mix(0.3, 0.14, greed) + 0.12 * hold * (1 - done) + 0.1 * throb,
        look: [mix(0.3, 0, hold) * (1 - done), mix(-0.05, -0.35, pain * (1 - k))],
        mouth: [
          0.34 + 0.24 * wide + 0.24 * proud,
          0.05 + 0.42 * wide + chew + 0.14 * pain * (0.5 + throb) + 0.2 * proud,
          0.14 * (1 - wide) * (1 - pain) + 0.08 * proud,
        ],
        teeth: Math.max(0.35 + 0.3 * greed, wide, proud),
        feet:
          b < 0
            ? walking(b * 0.5).map(([fx, fy, fz]) => {
                const go = smooth(0, -0.9, b);
                return [fx < 0 ? -0.42 : 0.42, fy * go, mix(0.1, fz, go)];
              })
            : undefined,
        phase: b * Math.PI,
      };
      const idle = (side) => [
        side * (1.36 + 0.05 * bob),
        1 + 0.12 * bob + 1.2 * proud * bob,
        0.5 + 0.1 * bob,
      ];
      hero.pose({ ...pose, hands: [idle(-1), idle(1)] });

      // --- the apple: on its plinth, in the hands, gone
      apple.hide();
      if (b < GULP) {
        const { at, to } = hero.mouth();
        const away = mix(1.12, 0.66, snap);
        const last = smooth(GULP - 0.45, GULP - 0.02, b);
        const size = SMALL * mix(1, 0.2, last);
        const legs = mix(0.5, 0.25, hold);
        const reach = mix(away, -0.1, last);
        const held = [
          at.x + to.x * reach + 0.12 * (1 - last),
          at.y + to.y * reach + 0.2 * (1 - last) * (1 - 0.6 * snap),
          at.z + to.z * reach,
        ];
        const rest = [HOME[0], HOME[1] + (0.7 + 0.5) * SMALL, HOME[2]];
        const c = rest.map(
          (v, n) => mix(v, held[n], hold) + (n === 1 ? 0.35 * hold * (1 - hold) : 0),
        );
        const fear = smooth(1.5, 5, b);
        const bitten = smooth(BITES[0], BITES[0] + 0.1, b);
        const face = mix(-0.35, 0.5, hold);
        // On the side of the onion, open to the camera; angles are counted from the front of the apple.
        const side = -1.25 - face;
        const bites = [
          [0, 0.95, 0.6],
          [0.35, 1.3, 0.55],
          [0.25, 0.4, 0.62],
          [0.1, 0.85, 0.88],
        ]
          .filter((_, i) => b >= BITES[i] - 0.03)
          .map(([more, y, r]) => [Math.sin(side + more), y, Math.cos(side + more), r]);
        const flail = b * TAU;
        apple.pose({
          at: [c[0], c[1] - (0.7 + legs) * size, c[2]],
          turn: face,
          size,
          kind: [0, 0, 1],
          legs,
          bites,
          squash: 1 + 0.04 * Math.sin(b * TAU) * fear - 0.08 * snap * hold,
          eye: 0.3 + 0.07 * fear + 0.05 * bitten,
          pupil: mix(0.28, 0.1, fear),
          look: [-0.45 * (1 - bitten), 0.12],
          mouth: [
            0.2 + 0.1 * fear + 0.06 * bitten,
            0.05 + 0.09 * fear + 0.2 * bitten + 0.04 * Math.sin(flail * 2) * bitten,
            mix(0.05, -0.16, fear),
          ],
          teeth: 0.4,
          hands: [-1, 1].map((side) => [
            side * 1.25,
            mix(0.8, 1.7, hold) + 0.35 * hold * Math.sin(flail + side),
            0.45,
          ]),
          feet:
            hold > 0.05
              ? [-1, 1].map((s) => [
                  s * 0.4,
                  0.15 * Math.sin(flail + s),
                  0.3 + 0.2 * Math.cos(flail + s),
                ])
              : undefined,
          phase: b * 5,
        });
        if (hold > 0) {
          // The hands of the onion close around the apple.
          const [wx, wy, wz] = [c[0] - x, c[1], c[2]];
          const local = [
            (wx * Math.cos(turn) - wz * Math.sin(turn)) / SIZE,
            wy / SIZE,
            (wx * Math.sin(turn) + wz * Math.cos(turn)) / SIZE,
          ];
          const grip = (0.98 * size) / SIZE + 0.08;
          const grab = smooth(3.4, 4.3, b);
          hero.pose({
            ...pose,
            hands: [-1, 1].map((side) =>
              idle(side).map((v, n) =>
                mix(v, [local[0] + side * grip * 0.72, local[1] - 0.52, local[2]][n], grab),
              ),
            ),
          });
        }
      }
      pulp.set((i, d) => {
        const at = BITES[i % 4];
        const age = t - timeOf(at);
        if (age < 0 || age > 1.3) return false;
        const a = rand(i * 1.7) * TAU;
        const v = 0.5 + rand(i * 2.3) * 2;
        d.position.set(
          0.45 + Math.cos(a) * v * age,
          Math.max(0.06, 1 + (0.8 + rand(i) * 2.6) * age - 6 * age * age),
          1 + Math.abs(Math.sin(a)) * v * age,
        );
        d.scale.setScalar((0.035 + rand(i * 5.1) * 0.07) * (1 - smooth(0.9, 1.3, age)));
      });
      // Its skin comes off with every jump towards the pear.
      peels.set((i, d) => {
        const age = b - (13 + (i % 4));
        if (age < 0 || age > 2.6) return false;
        const a = rand(i * 4.7) * TAU;
        const r = 1.1 + age * (1 + rand(i));
        d.position.set(
          Math.cos(a) * r,
          1 + rand(i * 1.9) * 1.1 + age * 0.9 - age * age * 0.8,
          Math.sin(a) * r * 0.8,
        );
        d.rotation.set(age * 3 + i, age * 2, age * 2.5);
        d.scale.setScalar(0.8 * (1 - smooth(1.4, 2.6, age)));
      });

      const jolt = Math.max(snap, throb);
      const [sx, sy] = shake(t, 0.03 * jolt);
      if (b >= 3 && b < 4.4) look([1.9 + sx, 1.5 + sy, 5.4], [1.3, 1.5, 0.35], 36, -0.05);
      else if (b >= 7.6 && b < 8.6) look([1 + sx, 1.25 + sy, 6.2], [0.85, 1.5, 0.6], 40, 0.1);
      else {
        const close = smooth(4.4, 9.5, b);
        const alone = smooth(10.8, 12.5, b);
        const push = smooth(12, 18, b);
        look(
          [
            mix(0.1 + 0.3 * close, 0, alone) + sx,
            mix(2.2, 1.7, close) + sy,
            mix(mix(11.4, 10.6, close), 8.6 - 1.2 * push, alone),
          ],
          [mix(0.12 + 0.3 * close, 0, alone) + sx, mix(1.75, 1.85, alone) + sy, 0],
          39,
          0.05 * jolt * Math.sin(t * 20),
        );
      }
      if (t < 0) {
        veil.material.color.setRGB(3, 2.9, 2.6);
        veil.material.opacity = 1 - smooth(-0.98, -0.4, t);
      }
    };
    return { group, play };
  }

  // ------------------------------------------------ 2 the pears march off a bridge
  function bridgeScene() {
    const group = new THREE.Group();
    const stone = material('#6d5a55', { roughness: 0.9 });
    const deck = mesh(new THREE.BoxGeometry(16, 0.7, 3), stone, group);
    deck.position.set(-7.2, -0.35, 0);
    for (let i = 0; i < 9; i++) {
      const block = mesh(new THREE.BoxGeometry(0.4 + rand(i) * 0.5, 0.45, 0.36), stone, group);
      block.position.set(0.8 + rand(i + 1) * 0.5, -0.38 - rand(i + 8) * 0.2, -1.3 + i * 0.32);
      block.rotation.set(0, rand(i + 2) * 0.4, rand(i + 5) * 0.2);
    }
    for (let i = 0; i < 14; i++) {
      const post = mesh(new THREE.BoxGeometry(0.22, 1.1, 0.22), stone, group);
      post.position.set(0.1 - i * 1.1, 0.55, -1.35);
    }
    const rail = mesh(new THREE.BoxGeometry(15, 0.2, 0.34), stone, group);
    rail.position.set(-7.2, 1.15, -1.35);
    for (const x of [-3.4, -10])
      mesh(new THREE.BoxGeometry(2.2, 30, 2.7), stone, group).position.set(x, -15.6, 0);
    // The moon is an eye and follows them.
    const moon = new THREE.Group();
    group.add(moon);
    moon.position.set(5, 9, -26);
    const white = new THREE.MeshBasicMaterial({ color: '#f3d9b8', fog: false });
    mesh(ball, white, moon).scale.setScalar(6.4);
    const iris = mesh(ball, new THREE.MeshBasicMaterial({ color: '#a01208', fog: false }), moon);
    const pupil = mesh(ball, new THREE.MeshBasicMaterial({ color: '#0a0000', fog: false }), moon);
    const vein = new THREE.MeshBasicMaterial({ color: '#c0452e', fog: false });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + rand(i) * 0.3;
      const line = new Noodle(moon, vein, 10, 5);
      line.bend(
        [Math.cos(a) * 6, Math.sin(a) * 6, 2.2],
        [Math.cos(a + 0.2) * 5, Math.sin(a + 0.2) * 5, 4.4],
        [Math.cos(a - 0.05) * (3.6 + rand(i)), Math.sin(a - 0.05) * (3.6 + rand(i)), 5.5],
        0.09,
        0.01,
      );
    }
    const pivot = new THREE.Group();
    group.add(pivot);
    const pear = new Creature(pivot, { skin: SKINS[1], seed: 2 });
    const fangs = new Drops(
      moon,
      26,
      new THREE.MeshBasicMaterial({ color: '#fff3d8', fog: false }),
      new THREE.CapsuleGeometry(0.5, 1.2, 4, 10),
    );
    const EDGE = 26;
    const JUMP = 28;
    const SIZE = 0.9;
    const HALF = 1.15 * SIZE;
    const play = (b, t) => {
      const evil = smooth(18, 25, b);
      light({
        top: blend('#4a2468', '#1a0512', evil),
        low: blend('#ff8a5a', '#c22a12', evil),
        fog: blend('#d8745a', '#7a1a12', evil),
        near: 16,
        far: 60,
        key: '#ffb27a',
        strength: 3.2,
        from: [4, 8, 9],
        fill: 0.8,
        env: 0.35,
        trip: mix(0.2, 0.75, evil),
        tint: blend('#8a1f7a', '#2a0208', evil),
      });
      // One pear walks, stops at the edge, looks down, bends its knees and jumps.
      const x = 0.55 - Math.max(0, EDGE - b) * 1.2;
      const going = b < EDGE;
      const air = Math.max(0, b - JUMP);
      const crouch = smooth(27.2, 27.85, b) * (1 - smooth(27.9, 28.05, b));
      const doubt = smooth(EDGE, EDGE + 0.4, b) * (1 - smooth(27, 27.4, b));
      const tuck = smooth(0.05, 0.4, air);
      const y = 6.4 * air - 3.7 * air * air;
      pivot.position.set(x + 1.15 * air, y + HALF, 0.25);
      pivot.rotation.z = -air * TAU * 0.85;
      const step = Math.sin(b * Math.PI);
      pear.pose({
        at: [0, -HALF + (going ? 0.09 * Math.abs(step) : 0), 0],
        turn: mix(b >= 22 && b < 24 ? 1.35 : 0.95, 0.5, Math.max(doubt, tuck)),
        kind: [0, 1, 0],
        size: SIZE,
        lean: [0.06 + 0.22 * doubt + 0.2 * crouch, going ? 0.1 * step : 0],
        squash: 1 + (going ? 0.05 * Math.sin(b * TAU) : 0) - 0.3 * crouch + 0.1 * tuck,
        eye: 0.36,
        pupil: mix(0.24, 0.11, Math.max(doubt, evil * 0.6)),
        look: [0, -0.5 * doubt],
        mouth: [
          mix(0.5, 0.3, doubt) + 0.1 * tuck,
          mix(0.12, 0.08, doubt) + 0.3 * tuck,
          mix(0.24, -0.1, doubt),
        ],
        teeth: 0.9,
        hands: [-1, 1].map((side) => {
          const swing = [side * 1.3, 0.85, (going ? 0.55 : 0.1) * side * step + 0.2];
          const ball_ = [side * 0.75, 0.75, 1.05];
          const back = [side * 1.35, 0.7 + 1.3 * crouch, -0.5 * crouch + 0.2];
          return swing.map((v, n) => mix(mix(v, back[n], going ? 0 : 1), ball_[n], tuck));
        }),
        feet: going
          ? walking(b * 0.5)
          : [-1, 1].map((side) => [side * 0.36, 0.45 * tuck, 0.75 * tuck]),
        phase: b * Math.PI,
      });

      // The moon is an eye with teeth. It rises while he walks, and comes closer.
      const cam = b < 24 ? x : 0.55;
      const hungry = smooth(24, 30, b);
      moon.position.set(cam + 5, mix(-9, 9, smooth(19, 24, b)), -26);
      moon.scale.setScalar(1 + 0.55 * hungry);
      fangs.set((i, d) => {
        const a = (i / 26) * TAU + b * 0.12;
        const r = 6.9 - 1.1 * pulse(b + (i % 2) * 0.5, 3) * hungry;
        d.position.set(Math.cos(a) * r, Math.sin(a) * r, 3.4);
        d.rotation.set(0, 0, a + Math.PI / 2);
        d.scale.setScalar(1.1 * smooth(22, 24.5, b));
      });
      const watch = smooth(24, 28, b);
      iris.position.set(-1.6 - watch, -1.9 - 1.5 * watch, 5);
      iris.scale.set(2.7, 2.7, 1.9);
      const wide = 1.2 - 0.6 * smooth(27, 28.5, b);
      pupil.position.set(-1.8 - 1.1 * watch, -2.1 - 1.7 * watch, 6);
      pupil.scale.set(wide, wide * 1.25, 1.2);

      const [sx, sy] = shake(t, 0.02);
      if (b < 22) look([x + 0.6 + sx, 2 + sy, 9], [x + 0.25, 1.85, 0], 42, 0);
      else if (b < 24) look([x + 5 + sx, 1.3 + sy, 3], [x, 1.7, 0.25], 42, 0.06);
      else if (b < EDGE) look([1.4 + sx, 2.6 + sy, 11.6], [0.5, 2.4, 0], 42, 0);
      else if (b < 27.2) look([2.3 + sx, 0.9 + sy, 5.2], [0.55, 1.5, 0.25], 42, -0.08);
      else {
        const follow = y > 0 ? y * 0.5 : y * 0.9;
        look([1.8 + sx, 2.6 + follow * 0.5 + sy, 11.4], [1.3, 2 + follow, 0], 42, -0.1 * air);
      }
    };
    return { group, play };
  }

  // ------------------------------------------------ 3 he falls past staring eyes
  function shaftScene() {
    const group = new THREE.Group();
    const RADIUS = 5.6;
    const HIGH = 44;
    const wall = mesh(
      new THREE.CylinderGeometry(RADIUS + 0.4, RADIUS + 0.4, HIGH * 2, 40, 90, true),
      material('#ffffff', { vertexColors: true, side: THREE.BackSide, roughness: 0.4 }),
      group,
    );
    wall.castShadow = false;
    const p = wall.geometry.attributes.position;
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const y = p.getY(i);
      // Repeats every 11 units, so the wall can rush past for ever.
      const fold =
        Math.sin(a * 5 + Math.sin((y * TAU) / 11) * 1.4) + Math.sin((y * TAU * 3) / 11 + a * 2);
      p.setXYZ(i, p.getX(i) * (1 + fold * 0.05), y, p.getZ(i) * (1 + fold * 0.05));
      new THREE.Color('#4a0d1c')
        .lerp(new THREE.Color('#b03a3e'), clamp(0.5 + fold * 0.3))
        .toArray(colors, i * 3);
    }
    wall.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    wall.geometry.computeVertexNormals();
    const COUNT = 110;
    const whites = new Drops(group, COUNT, material('#f7efe0', { roughness: 0.1 }), ball);
    const irises = new Drops(group, COUNT, material('#c9a213', { roughness: 0.2 }), ball);
    const pupils = new Drops(group, COUNT, material('#050505', { roughness: 0.1 }), ball);
    const glow = mesh(
      new THREE.CircleGeometry(RADIUS + 1, 48),
      new THREE.MeshBasicMaterial({ color: '#ff8a10', fog: false }),
      group,
    );
    glow.rotation.x = -Math.PI / 2;
    const tongues = Array.from(
      { length: 12 },
      () => new Noodle(group, material('#e0405a', { roughness: 0.2 }), 16, 10),
    );
    const mill = new Drops(
      group,
      54,
      material('#fff3d8', { roughness: 0.2 }),
      new THREE.CapsuleGeometry(0.5, 1.1, 4, 10),
    );
    const pear = new Creature(group, { skin: SKINS[1], seed: 2 });
    const aim = new THREE.Vector3();
    const play = (b, t) => {
      const near = smooth(33, 38, b);
      light({
        top: '#1a0508',
        low: '#1a0508',
        fog: '#26060c',
        near: 10,
        far: 34,
        key: '#ffd0b0',
        strength: 2.4,
        from: [2, 14, 5],
        fill: 0.7,
        env: 0.4,
        glow: [0, 0],
      });
      // Not faster: the bright eyes on the dark wall would flicker (tools/flashes.mjs).
      const run = (b - 30) * 8;
      wall.position.y = (run % 11) - 11;
      glow.position.y = mix(-40, -9, near ** 2);
      glow.scale.setScalar(mix(0.5, 1, near));
      // The wall licks them, and a mill of teeth waits at the bottom.
      tongues.forEach((tongue, i) => {
        const a = -0.2 - rand(i * 4.1) * (Math.PI - 0.4);
        const y = (((i / 12) * HIGH + run) % HIGH) - HIGH + 9;
        const wag = 0.35 * Math.sin(b * Math.PI + i * 2);
        const at = (r, turn, up) => [Math.cos(a + turn) * r, y + up, Math.sin(a + turn) * r];
        tongue.bend(at(6, 0, 0), at(4.9, wag * 0.3, 1.3), at(3.6, wag, -0.4 + wag), 0.62, 0.2);
      });
      mill.set((i, d) => {
        const ring = i < 24 ? 0 : i < 42 ? 1 : 2;
        const [first, many, r] = [
          [0, 24, 5.1],
          [24, 18, 3.8],
          [42, 12, 2.5],
        ][ring];
        const a = ((i - first) / many) * TAU + b * (ring % 2 ? -1.3 : 1.3);
        d.position.set(Math.cos(a) * r, glow.position.y + 0.8, Math.sin(a) * r);
        d.rotation.set(0, -a, 0.7);
        d.scale.setScalar(0.95);
      });
      const eye = (i, d, out, size, flat) => {
        const a = rand(i * 1.37 + 5) * TAU;
        const y = (((i / COUNT) * HIGH + run) % HIGH) - HIGH + 9;
        d.position.set(Math.cos(a) * RADIUS, y, Math.sin(a) * RADIUS);
        aim.set(0, 0, 0).sub(d.position).normalize();
        const s = 0.35 + rand(i) * 0.6;
        d.position.addScaledVector(aim, out * s);
        d.lookAt(0, 0, 0);
        d.scale.set(size * s, size * s, flat * s);
      };
      whites.set((i, d) => eye(i, d, 0, 1, 1));
      irises.set((i, d) => eye(i, d, 0.72, 0.58, 0.36));
      pupils.set((i, d) => eye(i, d, 0.92, 0.27 + 0.12 * pulse(b), 0.2));
      const pull = smooth(36.4, 38, b);
      const flap = b * Math.PI * 1.5;
      pear.pose({
        at: [
          0.5 * Math.sin(b * 0.9),
          0.2 + 0.6 * Math.sin(b * 1.3) - pull * 8,
          0.4 * Math.cos(b * 1.1),
        ],
        turn: Math.sin(b * 0.8) * 0.7,
        kind: [0, 1, 0],
        size: 1.15,
        squash: 1.12 + 0.35 * near,
        lean: [-0.95 + 0.2 * Math.sin(b * 1.1), 0.3 * Math.sin(b * 0.9)],
        wobble: 0.05 + 0.1 * near,
        eye: 0.38,
        pupil: mix(0.26, 0.1, smooth(32, 35, b)),
        look: [0, 0.1],
        // First he likes it.
        mouth: [0.46, 0.3 + 0.08 * Math.sin(b * TAU), mix(0.16, -0.1, smooth(33.4, 34.4, b))],
        teeth: 1,
        legs: 0.3,
        hands: [
          [-1.35, 1.6 + 0.5 * Math.sin(flap), 0.3 * Math.cos(flap)],
          [1.35, 1.6 - 0.5 * Math.sin(flap), 0.3 * Math.cos(flap)],
        ],
        feet: [
          [-0.5, -0.1 + 0.25 * Math.sin(flap), 0.7],
          [0.5, -0.1 - 0.25 * Math.sin(flap), 0.7],
        ],
        phase: b * 6,
      });
      const [sx, sy] = shake(t, 0.05 + 0.05 * near);
      look([sx, 7.6 + sy, 3.4], [0, 0, 0], mix(56, 66, near), (b - 30) * 0.07);
      veil.material.color.setRGB(2.2, 0.75, 0.05);
      veil.material.opacity = smooth(37.4, 38, b);
    };
    return { group, play };
  }

  // The glass of the last two scenes: juice, floating eyes and teeth, foam.
  function juiceGlass(parent) {
    const node = new THREE.Group();
    parent.add(node);
    const shape = [
      [0, 0],
      [1.25, 0],
      [1.35, 0.12],
      [1.75, 4.6],
      [1.66, 4.6],
      [1.27, 0.24],
      [0, 0.24],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const glass = mesh(
      new THREE.LatheGeometry(shape, 56),
      material('#cfe8ff', {
        transparent: true,
        opacity: 0.05,
        roughness: 0.05,
        envMapIntensity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      node,
    );
    glass.castShadow = false;
    glass.renderOrder = 5;
    // Unlit, so that the juice stays orange under every coloured light.
    const orange = (r, g, extra = {}) =>
      new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, 0), fog: false, ...extra });
    const juice = mesh(
      new THREE.CylinderGeometry(1, 1, 1, 56, 1, true),
      orange(1.1, 0.24, { transparent: true, opacity: 0.45, depthWrite: false }),
      node,
    );
    juice.castShadow = false;
    juice.renderOrder = 3;
    const back = mesh(
      new THREE.CylinderGeometry(1, 1, 1, 56, 1, true),
      orange(0.95, 0.16, { side: THREE.BackSide }),
      node,
    );
    const top = mesh(new THREE.CircleGeometry(1, 56), orange(1.35, 0.42), node);
    top.rotation.x = -Math.PI / 2;
    const eyes = Array.from({ length: 2 }, () => {
      const eye = new THREE.Group();
      node.add(eye);
      mesh(ball, material('#fff8ee', { roughness: 0.1 }), eye);
      const iris = mesh(ball, material('#5b8f3a'), eye);
      iris.position.z = 0.74;
      iris.scale.set(0.56, 0.56, 0.31);
      const pupil = mesh(ball, material('#050505', { roughness: 0.05 }), eye);
      pupil.position.z = 0.88;
      return { eye, pupil };
    });
    const teeth = new Drops(
      node,
      26,
      material('#fff3d8', { roughness: 0.2 }),
      new THREE.CapsuleGeometry(0.5, 0.6, 4, 8),
    );
    const width = (y) => mix(1.27, 1.66, (y - 0.24) / 4.36) - 0.015;
    /** level: 0 empty, 1 full; swirl turns what floats in it. */
    const set = (level, swirl, b, chew = 1, awake = 1) => {
      const h = 0.05 + level * 3.9;
      const r = width(0.24 + h);
      for (const part of [juice, back]) {
        part.scale.set(1, h, 1);
        part.position.y = 0.24 + h / 2;
        const p = part.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const a = Math.atan2(p.getZ(i), p.getX(i));
          const size = p.getY(i) > 0 ? r : 1.255;
          p.setXYZ(i, Math.cos(a) * size, p.getY(i), Math.sin(a) * size);
        }
        p.needsUpdate = true;
      }
      top.scale.setScalar(r);
      top.position.y = 0.24 + h;
      const room = Math.max(0, h - 0.5);
      eyes.forEach(({ eye, pupil }, i) => {
        // All that is left of him: two eyes that swim near the front, away from the straws in the middle.
        const size = Math.max(0.0001, Math.min(0.36, room * 0.45) * awake);
        const y = 0.3 + size + (room - 2 * size) * 0.72 + 0.06 * Math.sin(b * 2.2 + i * 2);
        eye.position.set((i ? 1 : -1) * 0.42, Math.max(0.27 + size, y), 0.76);
        eye.scale.setScalar(size);
        eye.lookAt(camera.position);
        const wide = 0.16 + 0.1 * pulse(b);
        pupil.scale.set(wide, wide, 0.18);
      });
      teeth.set((i, d) => {
        const a = i * 1.9 - swirl * 0.7;
        const y = 0.4 + rand(i * 5.3) * room;
        const q = (width(y) - 0.14) * (0.65 + 0.35 * rand(i));
        d.position.set(Math.cos(a) * q, y, Math.sin(a) * q);
        d.rotation.set(b + i, i, b * 0.7);
        d.scale.setScalar(0.12 * chew * smooth(0.1, 0.4, level));
      });
      return 0.24 + h;
    };
    return { node, set, eyes, width };
  }

  // ------------------------------------------------ 4 splash: orange juice
  function glassScene() {
    const group = new THREE.Group();
    const floor = mesh(
      new THREE.CircleGeometry(40, 48),
      material('#1c0f1e', { roughness: 0.75, envMapIntensity: 0.2 }),
      group,
    );
    floor.rotation.x = -Math.PI / 2;
    const { set } = juiceGlass(group);
    const pear = new Creature(group, { skin: SKINS[1], seed: 2 });
    const drops = new Drops(
      group,
      220,
      material('#ff8a10', { emissive: '#ff5a00', emissiveIntensity: 0.4, roughness: 0.1 }),
    );
    const lurk = [0, 1, 2].map(
      (i) => new Creature(group, { skin: SKINS[i], seed: i + 1, eyes: 6 }),
    );
    const stare = new Drops(
      group,
      420,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.08), fog: false }),
    );
    const falls = [39, 40, 41, 42, 43];
    const play = (b, t) => {
      const dread = smooth(44, 48, b);
      light({
        top: '#0a0410',
        low: blend('#3a1030', '#5a0a10', dread),
        fog: '#14060f',
        near: 12,
        far: 40,
        key: '#fff0e0',
        strength: mix(3.4, 1.6, dread),
        from: [3, 12, 6],
        fill: 0.5,
        env: 0.55,
        glow: [30 * dread, 14],
      });
      // Hundreds of eyes open in the dark.
      stare.set((i, d) => {
        const who = i >> 1;
        if (b < 43 + rand(who) * 4.4) return false;
        const s = 0.7 + rand(who * 2.3);
        const x = (rand(who * 5.1) - 0.5) * 20;
        d.position.set(
          x + (i % 2 ? 0.22 : -0.22) * s,
          rand(who * 3.7) * 14,
          -11 - rand(who * 9.1) * 8,
        );
        const blink = Math.sin(b * 1.4 + who * 3) > 0.93 ? 0.15 : 1;
        d.scale.set(0.13 * s, 0.17 * s * blink, 0.05);
      });
      red.position.set(0, 2.5, -6.5);
      blue.position.set(-6, 4, 3);
      let level = 0;
      for (const at of falls) level += 0.19 * spring((b - at) * 0.9);
      set(clamp(level, 0, 1), (b - 38) * 2, b, 1, smooth(42.7, 43.5, b));
      // The glass is a blender: he lands, spins faster and faster, and melts.
      pear.hide();
      if (b > 38.2 && b < 43.4) {
        const drop = Math.max(0, 39 - b);
        const spin = Math.max(0, b - 39.3);
        const melt = smooth(40, 43.2, b);
        pear.pose({
          at: [0, 0.28 + drop * 9, 0],
          turn: 1.1 * spin * spin,
          kind: [0, 1, 0],
          size: 0.74 * (1 - smooth(42.6, 43.4, b)) + 0.001,
          squash: mix(1.05, 0.5, melt) - 0.35 * decay(b - 39, 5),
          wobble: 0.14 * smooth(39.5, 41, b),
          eye: 0.42,
          pupil: 0.1,
          look: [0, 0.1],
          mouth: [0.42, 0.4, -0.08],
          teeth: 1,
          legs: 0.25,
          hands: [-1, 1].map((side) => [side * 0.9, mix(2.7, 1.7, melt), 0.15]),
          feet: [-1, 1].map((side) => [side * 0.35, -0.1, 0.25]),
          phase: b * 6,
        });
      }
      drops.set((i, d) => {
        const at = falls[i % 5];
        const x = t - timeOf(at);
        if (x < 0 || x > 1.5) return false;
        const a = rand(i * 1.3) * TAU;
        const v = 0.7 + rand(i * 2.9) * 2.4;
        const y = 1.6 + (i % 5) * 0.7 + (4 + rand(i * 3.1) * 5) * x - 9 * x * x;
        d.position.set(Math.cos(a) * (0.3 + v * x), Math.max(0.05, y), Math.sin(a) * (0.3 + v * x));
        const s = (0.05 + rand(i * 7) * 0.13) * (1 - smooth(1.1, 1.5, x));
        d.scale.set(s, s * (y < 0.05 ? 0.3 : 1.3), s);
      });
      // Somebody rises behind the glass.
      lurk.forEach((onion, i) => {
        const rise = smooth(44 + i * 0.4, 47, b);
        onion.hide();
        if (rise === 0) return;
        onion.pose({
          at: [[-3.7, 0.2, 3.7][i], mix(-6, i === 1 ? 0.9 : 0, rise), i === 1 ? -7.8 : -3.4],
          turn: [0.3, 0, -0.3][i],
          size: [1.8, 3.1, 1.8][i],
          eye: 0.34,
          glow: 1,
          pupil: 0.12,
          look: [0, -0.1],
          mouth: [0.62, 0.1 + 0.22 * dread, 0.28],
          teeth: 1,
          lean: [0.12, 0.1 * Math.sin(b * Math.PI)],
          phase: b * 3,
        });
      });
      const [sx, sy] = shake(t, 0.02 + 0.07 * smooth(45, 47.8, b));
      const far = mix(11.4, 9, smooth(43.5, 48, b));
      look(
        [sx + Math.sin(b * 0.25) * 1.2, mix(4.4, 2.6, smooth(38, 47, b)) + sy, far],
        [sx * 0.5, 3.3, 0],
        44,
        0.08 * Math.sin(b * 0.7),
      );
      veil.material.color.setRGB(2.2, 0.75, 0.05);
      veil.material.opacity = 1 - smooth(38, 38.7, b);
    };
    return { group, play };
  }

  // ------------------------------------------------ 5 onions drink them at a rave, then walk out into the light
  function raveScene() {
    const group = new THREE.Group();
    const floor = mesh(
      new THREE.CircleGeometry(60, 48),
      material('#120c1c', { roughness: 0.6, envMapIntensity: 0.2 }),
      group,
    );
    floor.rotation.x = -Math.PI / 2;
    const glass = juiceGlass(group);
    const GLASS = 0.72;
    glass.node.scale.setScalar(GLASS);
    glass.node.position.y = 0.4;
    const table = mesh(
      new THREE.CylinderGeometry(1.15, 1.3, 0.4, 40),
      material('#2a2238', { roughness: 0.3 }),
      group,
    );
    table.position.y = 0.2;
    const drinkers = [0, 2].map(
      (i) => new Creature(group, { skin: SKINS[i], seed: i + 1, eyes: 10 }),
    );
    const dj = new Creature(group, { skin: SKINS[1], seed: 2, eyes: 10 });
    const straws = ['#ff3a6a', '#36d0ff'].map(
      (color) =>
        new Noodle(
          group,
          material(color, { roughness: 0.3, emissive: color, emissiveIntensity: 0.25 }),
          44,
          10,
        ),
    );
    // The DJ plays slices of onion.
    const booth = mesh(
      new THREE.BoxGeometry(7.5, 2.6, 1.6),
      material('#1b1528', { roughness: 0.4 }),
      group,
    );
    booth.position.set(0, 1.3, -5);
    const slice = (parent, size) => {
      const node = new THREE.Group();
      parent.add(node);
      for (let i = 0; i < 9; i++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(size * (i / 9), size * ((i + 1) / 9), 56),
          new THREE.MeshBasicMaterial({
            color: i === 8 ? '#7a1048' : i % 2 ? '#c65a9a' : '#f6e4f0',
            fog: false,
            side: THREE.DoubleSide,
          }),
        );
        // Not quite round, like the inside of a real onion.
        ring.scale.set(1, 0.94, 1);
        node.add(ring);
      }
      return node;
    };
    const records = [-2.4, 2.4].map((x) => {
      const record = slice(group, 0.7);
      record.position.set(x, 2.64, -4.9);
      record.rotation.x = -Math.PI / 2;
      return record;
    });
    const sunSlice = slice(group, 11);
    sunSlice.position.set(0, 17, -46);
    // The crowd: plain onions with glowing eyes, with room to jump.
    const plain = bodyGeometry();
    fillPlain(plain);
    const CROWD = 80;
    const giant = new Creature(group, { skin: SKINS[0], seed: 5, eyes: 10 });
    giant.dark.material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(5, 4.8, 4.2),
      fog: false,
      side: THREE.DoubleSide,
    });
    const fire = new Drops(
      group,
      240,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.7, 0.06) }),
    );
    const crowd = new Drops(
      group,
      CROWD,
      material('#ffffff', { vertexColors: true, roughness: 0.4 }),
      plain,
    );
    const lamps = new Drops(
      group,
      CROWD * 2,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.35, 0.1) }),
    );
    const arms = new Drops(
      group,
      CROWD * 2,
      material('#c98a4b'),
      new THREE.CapsuleGeometry(0.09, 0.9, 4, 8),
    );
    const shoots = new Drops(
      group,
      CROWD * 3,
      material('#4f9a35'),
      new THREE.ConeGeometry(0.07, 0.8, 6),
    );
    const seat = (i) => {
      const row = Math.floor(i / 8);
      return [((i % 8) - 3.5) * 2.75 + (row % 2) * 1.2, -14 - row * 2.7, 0.4 + row * 1.25];
    };
    const beam = new THREE.CylinderGeometry(0.04, 0.04, 70, 6);
    beam.translate(0, -35, 0);
    const lasers = Array.from({ length: 24 }, (_, i) => {
      const ray = new THREE.Mesh(
        beam,
        new THREE.MeshBasicMaterial({
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      );
      ray.position.set((i - 11.5) * 0.9, 17, -20);
      group.add(ray);
      return ray;
    });
    const glare = [0, 1].map(() => {
      const ray = new THREE.Mesh(
        beam,
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(2, 0.2, 0.06),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      );
      group.add(ray);
      return ray;
    });
    const DOWN = new THREE.Vector3(0, -1, 0);
    const RAYS = ['#19ff4a', '#ff1a6a', '#22a0ff', '#ffb010'].map((c) => new THREE.Color(c));

    const play = (b, t) => {
      const beat = pulse(b, 5);
      const mad = smooth(DROP, 64, b);
      const leave = b >= 70;
      light({
        top: '#05020a',
        low: ['#3a0630', '#06263a', '#3a1a04', '#0a3010'][Math.floor(b / 2) % 4],
        fog: '#0c0416',
        near: 13,
        far: 54,
        trip: leave ? 0.25 : 0.55,
        tint: ['#5a0a6a', '#0a3a7a', '#6a2a04', '#0a5a2a'][Math.floor(b / 2) % 4],
        key: blend('#c8b0ff', '#ffb8a0', 0.5 + 0.5 * Math.sin(b * 0.8)),
        strength: 1.9 + 0.3 * beat,
        from: [3, 11, 8],
        fill: 0.5,
        env: 0.32,
        glow: [115 + 25 * beat, 90 + 20 * beat],
      });
      red.color.copy(RAYS[Math.floor(b / 2) % 4]);
      red.position.set(-6, 5, 4);
      blue.color.set('#6a30ff');
      blue.position.set(6, 5, 4);

      glass.node.visible = table.visible = booth.visible = !leave;
      for (const record of records) {
        record.visible = !leave;
        record.rotation.z = b * 2.2;
      }
      sunSlice.visible = !leave;
      sunSlice.rotation.z = -b * 0.25;
      sunSlice.scale.setScalar(1 + 0.14 * beat);
      const level = 1 - smooth(48.5, 62, b) * 0.97;
      const surface = 0.4 + GLASS * glass.set(level, b * 0.9, b, 0);

      const bob = pulse(b + 0.02, 3.5);
      const pump = [Math.sin(b * Math.PI) ** 2, Math.cos(b * Math.PI) ** 2];
      // Only one onion goes home. He will meet an apple.
      const walk = {
        turn: Math.PI,
        feet: walking(b * 0.5),
        lean: [0.1, 0.12 * Math.sin(b * Math.PI)],
      };
      const stride = (b - 70) * 1.5;
      drinkers.forEach((onion, i) => {
        onion.hide();
        straws[i].mesh.visible = !leave;
        if (leave) return;
        const side = i ? 1 : -1;
        const swing = Math.sin(b * Math.PI) * 0.06;
        onion.pose({
          at: [side * 2.15, 0, 1.45],
          turn: side * -0.25,
          squash: 1 - 0.1 * bob,
          lean: [0.04 + 0.05 * bob, swing],
          wobble: 0.03 * mad * bob,
          eye: 0.25 + 0.06 * mad,
          extraEyes: smooth(50, 62, b),
          glow: smooth(50, 58, b),
          pupil: 0.14 + 0.08 * beat,
          look: [-side * 0.35, 0.05],
          mouth: [0.17, 0.15, 0],
          teeth: 0.02,
          // The outer arm pumps, the inner one stays away from glass and straw.
          hands: [0, 1].map((h) => {
            const s = h ? 1 : -1;
            return s === side ? [s * 1.6, 1.4 + 1.3 * pump[h], 0.2] : [s * 1.36, 0.5, 0.3];
          }),
          phase: b * 5,
        });
        const straw = straws[i];

        // Out of the mouth, up in front of the glass, over the rim and down in the middle.
        const { at, to } = onion.mouth();
        const curve = new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(side * 0.24, Math.max(0.75, surface - 0.8), 0),
            new THREE.Vector3(side * 0.26, 3.1, 0.05),
            new THREE.Vector3(side * 0.34, 4.5, 0.45),
            new THREE.Vector3(side * 0.42, 4.7, 1.5),
            new THREE.Vector3(side * 0.36, 3.6, 2.3),
            new THREE.Vector3(side * 0.42, 2, 2.6),
            new THREE.Vector3(side * 0.85, 1, 3),
            at.clone().addScaledVector(to, 0.62),
            at.clone().addScaledVector(to, 0.02),
          ],
          false,
          'centripetal',
        );
        const lump = (b * 0.5 + i / 2) % 1;
        straw.along(
          (k) => curve.getPoint(k),
          (k) => 0.075 + 0.08 * Math.exp(-(((k - lump) / 0.05) ** 2)) * smooth(1, 0.9, k),
        );
      });

      dj.pose({
        at: leave ? [0, 0, 2.2 - stride] : [0, 1 + 0.35 * (1 - bob), -8.6],
        // Its head turns all the way round once.
        turn: TAU * smooth(56.6, 60, b),
        size: leave ? 1.35 : 2.2,
        squash: 1 - 0.12 * bob,
        lean: [0.05 + 0.1 * bob, 0.16 * Math.sin(b * Math.PI)],
        wobble: 0.08 * mad * bob,
        eye: 0.32 + 0.03 * mad,
        extraEyes: smooth(52, 62, b),
        glow: 1,
        pupil: 0.12 + 0.08 * beat,
        mouth: [0.62, 0.24 + 0.1 * bob, 0.12],
        teeth: 1,
        hands: [
          [-1.55, 1.3 + 1.2 * pump[0], 0.4],
          [1.55, 1.3 + 1.2 * pump[1], 0.4],
        ],
        phase: b * 5,
        ...(leave ? walk : {}),
      });

      glare.forEach((ray, i) => {
        ray.visible = !leave && b >= 52 && (b < 60 || b >= 63);
        if (!ray.visible) return;
        ray.position.copy(dj.eyes[i].node.getWorldPosition(new THREE.Vector3()));
        const to = new THREE.Vector3(
          (i ? 0.35 : -0.35) * (1 + Math.sin(b * Math.PI * 0.5)),
          0.75,
          1,
        );
        ray.quaternion.setFromUnitVectors(DOWN, to.normalize());
        ray.scale.set(2, 1, 2);
      });
      // Fire on every second beat, left and right of the booth.
      fire.set((i, d) => {
        if (leave) return false;
        const age = (b % 2) / 1.7 - rand(i * 1.7) * 0.35;
        if (age < 0 || age > 1) return false;
        const side = i % 2 ? 1 : -1;
        d.position.set(
          side * 5 + (rand(i) - 0.5) * (0.4 + 1.5 * age),
          0.2 + age * (5 + rand(i * 3.1) * 7),
          -6 + (rand(i * 2.1) - 0.5) * 1.2 * age,
        );
        d.scale.setScalar(0.32 * (1 - age));
      });
      giant.hide();
      if (leave)
        giant.pose({
          at: [0, mix(-16, -4.6, smooth(69.4, 70.6, b)), -31],
          size: 8,
          eye: 0.4,
          extraEyes: 1,
          glow: 1,
          pupil: 0.12 + 0.05 * beat,
          look: [0, 0.25],
          mouth: [0.62, 0.5, 0.02],
          teeth: 0.8,
          phase: b,
        });

      const storm = b >= 60 && b < 66 ? smooth(60, 61.4, b) : 0;
      const place = (i) => {
        const [x, z, up] = seat(i);
        const hop = Math.abs(Math.sin((b + (i % 2) * 0.5) * Math.PI)) * (0.35 + 0.5 * mad);
        // The last row makes room for the door.
        const h = 1 + (i / CROWD) * 22;
        const r = 4.6 + h * 0.45;
        const a = (i * 2.9) / r + (b - 60) * 1.5;
        const to = [Math.cos(a) * r, h, -26 + Math.sin(a) * r];
        const here = !(leave && (Math.abs(x) < 4.6 || z < -20));
        return [
          mix(x, to[0], storm),
          mix(up + hop, to[1], storm),
          mix(z, to[2], storm),
          0.9 + 0.15 * rand(i),
          here,
        ];
      };
      crowd.set((i, d) => {
        const [x, y, z, s, here] = place(i);
        d.position.set(x, y, z);
        d.scale.setScalar(s);
        return here;
      });
      lamps.set((i, d) => {
        const [x, y, z, s, here] = place(i >> 1);
        d.position.set(x + (i % 2 ? 0.3 : -0.3) * s, y + 1.05 * s, z + 0.98 * s);
        d.scale.set(0.15, 0.15 + 0.05 * beat, 0.08);
        return here;
      });
      arms.set((i, d) => {
        const [x, y, z, s, here] = place(i >> 1);
        const side = i % 2 ? 1 : -1;
        d.position.set(x + side * 1.12 * s, y + 1.75 * s, z);
        d.rotation.set(0, 0, -side * 0.08);
        return here;
      });
      shoots.set((i, d) => {
        const [x, y, z, s, here] = place(Math.floor(i / 3));
        const lean = ((i % 3) - 1) * 0.4;
        d.position.set(x - Math.sin(lean) * -0.3, y + 2.15 * s, z);
        d.rotation.set(0, 0, -lean);
        return here;
      });
      lasers.forEach((ray, i) => {
        const wave = Math.sin(b * Math.PI * 0.5 + i * 0.7) * 0.6;
        ray.rotation.set(
          -0.45 + 0.3 * Math.sin(b * Math.PI * 0.25 + (i % 4)),
          0,
          wave + (i - 11.5) * 0.04,
        );
        ray.material.color.copy(RAYS[(Math.floor(b / 2) + i) % 4]);
        ray.material.opacity = (0.45 + 0.5 * beat) * (leave ? 0.35 : 1);
      });

      const [sx, sy] = shake(t, 0.06 * beat + 0.04 * mad);
      const kick = 1 - 0.07 * beat;
      const roll = Math.sin(b * Math.PI * 0.5);
      if (b >= 50 && b < 52) look([3.4 * roll + sx, 1.2 + sy, 10.5 * kick], [0, 3.6, 0], 60, 0.28);
      else if (b < 52) look([roll * 0.8 + sx, 3.4 + sy, 14.6 * kick], [0, 3.3, 0], 44, 0.07 * roll);
      else if (b < 54) look([-0.4 + sx, 2.4 + sy, 9 * kick], [-1.45, 2.7, 1.4], 42, -0.12);
      else if (b < 56) look([0.4 + sx, 2.4 + sy, 9 * kick], [1.45, 2.7, 1.4], 42, 0.12);
      else if (b < 60)
        look(
          [roll * 0.4 + sx, 4.6 + sy, mix(-1.5, -2.6, smooth(56, 60, b))],
          [0, 4, -8.6],
          72,
          0.16 * roll,
        );
      else if (b < 63)
        look([mix(-7, 7, smooth(60, 63, b)) + sx, 10.5 + sy, 2], [0, 9.5, -26], 58, 0.2 * roll);
      else if (b < 66) {
        // One face per beat.
        const face = Math.floor(b - 63);
        const target = [
          [-2.15, 1.75, 1.45],
          [2.15, 1.75, 1.45],
          [0, 3.7, -8.6],
        ][face];
        const back = [5.4, 5.4, 6.9][face] * mix(1.02, 0.84, b % 1);
        look(
          [target[0] * 0.8 + sx, target[1] + 0.1 + sy, target[2] + back],
          [target[0], target[1] + 0.45, target[2]],
          [46, 46, 62][face],
          [-0.22, 0.22, 0][face],
        );
      } else {
        const out = smooth(70, 74, b);
        look([0, mix(3.4, 3.2, out), mix(13.5, 4.5, out)], [0, 3.9, -24], 44, 0);
        veil.material.color.setRGB(3, 2.9, 2.6);
        veil.material.opacity = smooth(72.3, 73.9, b);
      }
    };
    play.parts = { drinkers, dj, straws, glass, scale: GLASS, lift: 0.4, seat, CROWD };
    return { group, play };
  }

  // ------------------------------------------------ 6 in the mouth of an onion there is an onion
  function throatScene() {
    const group = new THREE.Group();
    const STEP = 4.4;
    const heads = Array.from(
      { length: 12 },
      (_, i) => new Creature(group, { skin: SKINS[(i + 1) % 3], seed: i + 3, eyes: 10 }),
    );
    const play = (b, t) => {
      const beat = pulse(b, 5);
      light({
        top: ['#5a0030', '#00305a'][Math.floor(b / 2) % 2],
        low: '#120006',
        near: 200,
        far: 400,
        // Violet and dim: bright teeth before dark mouths would strobe (tools/flashes.mjs).
        key: '#8f5cff',
        strength: 1.7,
        from: [4, 8, 30],
        fill: 0.3,
        env: 0.1,
        trip: 0.8,
        tint: '#6a0a3a',
      });
      let front = 0;
      heads.forEach((head, i) => {
        const size = 1.5 * STEP ** ((b - 66) * 0.75 - i);
        head.hide();
        if (size > 15 || size < 0.004) return;
        const pose = {
          size,
          legs: 0,
          squash: 1 + 0.05 * Math.sin(b * TAU + i),
          eye: 0.33 + 0.03 * beat,
          extraEyes: 1,
          glow: 1,
          pupil: 0.14 + 0.08 * beat,
          mouth: [0.62, 0.38, 0.02],
          teeth: 1,
          lean: [0, 0.4 * Math.sin(b * Math.PI + i * 1.6)],
          phase: b * 5 + i,
        };
        // Mouth in the middle of the picture, and every head in front of the lips it comes out of.
        head.pose({ ...pose, at: [0, 0, 0] });
        const { at } = head.mouth();
        const z = front === 0 ? 0 : front + size * 1.25;
        head.root.position.set(-at.x, -at.y, z);
        front = z + at.z + size * 0.1;
        head.behead();
      });
      const [sx, sy] = shake(t, 0.08);
      look([sx, sy + 0.9, 90], [sx, sy + 0.9, 0], 6.6, 0.5 * Math.sin((b - 66) * Math.PI * 0.5));
    };
    return { group, play };
  }

  function fillPlain(geometry) {
    const donor = new Creature(new THREE.Group(), { skin: ['#a8551c', '#e0a35a'] });
    donor.pose({});
    geometry.attributes.position.copy(donor.geometry.attributes.position);
    geometry.attributes.color.copy(donor.geometry.attributes.color);
    geometry.computeVertexNormals();
  }
}

/** Soft boxes of light around everything, for shine on skin, eyes and glass. */
function studioLight() {
  const w = 64;
  const h = 32;
  const data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const up = y / h;
      const box = (cx, cy, rx, ry, v) => (Math.abs(x - cx) < rx && Math.abs(y - cy) < ry ? v : 0);
      const v = 0.35 + 0.5 * up + box(20, 23, 5, 5, 9) + box(46, 20, 3, 7, 5);
      data.set([v, v, v * 1.02, 1], (y * w + x) * 4);
    }
  const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}
