import * as THREE from 'three';
import { hash } from '/domino/city.js';
import { recorder } from '/race/encode.js';
import { sittingCat } from './cat.js';
import {
  by,
  CHANGE,
  clamp,
  FLOOR,
  ITEMS,
  label,
  lerp,
  levels,
  marble,
  money,
  motion,
  nextGlass,
  POP,
  paw,
  SECONDS,
  smooth,
  TABLE,
  TINY,
  WORLDS,
  worldSize,
  ZOOM,
} from './model.mjs';
import { MAKE, scatter, table } from './things.js';
import { city, kitchen, settle, town } from './worlds.js';

const [W, H] = [1080, 1920];
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.autoClear = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, W / H, 0.5, 400);
const HAZE = new THREE.Color('#e8dccb');
scene.fog = new THREE.FogExp2(HAZE, 0);
const SUN = v(-0.55, 0.72, 0.62).normalize();

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(300, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { haze: { value: HAZE }, night: { value: 0 }, stars: { value: 1 } },
    vertexShader:
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 haze; uniform float night, stars;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.36,.62,.95), smoothstep(.0,.2,y)); c=mix(c, vec3(.1,.34,.78), smoothstep(.16,.6,y));
        float cl=smoothstep(.5,.75,fbm(e.xz/(y+.16)*1.7+3.))*smoothstep(.02,.16,y); c=mix(c, vec3(1.15,1.04,.95), cl*.85);
        vec2 p=e.xy/max(.2,abs(e.z)); float cloud=fbm(p*3.+4.); float band=exp(-pow((p.y*.8+p.x*.9-.1)*2.4,2.));
        vec3 s=vec3(.004,.007,.026)+band*.34*(vec3(.30,.10,.42)*pow(cloud,2.)*1.5+vec3(.05,.22,.42)*pow(fbm(p*2.+19.),2.)*1.3);
        for(int k=0;k<3;k++){ float z=26.+float(k)*24.; vec2 q=p*z, i=floor(q); float a=h(i+float(k)*31.); vec2 o=vec2(h(i+3.),h(i+9.))*.7+.15;
          s+=smoothstep(.80,1.,a)*exp(-dot(fract(q)-o,fract(q)-o)*(60.+300.*h(i+5.)))*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h(i+13.))*3.4; }
        gl_FragColor=vec4(mix(c,s*stars,night),1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
{
  const only = new THREE.Scene();
  only.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(only, 0, 0.1, 1e3).texture;
}
scene.add(sky);
const sun = new THREE.DirectionalLight('#ffe6c4', 3.1);
const dome = new THREE.DirectionalLight('#bcd4ff', 1.15);
for (const [light, size] of [
  [sun, 4096],
  [dome, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.012;
  scene.add(light, light.target);
}
const flash = new THREE.PointLight('#ffd9a0', 0, 0, 1.6);
scene.add(flash);

// The worlds. What breaks in one of them goes with it.
const room = kitchen();
const kit = settle(room);
const metropolis = settle(city(), 0.0182);
const homes = town();
const street = settle(homes, 0.27);
const suburb = settle(homes.clone(), 0.118);
const worlds = [kit, street, suburb, metropolis, undefined];
const litter = WORLDS.map(() => new THREE.Group());
for (const [i, w] of worlds.entries()) if (w) scene.add(w, litter[i]);
const HOME = { glass: 0, phone: 0, screen: 0, car: 1, house: 2, rocket: 3, tower: 3, earth: 4 };

// Two tables with two cats: first one of them is the whole world, then the other.
const small = { group: new THREE.Group(), cat: sittingCat(), table: table() };
const giant = { group: new THREE.Group(), cat: sittingCat(), table: table() };
small.group.add(small.table.whole);
giant.group.add(giant.table.whole, giant.cat.holder);
scene.add(small.group, small.cat.holder, giant.group);
const lamps = [];
const collect = (o) =>
  o.traverse((m) => {
    if (m.isMesh && !lamps.some((l) => l.m === m.material))
      lamps.push({
        m: m.material,
        c: m.material.color.clone(),
        e: m.material.emissiveIntensity,
        env: m.material.envMapIntensity,
      });
  });
collect(giant.group);
collect(room);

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
    s.addColorStop(0, 'rgba(255,255,255,.26)');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
})();
const puff = (color, i) =>
  new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: soft,
      color,
      transparent: true,
      depthWrite: false,
      rotation: hash(i, 3) * 6,
    }),
  );

/** Glowing bits that fly from one point and go out. */
function sparks(count, colours, { speed, life, fall, size, up = 0.4 }) {
  const o = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshBasicMaterial({ fog: false }),
    count,
  );
  o.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++)
    o.setColorAt(i, c.set(colours[i % colours.length]).multiplyScalar(4));
  return {
    o,
    play(d, at) {
      o.visible = d > 0 && d < life * 1.3;
      if (!o.visible) return;
      for (let i = 0; i < count; i++) {
        const a = hash(i, 1) * Math.PI * 2;
        const y = hash(i, 2) * (2 - up) - (1 - up);
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const s = speed * (0.35 + 0.65 * hash(i, 3)) * ((1 - Math.exp(-d * 3.4)) / 3.4);
        const left = clamp(1 - d / (life * (0.6 + 0.7 * hash(i, 4))));
        const p = v(
          at.x + Math.cos(a) * r * s,
          at.y + y * s - (fall * d * d) / 2,
          at.z + Math.sin(a) * r * s,
        );
        p.y = Math.max(p.y, FLOOR + 0.01);
        o.setMatrixAt(i, m.compose(p, q, v(1, 1, 1).multiplyScalar(size * left ** 0.6)));
      }
      o.instanceMatrix.needsUpdate = true;
    },
  };
}

// Everything that is pushed, whole and broken.
const things = {};
for (const item of ITEMS.slice(0, 8)) {
  const made = MAKE[item.id]();
  const holder = new THREE.Group().add(made.whole);
  scene.add(holder);
  if (made.air) holder.add(made.air);
  const crash = motion(item, item.crash);
  const place = litter[HOME[item.id]];
  const ways = scatter(made.pieces, item, crash);
  for (const p of made.pieces) place.add(p.mesh);
  if (made.rest) place.add(made.rest.body);
  const clouds = [];
  for (let i = 0; i < (made.dust ?? (made.smoke ? 10 : 0)); i++) {
    const s = puff(made.smoke, i);
    place.add(s);
    clouds.push(s);
  }
  const bits = made.sparks
    ? sparks(made.sparks, ['#ffd23c', '#ff8a1e', '#fff2c0'], {
        speed: 6,
        life: 0.55,
        fall: 14,
        size: 0.022,
      })
    : undefined;
  if (bits) place.add(bits.o);
  let puddle;
  if (made.puddle) {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r =
        0.6 * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5) + 0.05 * Math.sin(a * 11));
      if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8);
      else shape.moveTo(r, 0);
    }
    puddle = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 24).rotateX(-Math.PI / 2),
      new THREE.MeshPhysicalMaterial({
        color: made.puddle,
        transparent: true,
        opacity: 0.55,
        roughness: 0.03,
        clearcoat: 1,
        depthWrite: false,
      }),
    );
    puddle.position.set(crash.x, FLOOR + 0.006, crash.z + 0.05);
    place.add(puddle);
  }
  things[item.id] = { item, made, holder, crash, ways, clouds, bits, puddle };
}
// The glass of the giant is the first glass of the next round.
const second = MAKE.glass().whole;
giant.group.add(second);
const wreck = small.table.pieces.map((p) => {
  const inner = new THREE.Group().add(p.mesh);
  p.mesh.scale.setScalar(TINY);
  return {
    ...p,
    mesh: inner,
    from: p.from.clone().multiplyScalar(TINY),
    power: p.power * 0.8,
    long: false,
    rest: p.long ? 0.03 : 0.02,
  };
});
const end = motion(by.table, by.table.crash);
const wreckWays = scatter(wreck, by.table, { ...end, rx: 0.2 }, 7);
const ruins = new THREE.Group().add(...wreck.map((p) => p.mesh));
scene.add(ruins);
const wreckDust = Array.from({ length: 12 }, (_, i) => {
  const s = puff('#e8cfa8', i);
  scene.add(s);
  return s;
});

// The rocket starts in mid-air, flies round the cat and goes up in sparks.
const flight = new THREE.CatmullRomCurve3([
  v(0.6, -0.4, 1.35),
  v(0.2, -0.78, 1.9),
  v(-0.75, -0.55, 2.1),
  v(-1.15, 0.7, 1.7),
  v(-0.75, 1.9, 0.9),
  v(0.3, 2.35, -0.6),
]);
const IGNITE = 7.88;
const flame = new THREE.Group();
for (const [r, l, c, k] of [
  [0.12, 0.62, '#ff6a12', 2.2],
  [0.075, 0.42, '#ffe27a', 4.5],
])
  flame.add(
    new THREE.Mesh(
      new THREE.ConeGeometry(r, l, 24).rotateX(Math.PI).translate(0, -0.63 - l / 2, 0),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    ),
  );
things.rocket.holder.add(flame);
const trail = Array.from({ length: 34 }, (_, i) => {
  const s = puff('#ffffff', i);
  scene.add(s);
  return s;
});
const boom = sparks(420, ['#ff3b6b', '#ffd23c', '#3ce0ff', '#a26bff', '#ffffff', '#5dff8f'], {
  speed: 9.5,
  life: 0.62,
  fall: 1.6,
  size: 0.034,
  up: 1,
});
scene.add(boom.o);

const pop = sparks(70, ['#3ce0ff', '#5dff8f', '#ffffff'], {
  speed: 2.2,
  life: 0.5,
  fall: 2,
  size: 0.016,
  up: 0.6,
});
scene.add(pop.o);

const pulse = (t, at, wide = 0.09) => Math.max(0, 1 - Math.abs(t - at) / wide);
/** What the small cat does with its face. */
function acting(t) {
  let look = [0.03, 0.09];
  let tilt = 0.03 * Math.sin((t * Math.PI * 4) / SECONDS);
  let lid = 0.4;
  const to = (k, yaw, pitch) => {
    look = [lerp(look[0], yaw, k), lerp(look[1], pitch, k)];
  };
  // The tower already leans; the cat has to look twice.
  const doubt = smooth(8.92, 9.08, t) * (1 - smooth(9.3, 9.5, t));
  tilt = lerp(tilt, -0.32, doubt);
  lid = lerp(lid, 0.05, doubt);
  const awe = smooth(10.6, 11, t);
  lid = lerp(lid, 0, awe);
  to(smooth(11.42, 11.6, t) * (1 - smooth(11.85, 12.05, t)), 0.5, -0.42);
  lid = lerp(lid, 0.52, smooth(11.95, 12.35, t));
  lid = lerp(lid, 0, smooth(13.5, 13.58, t));
  tilt = lerp(tilt, 0.2, smooth(13.55, 13.75, t) * (1 - smooth(14.4, 14.8, t)));
  // Something is above it.
  to(smooth(15.3, 15.5, t) * (1 - smooth(15.95, 16.15, t)), 0.15, 0.62);
  lid = lerp(lid, 0.4, smooth(17.3, 17.7, t));
  for (const b of [1.8, 4.85, 8.62, 14.6]) lid = lerp(lid, 1, smooth(0, 1, pulse(t, b)));
  return { look, tilt, lid };
}
function giantFace(t) {
  return {
    look: [0.03, 0.09],
    tilt: 0.03 * Math.sin((t * Math.PI * 4) / SECONDS),
    lid: lerp(0.4, 1, smooth(0, 1, pulse(t, 15.55, 0.16))),
  };
}

const setPieces = (made, ways, d) => {
  made.forEach((p, i) => {
    const w = ways[i];
    const k = clamp(d * 90, 0, w.length - 1.001);
    const [a, b] = [w[Math.floor(k)], w[Math.floor(k) + 1]];
    const u = k - Math.floor(k);
    p.mesh.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u));
    p.mesh.quaternion
      .set(a[3], a[4], a[5], a[6])
      .slerp(new THREE.Quaternion(b[3], b[4], b[5], b[6]), u);
    p.mesh.visible = a[7] > 0;
  });
};
const smoke = (list, d, at, wide, long) => {
  list.forEach((s, i) => {
    s.visible = d > 0 && d < long;
    if (!s.visible) return;
    const out = 1 - Math.exp(-d * 4);
    const a = hash(i, 7) * Math.PI * 2;
    s.position.set(
      at.x + Math.cos(a) * wide * out * (0.3 + 0.7 * hash(i, 8)),
      FLOOR + wide * (0.12 + 0.75 * out * hash(i, 9)),
      at.z + Math.sin(a) * wide * 0.6 * out,
    );
    s.scale.setScalar(wide * (0.35 + 0.9 * out * (0.5 + 0.5 * hash(i, 10))));
    s.material.opacity = 0.75 * (1 - d / long) ** 1.6;
  });
};

function place(t) {
  const late = t > 13.4;
  worlds.forEach((w, n) => {
    const s = worldSize(n, t);
    litter[n].visible = s > 0;
    litter[n].scale.setScalar(s || 1);
    litter[n].position.y = FLOOR * (1 - s) - (t > (WORLDS[n + 1]?.from ?? 99) ? 0 : 0);
    if (!w) return;
    w.visible = s > 0;
    w.scale.setScalar(s || 1);
    // The old world lies on the new one while it goes.
    w.position.y = FLOOR + (t > (WORLDS[n + 1]?.from ?? 99) ? 0.004 : 0);
  });
  const night =
    smooth(WORLDS[4].from, WORLDS[4].from + CHANGE, t) * (1 - smooth(ZOOM[0], ZOOM[0] + 0.02, t));
  sky.material.uniforms.night.value = t > WORLDS[4].from ? (late ? 1 : night) : 0;
  sky.material.uniforms.stars.value = 1 - smooth(13.52, ZOOM[0], t);
  scene.fog.density =
    t < WORLDS[1].from || t > WORLDS[4].from + 0.2 ? 0 : t < WORLDS[3].from ? 0.007 : 0.017;
  const space =
    smooth(WORLDS[4].from, WORLDS[4].from + CHANGE, t) * (1 - smooth(ZOOM[0], ZOOM[0] + 0.8, t));
  scene.environmentIntensity = lerp(0.55, 0.16, space);
  dome.intensity = lerp(1.15, 0.5, space);

  // Which table is the world?
  const l = levels(t);
  giant.group.visible = t > by.earth.crash;
  if (giant.group.visible) {
    giant.group.scale.setScalar(l.giant.scale);
    giant.group.position.set(...l.giant.move);
    const light = 0.1 * smooth(13.5, 13.55, t) + 0.9 * smooth(ZOOM[0], ZOOM[0] + 0.75, t);
    for (const { m, c, e, env } of lamps) {
      m.color?.copy(c).multiplyScalar(light);
      if (e !== undefined) m.emissiveIntensity = e * light;
      if (env !== undefined) m.envMapIntensity = env * light;
    }
    room.visible = t > ZOOM[0];
    kit.visible = room.visible;
    kit.scale.setScalar(l.giant.scale);
    kit.position.set(...l.giant.move).add(v(0, FLOOR * l.giant.scale, 0));
    giant.cat.pose({ ...paw(t, true), ...giantFace(t), t });
  } else {
    room.visible = true;
    for (const { m, c, e, env } of lamps) {
      m.color?.copy(c);
      if (e !== undefined) m.emissiveIntensity = e;
      if (env !== undefined) m.envMapIntensity = env;
    }
  }

  // The small table: a world, then a toy, then planks. At the start of the film its ruins already lie there.
  const since = t - by.table.crash;
  small.group.visible = since < 0;
  small.cat.holder.visible = true;
  const cat = small.cat.holder;
  const size = l.small.scale;
  if (t < ZOOM[1]) {
    for (const g of [small.group, cat]) {
      g.scale.setScalar(size);
      g.position.set(...l.small.move);
      g.rotation.set(0, 0, 0);
    }
  } else {
    const m = motion(by.table, t);
    const middle = v(
      0,
      FLOOR + by.table.tall / 2 / TINY,
      (TABLE.front + TABLE.back) / 2,
    ).multiplyScalar(TINY);
    const at = (g, rx) => {
      g.scale.setScalar(TINY);
      g.rotation.set(rx, 0, 0);
      g.position.copy(v(m.x, m.y, m.z).sub(middle.clone().applyEuler(g.rotation)));
    };
    at(small.group, m.rx);
    at(cat, m.rx);
    // A cat always lands on its feet.
    const u = smooth(by.table.fall, by.table.crash, t);
    if (t > by.table.fall) {
      const land = v(end.x + 0.06, FLOOR + 0.07, end.z + 0.24);
      const start = motion(by.table, by.table.fall);
      cat.rotation.x = start.rx * (1 - u) ** 2;
      const from = v(start.x, start.y, start.z).sub(
        middle.clone().applyEuler(new THREE.Euler(start.rx, 0, 0)),
      );
      const k = clamp((t - by.table.fall) / (by.table.crash + 0.06 - by.table.fall));
      cat.position.set(
        lerp(from.x, land.x, k),
        lerp(from.y, land.y, k * k) + 0.25 * k * (1 - k),
        lerp(from.z, land.z, k),
      );
      const d = t - by.table.crash - 0.06;
      if (d > 0) cat.scale.y = TINY * (1 - 0.22 * Math.exp(-d * 9) * Math.cos(d * 26));
    }
  }
  small.cat.pose({ ...paw(t), ...acting(t), t });

  // Ruins and tiny cat belong to the kitchen of the first seconds.
  const old = t < WORLDS[1].from + CHANGE;
  ruins.visible = since > 0 || old;
  ruins.scale.setScalar(1);
  ruins.position.set(0, 0, 0);
  if (ruins.visible) setPieces(wreck, wreckWays, old ? t + SECONDS - by.table.crash : since);
  smoke(wreckDust, since, end, 0.45, 1.1);
  if (old) {
    // Now the giant's cat plays the big one, and the kitten sits in its planks.
    const s = worldSize(0, t);
    giant.group.visible = false;
    ruins.scale.setScalar(s);
    ruins.position.y = FLOOR * (1 - s);
    kitten.holder.visible = true;
    kitten.holder.scale.setScalar(TINY * s);
    kitten.holder.position.set((end.x + 0.06) * s, FLOOR + 0.07 * s, (end.z + 0.24) * s);
    kitten.pose({ ...paw(SECONDS), ...acting(SECONDS), t });
  } else kitten.holder.visible = false;

  for (const { item, made, holder, crash, ways, clouds, bits, puddle } of Object.values(things)) {
    const m = motion(item, t);
    const d = t - item.crash;
    const here = m.state !== 'away' && (d < 0 || item.id === 'earth') && t < POP;
    holder.visible = here;
    if (here) {
      const g = item.id === 'earth' && d > 0 ? marble(t) : m;
      holder.scale.setScalar(1);
      holder.position.set(g.x, g.y, g.z);
      if (item.id === 'earth') {
        made.whole.rotation.x = g.rx;
        if (t > ZOOM[0] || d > 0) {
          holder.scale.setScalar(size);
          holder.position.multiplyScalar(size).add(v(...l.small.move));
        }
      } else {
        holder.rotation.x = m.rx;
        holder.scale.set(1 + m.squash * 0.5, 1 - m.squash, 1 + m.squash * 0.5);
        holder.position.y -= (m.squash * item.tall) / 2;
      }
    }
    if (item.id === 'rocket') continue;
    const broken = d >= 0;
    for (const p of made.pieces) p.mesh.visible = broken;
    if (broken && litter[HOME[item.id]].visible) setPieces(made.pieces, ways, d);
    if (made.rest) {
      const { body, stand, lie, low } = made.rest;
      body.visible = broken;
      const k = clamp(d / 0.42);
      const fall = k * k;
      const hop =
        d < 0.42
          ? 0.16 * Math.sin(k * Math.PI)
          : d < 0.62
            ? 0.03 * Math.sin(((d - 0.42) / 0.2) * Math.PI)
            : 0;
      body.rotation.set(lerp(stand, lie, fall), 0.12 * k, 0.06 * k);
      body.position.set(crash.x, lerp(crash.y, FLOOR + low, fall) + hop, crash.z + 0.12 * k);
    }
    if (clouds.length)
      smoke(clouds, d, crash, item.id === 'car' ? 0.6 : 1.15, item.id === 'car' ? 0.9 : 1.5);
    bits?.play(d, crash);
    if (puddle) {
      puddle.visible = broken;
      puddle.scale.setScalar(0.15 + 0.85 * (1 - Math.exp(-d * 7)));
    }
  }
  // Rocket.
  {
    const { holder } = things.rocket;
    const d = t - by.rocket.crash;
    const u = clamp((t - IGNITE) / (by.rocket.crash - IGNITE));
    flame.visible = u > 0;
    if (u > 0 && d < 0) {
      const k = u ** 1.25;
      const p = flight.getPoint(k);
      holder.position.copy(p);
      const way = flight.getTangent(k);
      const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), way);
      const first = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(motion(by.rocket, IGNITE).rx, 0, 0),
      );
      holder.quaternion.copy(first.slerp(q, smooth(0, 0.22, u)));
      flame.scale.set(1, 0.75 + 0.35 * Math.sin(t * 190), 1);
    } else if (u <= 0 && t > by.rocket.fall) {
      const m = motion(by.rocket, by.rocket.fall);
      const k = (t - by.rocket.fall) / (IGNITE - by.rocket.fall);
      holder.position.set(lerp(m.x, 0.6, k), lerp(m.y, -0.4, k * k), lerp(m.z, 1.35, k));
    } else holder.rotation.set(motion(by.rocket, t).rx, 0, 0);
    trail.forEach((s, i) => {
      const born = lerp(IGNITE, by.rocket.crash, i / trail.length);
      const age = t - born;
      s.visible = age > 0 && age < 0.9;
      if (!s.visible) return;
      const k = clamp((born - IGNITE) / (by.rocket.crash - IGNITE)) ** 1.25;
      s.position.copy(flight.getPoint(k)).addScaledVector(flight.getTangent(k), -0.8);
      s.scale.setScalar(0.22 + 0.75 * age);
      s.material.opacity = 0.7 * (1 - age / 0.9);
    });
    boom.play(d, flight.getPoint(1));
    flash.position.set(0.3, 2.5, 1.2);
    flash.intensity = d > 0 ? 60 * Math.exp(-d * 7) : u > 0 ? 7 : 0;
    if (u > 0 && d < 0) flash.position.copy(holder.position);
  }
  {
    const g = marble(POP);
    const { small: s } = levels(POP);
    pop.play(
      t - POP,
      v(g.x, g.y, g.z)
        .multiplyScalar(s.scale)
        .add(v(...s.move)),
    );
  }
  // The glass of the next round.
  {
    const m = motion(nextGlass, t);
    second.visible = m.state !== 'away';
    second.position.set(m.x, m.y - (m.squash * 0.72) / 2, m.z);
    second.scale.set(1 + m.squash * 0.5, 1 - m.squash, 1 + m.squash * 0.5);
  }

  // One look for the whole film; it leans in when the planet stands there.
  const lean = smooth(10.8, 12.4, t) * (1 - smooth(13.1, 13.45, t));
  const from = v(0.05, 1.75, 9.3).lerp(v(0.08, 1.75, 7.5), lean);
  const look = v(0.05, 0.12, 0).lerp(v(0.08, 0.55, 0), lean);
  let shake = 0;
  for (const [n, { crash, cost }] of ITEMS.entries()) {
    const d = t - crash;
    if (d > 0 && d < 1.2) shake += (cost > 1e12 ? 0.012 : 0.02 + 0.011 * n) * Math.exp(-d * 7);
  }
  const wave = (n) => Math.sin(t * 61 + n * 2.1) + Math.sin(t * 97 + n * 4.7);
  from.add(v(wave(1), wave(2), 0).multiplyScalar(shake * 0.5));
  look.add(v(wave(4), wave(5), 0).multiplyScalar(shake * 0.5));
  return { from, look, open: 0.13, focus: v(0.1, 0.4, 0.1) };
}
const kitten = sittingCat();
scene.add(kitten.holder);

// Many moments, lens points and light points are added up: motion blur, depth of field, soft shadows.
const single = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: true });
const sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (fragmentShader, uniforms, more = {}) => {
  const s = new THREE.Scene();
  s.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
        ...more,
      }),
    ),
  );
  return { s, uniforms };
};
const add = pass(
  'varying vec2 v; uniform sampler2D map; uniform float part; void main(){ gl_FragColor=vec4(min(texture2D(map,v).rgb,vec3(6.))*part,1.); }',
  { map: { value: single.texture }, part: { value: 1 } },
  { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
);
const show = pass(
  `varying vec2 v; uniform sampler2D map;
  vec3 film(vec3 x){ x*=.86; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){ vec3 c=texture2D(map,v).rgb, glow=vec3(0.); float all=0.;
    for(int i=0;i<40;i++){ float a=float(i)*2.39996, r=sqrt(float(i)+.5)*.0075; vec3 s=texture2D(map,v+vec2(cos(a)*1.78,sin(a))*r).rgb; float w=exp(-float(i)*.05); glow+=max(s-1.,0.)*w; all+=w; }
    c+=glow/all*.5; c=film(c); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.16);
    vec2 q=v-.5; c*=1.-dot(q,q)*.38;
    c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`,
  { map: { value: sum.texture } },
);
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');
const frac = (x) => x - Math.floor(x);
const SAMPLES = 20;

function picture(time) {
  const t0 = Math.min(time, SECONDS - 1e-4);
  renderer.setRenderTarget(sum);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  add.uniforms.part.value = 1 / SAMPLES;
  for (let i = 0; i < SAMPLES; i++) {
    const [a, b, c, d] = [0.7548777, 0.5698403, 0.8191725, 0.6710436].map((x, j) =>
      frac(0.5 + x * (i + 1) + j * 0.13),
    );
    let at = t0 + ((i / SAMPLES) * 0.5) / 60;
    if (at >= SECONDS) at -= SECONDS;
    const s = place(at);
    const lens = v().subVectors(s.look, s.from).normalize();
    const right = v()
      .crossVectors(lens, v(0, 1, 0))
      .normalize();
    const up = v().crossVectors(right, lens);
    // The lens turns about the sharp plane, not about the point it looks at.
    const far = v().subVectors(s.focus, s.from).dot(lens);
    const sharp = s.from.clone().addScaledVector(lens, far);
    const r = Math.sqrt((i + 0.5) / SAMPLES) * s.open;
    const turn = i * 2.39996;
    camera.position
      .copy(s.from)
      .addScaledVector(right, Math.cos(turn) * r)
      .addScaledVector(up, Math.sin(turn) * r);
    camera.setViewOffset(W, H, a - 0.5, b - 0.5, W, H);
    camera.lookAt(sharp);
    // The sky is painted sharp: it turns along with the lens.
    sky.quaternion.setFromUnitVectors(lens, v().subVectors(sharp, camera.position).normalize());
    camera.updateProjectionMatrix();
    const ray = SUN.clone()
      .add(v(c - 0.5, d - 0.5, a - 0.5).multiplyScalar(0.09))
      .normalize();
    const high = Math.sqrt(c);
    const bow = v(
      Math.cos(d * Math.PI * 2) * Math.sqrt(1 - high * high),
      Math.max(0.15, high),
      Math.sin(d * Math.PI * 2) * Math.sqrt(1 - high * high),
    );
    for (const [light, dir] of [
      [sun, ray],
      [dome, bow],
    ]) {
      light.target.position.set(0, -0.3, -1);
      light.position.set(0, -0.3, -1).addScaledVector(dir, 40);
      const q = light.shadow.camera;
      if (q.right !== 7) {
        q.left = q.bottom = -7;
        q.right = q.top = 7;
        q.near = 1;
        q.far = 80;
        q.updateProjectionMatrix();
      }
    }
    renderer.setRenderTarget(single);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(sum);
    renderer.render(add.s, flat);
  }
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(show.s, flat);
  g.drawImage(renderer.domElement, 0, 0);
  number(t0);
}

function number(t) {
  const text = label(money(t));
  let pop = 0;
  for (const { crash, cost } of ITEMS) if (cost && t >= crash) pop = Math.exp(-(t - crash) * 7);
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = '900 170px "Arial Black", Arial';
  const wide = g.measureText(text).width;
  const fit = Math.min(1, 930 / wide);
  g.translate(W / 2, 232);
  g.scale(
    fit * (1 + 0.16 * pop * (fit < 1 ? 0.4 : 1)),
    fit * (1 + 0.16 * pop * (fit < 1 ? 0.7 : 1)),
  );
  g.rotate(-0.02 * pop);
  g.shadowColor = 'rgba(0,0,0,.45)';
  g.shadowBlur = 26;
  g.lineWidth = 28;
  g.strokeStyle = '#1b1420';
  g.strokeText(text, 0, 0);
  g.shadowBlur = 0;
  g.fillStyle = pop > 0.25 ? '#ff5a3c' : '#ffd23c';
  g.fillText(text, 0, 0);
  g.restore();
}

window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(12.45);
recorder(canvas, picture);
window.ready = true;
