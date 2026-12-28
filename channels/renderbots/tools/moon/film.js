/** One cat tap, 61 dominoes: from the terrace through the city into space, onto the Moon. */
import * as THREE from 'three';
import { makeCat } from '/domino/cat.js';
import { hash, makeCity, makeWorld, NIGHT } from '/domino/city.js';
import { makeGround } from '/domino/ground.js';
import { makeDominoes } from '/domino/stone.js';
import { recorder } from '/race/encode.js';
import {
  angles,
  COUNT,
  DARK,
  EARTH,
  focus,
  foot,
  GROW,
  height,
  hits,
  label,
  MARKS,
  MOON,
  PLACE,
  SECONDS,
  STUBBORN,
  smooth,
} from './model.mjs';
import { makeClouds, makeEarth, makeMoon, makeSky } from './space.js';

const [W, H] = [1080, 1920];
const FOV = 38;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
const lerp = (a, b, k) => a + (b - a) * k;
const during = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  preserveDrawingBuffer: true,
  logarithmicDepthBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.autoClear = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.002, 1e5);
// Everything is measured in heights of the domino in view: the chain looks the same at every size.
const world = new THREE.Group();
scene.add(world);
scene.fog = new THREE.FogExp2('#2b2a3a', 0.02);

NIGHT.value = 1;
const space = { value: 0 };
const size = { value: 1 };
const globe = { value: 1e9 };
const sky = makeSky(space);
{
  const only = new THREE.Scene();
  only.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(only, 0, 0.1, 1e5).texture;
}
scene.add(sky);
const sun = new THREE.DirectionalLight('#cfdcff', 2.6);
const dome = new THREE.DirectionalLight('#7f9be8', 1.1);
const SUN = v(-0.62, 0.5, 0.6).normalize();
for (const [light, pixels] of [
  [sun, 4096],
  [dome, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(pixels, pixels);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.012;
  scene.add(light, light.target);
}
// Street lamps and windows warm the picture from below as long as there is a city.
const warm = new THREE.HemisphereLight('#26355e', '#ff9a4a', 0.5);
scene.add(warm);

const ground = makeGround(size, {
  globe,
  // Beyond the houses: suburbs that glow, a coast, the black sea.
  beyond: `{ float far=length(p), w=max(fwidth(p.x),fwidth(p.y));
    if (p.x>=14.) { lamps+=vec3(1.,.55,.2)*.10*smoothstep(60.,300.,p.x);
      bool near_=p.x<400.&&abs(p.y)<450.; float step2=near_?34.:74., from2=near_?70.:380.;
      vec2 q2=vec2((p.x-from2)/step2,p.y/step2), f2=abs(fract(q2+.5)-.5); float street2=smoothstep(.38,.44,max(f2.x,f2.y));
      lamps+=vec3(1.,.58,.22)*street2*.5*(1.-smoothstep(2600.,3600.,far)); }
    if (far>2400.) {
      float coast=p.x-14000.-9000.*(n2(p/21000.+3.)-.5)-2600.*(n2(p/4000.)-.5)+p.y*.12;
      float sea=smoothstep(-60.-w,60.+w,coast);
      float town=n2(p/5200.+1.7)*.6+n2(p/1500.)*.4, dense=smoothstep(.42,.72,town)*exp(-far/26000.)+1.4*exp(-far/5200.);
      vec2 b=p+1500.*vec2(n2(p/6200.),n2(p/6200.+9.)); vec2 grid=abs(fract(b/420.)-.5), big_=abs(fract(b/3300.)-.5);
      float roads=smoothstep(.40,.5,max(grid.x,grid.y))*(.15+1.5*pow(h2(floor(b/420.)),2.))+1.6*smoothstep(.485,.5,max(big_.x,big_.y));
      float dots=mix(roads*(.5+.8*h2(floor(b/140.))),.42,clamp(w/260.,0.,1.));
      vec3 land=lin(vec3(.10,.14,.12)*(.8+.5*n2(p/2600.)));
      float in_=smoothstep(2400.,3600.,far);
      c=mix(c,mix(land,vec3(.004,.012,.03),sea),in_);
      lamps=mix(lamps,vec3(1.,.56,.2)*dense*dots*1.5*(1.-sea),in_);
      shiny=mix(shiny,mix(.9,.34,sea),in_); } }`,
});
scene.add(ground);
const { clouds, strength } = makeClouds(size, globe);
scene.add(clouds);
const earth = makeEarth();
scene.add(earth.all);
const moon = makeMoon();
moon.castShadow = moon.receiveShadow = true;
scene.add(moon);

const dominoes = makeDominoes(COUNT);
world.add(...dominoes);

// The camera, in heights of the domino in view: [domino, around, up, away, look x, look y, lens opening].
const PATH = [
  [1, 42, 4, 17, 1.3, 5.7, 0.26],
  [2.4, 56, 8, 12, 1.65, 2.7, 0.17],
  [5, 84, 13, 8, 1.75, 1.35, 0.07],
  [9, 112, 16, 6.6, 1.9, 1.15, 0.035],
  [14, 126, 7, 6.1, 1.95, 1.2, 0.025],
  [20, 108, 12, 6.2, 1.9, 1.15, 0.014],
  [26, 122, 6, 5.8, 1.95, 1.25, 0.01],
  [30, 112, 10, 6.2, 1.9, 1.2, 0.006],
  [35, 124, 17, 6.8, 1.95, 1.05, 0.004],
  [40, 108, 20, 6.8, 1.9, 1.0, 0.004],
  [45, 118, 9, 6.6, 1.95, 1.2, 0.004],
  [49, 92, 13, 7.2, 1.7, 1.05, 0.004],
  [53, 60, 15, 8.2, 1.35, 0.9, 0.004],
  [56.5, 46, 19, 9.2, 1.1, 0.75, 0.004],
  [59, 84, 11, 7.6, 1.8, 0.95, 0.004],
  [60, 104, 7, 8.4, 2.35, 1.0, 0.004],
  [61, 100, 9, 6.6, 1.75, 0.7, 0.004],
];
function along(k) {
  let i = 0;
  while (i < PATH.length - 2 && k > PATH[i + 1][0]) i++;
  const [a, b, c, d] = [
    PATH[Math.max(0, i - 1)],
    PATH[i],
    PATH[i + 1],
    PATH[Math.min(PATH.length - 1, i + 2)],
  ];
  const u = Math.min(1, Math.max(0, (k - b[0]) / (c[0] - b[0])));
  const span = c[0] - b[0];
  return b.map((x, n) => {
    if (!n) return k;
    const m0 = i ? ((c[n] - a[n]) / (c[0] - a[0])) * span : 0;
    const m1 = i < PATH.length - 2 ? ((d[n] - b[n]) / (d[0] - b[0])) * span : 0;
    return (
      (2 * u ** 3 - 3 * u * u + 1) * x +
      (u ** 3 - 2 * u * u + u) * m0 +
      (3 * u * u - 2 * u ** 3) * c[n] +
      (u ** 3 - u * u) * m1
    );
  });
}
/** Beside the Moon the camera waits for the last domino. */
const THERE = foot(COUNT) / height(COUNT) + PLACE.ahead;
const MOONSIDE = {
  from: v(THERE + 0.05, 0.013, 0.03),
  look: v(THERE - 0.012, 0.021, -0.004),
};
function shot(t) {
  const k = focus(t);
  const [, az, el, away, x, y, open] = along(k);
  const look = v(x, y, 0);
  const from = look
    .clone()
    .add(
      v(
        Math.cos(az * RAD) * Math.cos(el * RAD),
        Math.sin(el * RAD),
        Math.sin(az * RAD) * Math.cos(el * RAD),
      ).multiplyScalar(away),
    );
  if (k < 40) from.y = Math.max(from.y, 0.12);
  const S = height(1) * GROW ** (k - 1);
  const dive = smooth(hits[COUNT] - 0.15, hits[COUNT] + 1.15, t);
  // Most of the way goes quickly, the last bit slowly: distances shrink a hundredfold.
  const near = 1 - (1 - dive) ** 3;
  from.lerp(MOONSIDE.from, near);
  look.lerp(MOONSIDE.look, smooth(0, 0.7, dive));
  return { S, k, from, look, open: open * (1 - near), fov: lerp(FOV, 58, dive), near };
}

// Props and the city; what would stand between the lens and the chain is not built.
const { props, tower } = makeWorld();
for (const p of props) world.add(p.thing);
const views = [];
for (let t = 1.5; t < hits[33]; t += 0.05) {
  const s = shot(t);
  views.push({
    a: s.from.clone().multiplyScalar(s.S),
    b: s.look.clone().multiplyScalar(s.S),
    S: s.S,
  });
}
const TOWER = { x: foot(29) + 60, z: -1.15 * height(29) };
const clear = (x, z, r, h) => {
  if (x + r > 0 && Math.abs(z) - r < (x + r) * 0.21) return false;
  if (Math.hypot(x - props.at(-1).x, z - props.at(-1).thing.position.z) < 40 + r) return false;
  for (const { a, b, S } of views) {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const off = Math.hypot(a.x + dx * u - x, a.z + dz * u - z);
    if (off < r + S * (0.25 + 0.7 * u) && h > lerp(a.y, 0, u) - S * 0.12) return false;
  }
  return !(Math.abs(x - TOWER.x) < 95 && Math.abs(z - TOWER.z) < 130);
};
tower.position.set(TOWER.x, 0, TOWER.z);
const city = makeCity(clear);
world.add(tower, city);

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
const puffs = [];
for (let i = 13; i < 44; i++)
  for (let n = 0; n < 12; n++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: soft,
        color: i < 34 ? '#8d8696' : '#93a4c8',
        transparent: true,
        depthWrite: false,
        rotation: hash(i, n) * 6,
      }),
    );
    s.visible = false;
    world.add(s);
    puffs.push({ s, i, n });
  }

// The cat waits behind the first domino.
const { cat, eyes, paw, arm } = makeCat();
const head = v(-0.112, 0, -0.1);
cat.position.copy(head);
cat.rotation.y = 38 * RAD;
world.add(cat, paw, arm);
const shoulder = head.clone().add(v(-0.022, 0.038, 0.012));

/** Where the paw is; negative times are the moment before the film starts again. */
function posePaw(t) {
  const at = v(-0.0026, 0.0125, -0.0036);
  at.y +=
    0.012 * (1 - smooth(-1.4, -0.2, t)) + 0.0006 * Math.sin(t * 9) * (1 - smooth(0.2, 0.4, t));
  at.y += 0.0035 * smooth(0.02, 0.32, t);
  at.lerp(v(-0.0006, 0.0056, -0.0024), smooth(0.34, 0.62, t));
  at.lerp(v(-0.024, 0.012, -0.026), smooth(0.78, 1.5, t));
  paw.position.copy(at);
  paw.rotation.set(
    lerp(0.15, 0.5, smooth(0.34, 0.6, t)) - 0.3 * smooth(0.02, 0.32, t),
    1.2,
    0,
    'YXZ',
  );
  const wrist = at.clone().add(v(0, 0.0012, -0.004).applyEuler(paw.rotation));
  arm.position.copy(wrist);
  arm.scale.set(1, 1, wrist.distanceTo(shoulder));
  arm.lookAt(wrist.clone().multiplyScalar(2).sub(shoulder).applyMatrix4(world.matrixWorld));
}

/** Low over the horizon behind the cat first, later at the end of the chain, where it really is. */
function hangMoon(s) {
  const far = v(MOON.far / s.S, MOON.radius / s.S, 0);
  const real = smooth(6, 7.6, Math.log10(s.S));
  const behind = s.k < 4.5;
  const [az, el] = behind ? [-131, 11] : [-63, 17];
  const seen = v(
    Math.cos(az * RAD) * Math.cos(el * RAD),
    Math.sin(el * RAD),
    Math.sin(az * RAD) * Math.cos(el * RAD),
  );
  const dir = seen.lerp(far.clone().normalize(), real).normalize();
  const away = lerp(Math.min(2e4, far.length()), far.length(), real);
  const wide = Math.exp(lerp(Math.log(0.062), Math.log(MOON.radius / MOON.far), real));
  // As if it were as far away as it is: the camera's own way does not move it.
  moon.position.copy(dir.multiplyScalar(away)).addScaledVector(s.look, 1 - real);
  moon.scale.setScalar(real === 1 ? MOON.radius / s.S : wide * away);
  moon.material.emissiveIntensity = lerp(1.15, 0.03, real);
}

function place(t) {
  // After the dark the film is back before its first picture.
  const now = t >= DARK ? t - SECONDS : t;
  const s = shot(now);
  world.scale.setScalar(1 / s.S);
  world.updateMatrixWorld(true);
  size.value = s.S;
  globe.value = EARTH / s.S;
  const L = Math.log10(s.S);
  space.value = smooth(3.9, 5.1, L);
  scene.fog.density = lerp(0.004, 0.022, smooth(0.01, 0.4, s.S)) * (1 - smooth(3.0, 4.3, L));
  sun.color.set('#cfdcff').lerp(new THREE.Color('#fff6ea'), space.value);
  sun.intensity = lerp(2.5, 3.6, space.value);
  dome.intensity = lerp(1.15, 0.28, space.value);
  warm.intensity = 0.55 * (1 - space.value);
  scene.environmentIntensity = lerp(1.1, 0.5, space.value);

  const a = angles(now);
  for (let i = 1; i <= COUNT; i++) {
    const m = dominoes[i - 1];
    m.rotation.z = -a[i];
    const h = height(i) / s.S;
    m.visible = h > 2e-4 && h < 3e3;
  }
  posePaw(now);
  cat.visible = paw.visible = arm.visible = s.S < 1.2;
  cat.children[1].rotation.x = 0.2 - 0.32 * smooth(0.7, 1.8, now);
  cat.children[1].position.y = 0.056 + 0.012 * smooth(0.7, 1.8, now) + 0.0007 * Math.sin(now * 3);
  cat.children[0].rotation.y = 0.05 * Math.sin(now * 11) * (1 - smooth(0.3, 0.5, now));
  for (const p of props) p.thing.visible = p.size / s.S > 0.004 && p.size / s.S < 900;
  city.visible = tower.visible = s.S < 6e4;
  clouds.visible = s.S > 60 && s.S < 1.5e6;
  strength.value = smooth(80, 400, s.S) * (1 - smooth(4e5, 1.4e6, s.S));
  // From the painted ground to the ball; for a moment both are there.
  const ball = smooth(5.5, 6.15, L);
  earth.all.visible = ball > 0;
  earth.all.scale.setScalar(globe.value * (ball < 1 ? 1.0004 : 1));
  earth.all.position.y = -globe.value;
  earth.globe.material.opacity = ball;
  earth.air.material.uniforms.strength.value = ball;
  ground.visible = ball < 1;
  hangMoon(s);

  for (const { s: puff, i, n } of puffs) {
    const d = now - hits[i];
    const long = 1.2;
    puff.visible = d > 0 && d < long;
    if (!puff.visible) continue;
    const h = height(i);
    const out = 1 - Math.exp(-d * 3.2);
    const side = (hash(i, n + 20) - 0.5) * 2;
    puff.position.set(
      foot(i) + (hash(i, n + 40) - 0.7) * h * 0.5 * out,
      h * (0.03 + 0.12 * out * hash(i, n + 60)),
      side * h * (0.27 + 0.26 * out),
    );
    puff.scale.setScalar(h * (0.12 + 0.45 * out * (0.6 + 0.6 * hash(i, n + 80))));
    puff.material.opacity = 0.4 * (1 - d / long) ** 1.5;
  }
  // The first pictures after the dark: out of the cat's own eye, back to the paw.
  if (t >= DARK) {
    const u = t - DARK;
    const eye = eyes[1].getWorldPosition(v());
    const out = v(0, 0, 1).applyQuaternion(eyes[1].getWorldQuaternion(new THREE.Quaternion()));
    const k = smooth(0.1, SECONDS - DARK, u) ** 1.25;
    const near = eye.clone().addScaledVector(out, 0.0113 / s.S + 0.55);
    const mid = eye.clone().addScaledVector(out, 9).lerp(s.from, 0.35);
    s.from = near
      .multiplyScalar((1 - k) ** 2)
      .addScaledVector(mid, 2 * k * (1 - k))
      .addScaledVector(s.from, k * k);
    s.look = eye.lerp(s.look, smooth(0.25, 1, k));
    s.open *= smooth(0.5, 1, k);
  }
  let shake = 0;
  for (let i = 6; i <= COUNT; i++) {
    const d = now - hits[i];
    if (d > 0 && d < 1.2) shake += (0.003 + 0.022 * Math.min(1, i / 40) ** 3) * Math.exp(-d * 7);
  }
  shake *= 1 - s.near;
  const wave = (n) => Math.sin(now * 61 + n * 2.1) + Math.sin(now * 97 + n * 4.7);
  s.from.add(v(wave(1), wave(2), wave(3)).multiplyScalar(shake * 0.5));
  s.look.add(v(wave(4), wave(5), wave(6)).multiplyScalar(shake * 0.35));
  return s;
}

// Many moments, lens points and light points are added up: motion blur, depth of field, soft shadows.
const single = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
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
  `varying vec2 v; uniform sampler2D map; uniform float dark;
  vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){ vec3 c=texture2D(map,v).rgb, glow=vec3(0.); float all=0.;
    for(int i=0;i<44;i++){ float a=float(i)*2.39996, r=sqrt(float(i)+.5)*.008; vec3 s=texture2D(map,v+vec2(cos(a)*1.78,sin(a))*r).rgb; float w=exp(-float(i)*.05); glow+=max(s-.8,0.)*w; all+=w; }
    c+=glow/all*.7; c*=dark; c=film(c); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.16);
    vec2 q=v-.5; c*=1.-dot(q,q)*.42;
    c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`,
  { map: { value: sum.texture }, dark: { value: 1 } },
);
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');

const frac = (x) => x - Math.floor(x);
function picture(t) {
  const t0 = Math.min(t, SECONDS - 1e-4);
  const first = place(t0);
  const n = first.open > 0.05 ? 44 : first.open > 0.02 || first.near > 0.5 ? 32 : 18;
  renderer.setRenderTarget(sum);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  add.uniforms.part.value = 1 / n;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [0.7548777, 0.5698403, 0.8191725, 0.6710436].map((x, j) =>
      frac(0.5 + x * (i + 1) + j * 0.13),
    );
    let at = t0 + ((i / n) * 0.5) / 60;
    if (at >= SECONDS) at -= SECONDS;
    const s = place(at);
    const lens = v().subVectors(s.look, s.from).normalize();
    const right = v()
      .crossVectors(lens, v(0, 1, 0))
      .normalize();
    const up = v().crossVectors(right, lens);
    const r = Math.sqrt((i + 0.5) / n) * s.open;
    const turn = i * 2.39996;
    camera.position
      .copy(s.from)
      .addScaledVector(right, Math.cos(turn) * r)
      .addScaledVector(up, Math.sin(turn) * r);
    camera.fov = s.fov;
    camera.setViewOffset(W, H, a - 0.5, b - 0.5, W, H);
    camera.lookAt(s.look);
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    ground.position.set(s.look.x, 0, 0);
    clouds.position.set(s.look.x, 0, 0);
    // The light is a small disc, the sky a whole dome; each round lights from another point of them.
    const middle = v(s.look.x, 0.8, 0).lerp(s.look, s.near);
    const reach = lerp(9, 26, smooth(0.05, 0.3, s.open)) * (1 - s.near) + 0.9 * s.near;
    // Beside the Moon the light comes from behind the camera, until the domino takes it away.
    const ray = SUN.clone()
      .lerp(v(0.72, 0.16, 0.66), smooth(0, 0.6, s.near))
      .add(v(c - 0.5, d - 0.5, a - 0.5).multiplyScalar(0.05))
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
      light.target.position.copy(middle);
      light.position.copy(middle).addScaledVector(dir, 60);
      const q = light.shadow.camera;
      if (q.right !== reach) {
        q.left = q.bottom = -reach;
        q.right = q.top = reach;
        q.near = 1;
        q.far = 130;
        q.updateProjectionMatrix();
      }
    }
    renderer.setRenderTarget(single);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(sum);
    renderer.render(add.s, flat);
  }
  show.uniforms.dark.value =
    t0 < DARK ? 1 - smooth(DARK - 0.12, DARK - 0.01, t0) : smooth(DARK + 0.06, DARK + 0.35, t0);
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(show.s, flat);
  g.globalAlpha = 1;
  g.drawImage(renderer.domElement, 0, 0);
  words(t0);
  pointer(first);
}

/** One line that never leaves the picture. */
function line(text, x, y, big, colour, { alpha = 1, scale = 1, box } = {}) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  g.font = `900 ${big}px "Arial Black", Arial`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const wide = g.measureText(text).width + (box ? 70 : 30);
  const fit = Math.min(scale, 1000 / wide);
  g.translate(Math.min(1080 - 40 - (wide * fit) / 2, Math.max(40 + (wide * fit) / 2, x)), y);
  g.scale(fit, fit);
  if (box) {
    g.fillStyle = box;
    g.beginPath();
    g.roundRect(-wide / 2, -big * 0.78, wide, big * 1.56, 22);
    g.fill();
  } else {
    g.shadowColor = 'rgba(0,0,0,.5)';
    g.shadowBlur = 24;
    g.lineWidth = big * 0.17;
    g.strokeStyle = '#0c1024';
    g.strokeText(text, 0, 0);
    g.shadowBlur = 0;
  }
  g.fillStyle = colour;
  g.fillText(text, 0, 0);
  g.restore();
}

/** The Moon is a speck beside dominoes of this size: a ring shows where it is. */
function pointer({ k, near }) {
  const alpha = smooth(56.6, 57.4, k) * (1 - smooth(0.25, 0.6, near));
  const at = moon.position.clone().project(camera);
  if (alpha <= 0 || at.z > 1) return;
  const y = ((1 - at.y) / 2) * H;
  // Still outside the picture: the arrow points the way.
  if (at.x > 0.93) return line('MOON ▶', W, Math.min(1500, y), 46, '#ffd23c', { alpha });
  const x = ((at.x + 1) / 2) * W;
  g.save();
  g.globalAlpha = alpha;
  g.strokeStyle = '#ffd23c';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(x, y, 36, 0, 7);
  g.stroke();
  g.restore();
  line('MOON', x, y + 82, 46, '#ffd23c', { alpha });
}

function words(t) {
  if (t > DARK - 0.1 && t < DARK + 0.9) return;
  const now = t >= DARK ? t - SECONDS : t;
  const hook = smooth(-1.1, -0.8, now) * (1 - smooth(1.0, 1.25, now));
  line('HOW MANY DOMINOES', 540, 250, 84, '#fff', { alpha: hook });
  line('TO THE MOON?', 540, 356, 112, '#ffd23c', { alpha: hook });
  const seen = smooth(1.15, 1.4, now);
  if (!seen) return;
  let i = 1;
  while (i < COUNT && now >= hits[i + 1]) i++;
  const d = now - hits[i];
  const pop = 1 + 0.13 * Math.exp(-d * 12);
  line(`${i}`, 540, 262, 190, '#ffd23c', { alpha: seen, scale: pop });
  line(label(i), 540, 402, 84, '#fff', { alpha: seen });
  const mark = MARKS.findLast((m) => now >= hits[m.i]);
  if (mark) {
    const next = MARKS[MARKS.indexOf(mark) + 1];
    const end = Math.min(hits[mark.i] + 1.7, next ? hits[next.i] - 0.05 : Infinity);
    const u = now - hits[mark.i];
    line(mark.text, 540, 512, 50, '#0c1024', {
      alpha: during(0, 0.06, end - hits[mark.i] - 0.12, end - hits[mark.i], u),
      scale: 1 + 0.12 * Math.exp(-u * 10),
      box: '#fff',
    });
  }
  const hang = now - hits[STUBBORN];
  line('NOT ENOUGH', 540, 512, 62, '#fff', {
    alpha: during(0.35, 0.45, 1.75, 1.9, hang),
    box: '#e2352f',
  });
}

window.seconds = SECONDS;
// Every picture is many pictures: it takes a while.
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(0.3);
recorder(canvas, picture);
window.ready = true;
