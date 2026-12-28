import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { recorder } from '/race/encode.js';
import { makeCat } from './cat.js';
import { hash, inTheWay, makeCity, makeWorld } from './city.js';
import {
  angles,
  COUNT,
  DARK,
  focus,
  foot,
  GROW,
  height,
  hits,
  label,
  SECONDS,
  STUBBORN,
  smooth,
  THICK,
  TOWER,
  towerAngle,
  WIDE,
} from './model.mjs';

const [W, H] = [1080, 1920];
const FOV = 38;
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
const lerp = (a, b, k) => a + (b - a) * k;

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
const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.02, 1e5);
// Everything is measured in heights of the domino in view: the chain looks the same at every size.
const world = new THREE.Group();
scene.add(world);

const HAZE = new THREE.Color('#ecd2b4');
scene.fog = new THREE.FogExp2(HAZE, 0.034);
const SUN = v(-0.62, 0.5, 0.6).normalize();
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(5e4, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { sun: { value: SUN }, haze: { value: HAZE } },
    vertexShader:
      'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, haze;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.42,.62,.86), smoothstep(.0,.22,y)); c=mix(c, vec3(.1,.3,.68), smoothstep(.16,.8,y));
        float s=max(dot(e,sun),0.); c+=vec3(1.,.62,.3)*(pow(s,8.)*.28+pow(s,160.)*1.4);
        float cl=smoothstep(.5,.78,fbm(e.xz/(y+.16)*1.5+3.))*smoothstep(.03,.2,y);
        c=mix(c, vec3(1.1,.94,.82), cl*.75); gl_FragColor=vec4(c,1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
{
  const only = new THREE.Scene();
  only.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(only, 0, 0.1, 1e5).texture;
  scene.environmentIntensity = 0.42;
}
scene.add(sky);
const sun = new THREE.DirectionalLight('#ffe2b8', 3.4);
const dome = new THREE.DirectionalLight('#b9d2ff', 1.1);
for (const [light, size] of [
  [sun, 4096],
  [dome, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.012;
  scene.add(light, light.target);
}

// Ground: deck, garden path, square, streets. Rings that get wider keep it exact close to the lens.
const size = { value: 1 };
{
  const rings = 54;
  const around = 72;
  const at = [];
  const index = [];
  for (let i = 0; i <= rings; i++) {
    const r = i === 0 ? 0 : 0.4 * 1.26 ** i;
    for (let j = 0; j <= around; j++)
      at.push(
        Math.cos((j / around) * Math.PI * 2) * r,
        0,
        Math.sin((j / around) * Math.PI * 2) * r,
      );
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < around; j++) {
      const a = i * (around + 1) + j;
      index.push(a, a + 1, a + around + 1, a + 1, a + around + 2, a + around + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      at.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(index);
  const material = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.7 });
  material.onBeforeCompile = (s) => {
    s.uniforms.size = size;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vG;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvG = (modelMatrix*vec4(position,1.)).xz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vG; uniform float size; float shiny;
        float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
        float fine(vec2 p){ vec2 w=fwidth(p); return mix(n2(p), .5, clamp(max(w.x,w.y)*1.2-.2,0.,1.)); }
        float line(float x, float half_){ float w=fwidth(x); return (1.-smoothstep(half_-w,half_+w,abs(x)))*clamp(1.6-w*2.,0.,1.); }
        vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { vec2 p = vG*size; shiny=.75; vec3 c;
          float lane = max(.9, p.x*.21+1.4);
          float deck = step(abs(p.y),1.5)*step(-1.4,p.x)*step(p.x,1.75);
          float grass = fine(p*3.)*.5+fine(p*17.)*.3+fine(p*90.)*.4;
          vec3 green = lin(mix(vec3(.30,.44,.16),vec3(.56,.66,.27),grass));
          if (deck>.5) {
            float k=p.y/.13+.45, id=floor(k), g=line(abs(fract(k)-.5)-.5,.022);
            float grain=fine(vec2(p.x*9.+id*7.3,p.y*160.))*.45+fine(vec2(p.x*42.+id*3.1,p.y*900.))*.35+fine(vec2(p.x*260.,p.y*4200.))*.3;
            float ringy=.5+.5*sin((p.y*230.+fine(vec2(p.x*5.+id*13.,p.y*24.))*9.));
            c=mix(vec3(.44,.23,.10),vec3(.82,.52,.27),clamp(grain*.8+ringy*.22,0.,1.))*(.86+.24*h2(vec2(id,3.)));
            c=lin(c)*(1.-.85*g); shiny=.42+.25*grain;
          } else if (p.x<14.) {
            vec2 k=p/vec2(.9,.6); k.x+=.5*mod(floor(k.y),2.); vec2 f=abs(fract(k)-.5)-.5;
            float g=max(line(f.x,.014),line(f.y,.02));
            vec3 stone=lin(vec3(.80,.73,.63)*(.86+.2*h2(floor(k))+.12*fine(p*14.)-.05))*(1.-.6*g);
            c=mix(green,stone,step(abs(p.y),lane)*step(1.75,p.x));
          } else {
            bool near=p.x<400.&&abs(p.y)<450.; float step_=near?34.:74., from=near?70.:380.;
            vec2 q=vec2((p.x-from)/step_, p.y/step_), f=abs(fract(q+.5)-.5);
            float road=step(.40,max(f.x,f.y));
            vec2 e=abs(f-.5)*step_;
            float dash=max(line(e.x,.35)*step(.5,fract(p.y/9.)),line(e.y,.35)*step(.5,fract(p.x/9.)));
            vec3 walk=lin(vec3(.72,.68,.61)*(.9+.16*fine(p*.4)));
            vec3 street=lin(vec3(.36,.36,.39)*(.9+.2*fine(p*.8)))+dash*.4;
            c=mix(walk,street,road); c=mix(c,lin(vec3(.50,.55,.42)),smoothstep(2400.,3300.,length(p))); if(p.x<66.&&abs(p.y)<450.) c=green;
            // The square along the chain, its slabs grow with it.
            float s=pow(2.,floor(log2(max(p.x,1.)*.16))); vec2 k=p/s, g=abs(fract(k)-.5)-.5;
            float j=max(line(g.x,.012),line(g.y,.012));
            vec3 slab=lin(vec3(.86,.78,.66)*(.9+.14*h2(floor(k))+.08*fine(p*7./s)))*(1.-.45*j);
            c=mix(c,slab,smoothstep(.0,.02,(lane-abs(p.y))/lane)); shiny=.62;
          }
          diffuseColor.rgb=c; }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = shiny;');
  };
  const ground = new THREE.Mesh(g, material);
  ground.receiveShadow = true;
  ground.frustumCulled = false;
  scene.add(ground);
  window.ground = ground;
}

// Dominoes.
function pips(top, bottom, bump) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = bump ? '#fff' : '#fff8ea';
  g.fillRect(0, 0, 512, 1024);
  const spots = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  g.fillStyle = bump ? '#000' : '#16161a';
  g.fillRect(56, 502, 400, 20);
  [top, bottom].forEach((n, half) => {
    for (const s of spots[n]) {
      const [x, y] = [256 + ((s % 3) - 1) * 138, 256 + half * 512 + (Math.floor(s / 3) - 1) * 138];
      if (bump) {
        const r = g.createRadialGradient(x, y, 10, x, y, 56);
        r.addColorStop(0, '#000');
        r.addColorStop(0.75, '#333');
        r.addColorStop(1, '#fff');
        g.fillStyle = r;
      }
      g.beginPath();
      g.arc(x, y, bump ? 56 : 50, 0, 7);
      g.fill();
    }
  });
  const t = new THREE.CanvasTexture(c);
  if (!bump) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
const slab = new RoundedBoxGeometry(THICK, 1, WIDE, 5, 0.026).translate(-THICK / 2, 0.5, 0);
const ivory = { roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.12 };
const plain = new THREE.MeshPhysicalMaterial({ color: '#fff3dc', ...ivory });
const dominoes = [];
for (let i = 1; i <= COUNT; i++) {
  const n = [1 + Math.floor(hash(i, 2) * 6), 1 + Math.floor(hash(i, 8) * 6)];
  const face = new THREE.MeshPhysicalMaterial({
    map: pips(...n),
    bumpMap: pips(...n, true),
    bumpScale: 3,
    ...ivory,
  });
  const m = new THREE.Mesh(slab, [face, face, plain, plain, plain, plain]);
  m.castShadow = m.receiveShadow = true;
  m.position.x = foot(i);
  m.scale.setScalar(height(i));
  world.add(m);
  dominoes.push(m);
}

// The camera, in heights of the domino in view: [domino, around, up, away, look x, look y, lens opening].
const PATH = [
  [1, 40, 5, 14, 1.55, 3.3, 0.3],
  [2.2, 50, 9, 12, 1.65, 2.3, 0.2],
  [4.5, 78, 14, 8, 1.75, 1.3, 0.08],
  [7.5, 104, 20, 6.6, 1.85, 1.1, 0.04],
  [10.5, 127, 7, 5.9, 1.95, 1.15, 0.03],
  [13, 108, 21, 6.6, 1.9, 1.05, 0.026],
  [16, 126, 5, 5.8, 1.95, 1.2, 0.02],
  [18.5, 98, 11, 6.0, 1.85, 1.05, 0.014],
  [21.5, 122, 21, 6.7, 1.95, 1.05, 0.012],
  [24.5, 118, 4, 5.5, 1.9, 1.2, 0.01],
  [27, 101, 5, 4.7, 1.8, 0.95, 0.008],
  [28.2, 74, 5, 5.0, 1.85, 0.9, 0.006],
  [29, 38, 5, 4.6, 1.8, 0.75, 0.004],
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
  from.y = Math.max(from.y, 0.12);
  // Under the last one: the camera waits where it will land.
  const under = smooth(hits[COUNT] - 0.55, hits[COUNT] + 1.05, t);
  from.lerp(v(2.98, 0.07, 0.1), under);
  look.lerp(v(1.9, 0.62, -0.03), under);
  return { S: height(1) * GROW ** (k - 1), from, look, open, fov: lerp(FOV, 74, under) };
}

// Props and the city; what would stand between the lens and the chain is not built.
const { props, tower } = makeWorld();
for (const p of props) world.add(p.thing);
const views = [];
for (let t = 2; t < DARK; t += 0.06) {
  const s = shot(t);
  views.push({
    a: s.from.clone().multiplyScalar(s.S),
    b: s.look.clone().multiplyScalar(s.S),
    S: s.S,
  });
}
const clear = (x, z, r, h) => {
  if (inTheWay(x, z, r)) return false;
  if (Math.hypot(x - props.at(-1).x, z - props.at(-1).thing.position.z) < 40 + r) return false;
  for (const { a, b, S } of views) {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const off = Math.hypot(a.x + dx * u - x, a.z + dz * u - z);
    if (off < r + S * (0.25 + 0.7 * u) && h > lerp(a.y, 0, u) - S * 0.12) return false;
  }
  return !(Math.abs(x - towerX) < 95 && Math.abs(z - towerZ) < 130);
};
const last = height(COUNT);
const towerX = foot(COUNT) + TOWER.front * last;
const towerZ = -0.1 * last;
const pivot = new THREE.Group();
tower.position.set(-29, 0, 0);
pivot.add(tower);
pivot.position.set(towerX, 0, towerZ);
world.add(pivot);
world.add(makeCity(clear));

// Birds that sat on the church, and dust.
const birds = new THREE.InstancedMesh(
  new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 0, 0.35, 0, 0, -0.35, 1, 0.0, -0.1, 0, 0, 0.35, -1, 0.0, -0.1, 0, 0, -0.35],
      3,
    ),
  ),
  new THREE.MeshBasicMaterial({ color: '#2a2c33', side: THREE.DoubleSide }),
  60,
);
birds.frustumCulled = false;
world.add(birds);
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
for (let i = 13; i <= COUNT; i++)
  for (let n = 0; n < 14; n++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: soft,
        color: '#f2dfc2',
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
const facing = 38 * RAD;
const head = v(-0.112, 0, -0.1);
cat.position.copy(head);
cat.rotation.y = facing;
world.add(cat, paw, arm);
const shoulder = head.clone().add(v(-0.022, 0.038, 0.012));

/** Where the paw is; negative times are the moment before the film starts again. */
function posePaw(t) {
  const hover = v(-0.0026, 0.0125, -0.0036);
  const push = v(-0.0006, 0.0056, -0.0024);
  const after = v(-0.024, 0.012, -0.026);
  const at = hover.clone();
  at.y +=
    0.012 * (1 - smooth(-1.4, -0.2, t)) + 0.0006 * Math.sin(t * 9) * (1 - smooth(0.2, 0.4, t));
  at.y += 0.0035 * smooth(0.02, 0.32, t);
  at.lerp(push, smooth(0.34, 0.62, t));
  at.lerp(after, smooth(0.78, 1.5, t));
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

function place(t) {
  // After the dark the film is back before its first picture.
  const now = t >= DARK ? t - SECONDS : t;
  const s = shot(now);
  world.scale.setScalar(1 / s.S);
  world.updateMatrixWorld(true);
  size.value = s.S;
  // The bigger the picture, the more air lies in it.
  scene.fog.density = lerp(0.006, 0.03, smooth(0.01, 0.4, s.S));
  const a = angles(now);
  for (let i = 1; i <= COUNT; i++) dominoes[i - 1].rotation.z = -a[i];
  pivot.rotation.z = -towerAngle(Math.max(0, now));
  posePaw(now);
  const small = s.S < 1.2;
  cat.visible = paw.visible = arm.visible = small;
  cat.children[1].rotation.x = 0.2 - 0.32 * smooth(0.7, 1.8, now);
  cat.children[1].position.y = 0.056 + 0.012 * smooth(0.7, 1.8, now) + 0.0007 * Math.sin(now * 3);
  cat.children[0].rotation.y = 0.05 * Math.sin(now * 11) * (1 - smooth(0.3, 0.5, now));
  for (const p of props) {
    const d = now - (hits[p.i + 1] ?? 0);
    p.thing.position.y = d > 0 && d < 0.34 ? Math.sin((d / 0.34) * Math.PI) * p.size * 0.045 : 0;
    p.thing.rotation.z = d > 0 ? Math.sin(d * 24) * Math.exp(-d * 6) * 0.05 : 0;
    p.thing.visible = p.size / s.S > 0.004 && p.size / s.S < 900;
  }
  const flight = now - hits[21];
  birds.visible = flight > 0 && flight < 7;
  if (birds.visible) {
    const m = new THREE.Matrix4();
    for (let i = 0; i < birds.count; i++) {
      const away = flight * (9 + 7 * hash(i, 4));
      const dir = hash(i, 5) * 2.4 - 0.5;
      const wing = Math.sin(flight * (17 + 5 * hash(i, 6)) + i);
      m.compose(
        v(
          foot(21) + 14 + hash(i, 1) * 26 + Math.cos(dir) * away,
          9 + hash(i, 2) * 14 + away * (0.5 + 0.5 * hash(i, 7)),
          -16 - hash(i, 3) * 14 - Math.sin(dir) * away * 0.6,
        ),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 * wing, dir, 0)),
        v(1.5, 1.5 + wing, 1.5),
      );
      birds.setMatrixAt(i, m);
    }
    birds.instanceMatrix.needsUpdate = true;
  }
  for (const { s: puff, i, n } of puffs) {
    const d = now - hits[i];
    const long = 1.5;
    puff.visible = d > 0 && d < long;
    if (!puff.visible) continue;
    const h = height(i);
    const out = 1 - Math.exp(-d * 3.2);
    const side = (hash(i, n + 20) - 0.5) * 2;
    const low = n < 10;
    puff.position.set(
      foot(i) - THICK * h * (low ? 0.4 : 1.05) + (hash(i, n + 40) - 0.6) * h * 0.5 * out,
      low ? h * (0.03 + 0.12 * out * hash(i, n + 60)) : h * (0.58 - 0.12 * d),
      side * h * (0.27 + 0.26 * out),
    );
    puff.scale.setScalar(h * (0.12 + 0.5 * out * (0.6 + 0.6 * hash(i, n + 80))));
    puff.material.opacity = 0.62 * (1 - d / long) ** 1.5;
  }
  // The first pictures after the dark: out of the cat's own eye, back to the paw.
  if (t >= DARK) {
    const u = t - DARK;
    const eye = eyes[1].getWorldPosition(v());
    const out = v(0, 0, 1).applyQuaternion(eyes[1].getWorldQuaternion(new THREE.Quaternion()));
    const k = smooth(0.1, SECONDS - DARK, u) ** 1.25;
    const near = eye.clone().addScaledVector(out, 0.0113 / s.S + 0.55);
    const far = eye.clone().addScaledVector(out, 9);
    const mid = far.lerp(s.from, 0.35);
    const way = near
      .clone()
      .multiplyScalar((1 - k) ** 2)
      .addScaledVector(mid, 2 * k * (1 - k))
      .addScaledVector(s.from, k * k);
    s.look = eye.lerp(s.look, smooth(0.25, 1, k));
    s.from = way;
    s.open *= smooth(0.5, 1, k);
  }
  let shake = 0;
  for (let i = 6; i <= COUNT; i++) {
    const d = now - hits[i];
    if (d > 0 && d < 1.2) shake += (0.004 + 0.03 * (i / COUNT) ** 3) * Math.exp(-d * 6);
  }
  if (now > hits[COUNT] + 1.2) shake += 0.012;
  const wave = (n) => Math.sin(now * 61 + n * 2.1) + Math.sin(now * 97 + n * 4.7);
  s.from.add(v(wave(1), wave(2), wave(3)).multiplyScalar(shake * 0.5));
  s.look.add(v(wave(4), wave(5), wave(6)).multiplyScalar(shake * 0.35));
  return s;
}

// Many moments, lens points and light points are added up: motion blur, depth of field, soft shadows.
const float = { type: THREE.HalfFloatType, depthBuffer: true };
const single = new THREE.WebGLRenderTarget(W, H, float);
const sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const vertexShader = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fragmentShader, uniforms, more = {}) => {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    ...more,
  });
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return { s, uniforms };
};
const add = pass(
  'varying vec2 v; uniform sampler2D map; uniform float part; void main(){ gl_FragColor=vec4(min(texture2D(map,v).rgb,vec3(6.))*part,1.); }',
  { map: { value: single.texture }, part: { value: 1 } },
  { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
);
const show = pass(
  `varying vec2 v; uniform sampler2D map; uniform float dark;
  vec3 film(vec3 x){ x*=.86; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){ vec3 c=texture2D(map,v).rgb, glow=vec3(0.); float all=0.;
    for(int i=0;i<40;i++){ float a=float(i)*2.39996, r=sqrt(float(i)+.5)*.0075; vec3 s=texture2D(map,v+vec2(cos(a)*1.78,sin(a))*r).rgb; float w=exp(-float(i)*.05); glow+=max(s-1.,0.)*w; all+=w; }
    c+=glow/all*.5; c*=dark; c=film(c); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.14);
    vec2 q=v-.5; c*=1.-dot(q,q)*.38;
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
  const opening = place(t0).open;
  const n = opening > 0.05 ? 44 : opening > 0.02 || t0 > hits[COUNT] + 0.7 ? 32 : 18;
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
    sky.position.set(0, 0, 0);
    window.ground.position.set(s.look.x, 0, 0);
    // The sun is a small disc, the sky a whole dome; each round lights from another point of them.
    const middle = v(s.look.x, 0.8, 0);
    const reach = lerp(9, 26, smooth(0.05, 0.3, s.open));
    const ray = SUN.clone()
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
  const night =
    t0 < DARK ? 1 - smooth(DARK - 0.16, DARK - 0.02, t0) : smooth(DARK + 0.04, DARK + 0.3, t0);
  show.uniforms.dark.value = night;
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(show.s, flat);
  g.globalAlpha = 1;
  g.drawImage(renderer.domElement, 0, 0);
  number(t0);
}

function number(t) {
  const alpha = t < DARK - 0.12 || t > SECONDS - 0.05 ? 1 : 0;
  if (alpha <= 0) return;
  const now = t >= DARK ? 0 : t;
  let i = 1;
  while (i < COUNT && now >= hits[i + 1]) i++;
  const d = now - hits[i];
  const pop = i > 1 && d >= 0 ? 1 + 0.16 * Math.exp(-d * 11) : 1;
  g.save();
  g.globalAlpha = alpha;
  // First it stands beside the tiny domino, then it goes up, out of the way of the cat's eyes.
  const up = smooth(0.7, 1.15, now);
  const big = lerp(0.62, 1, up) * pop;
  g.translate(lerp(212, W / 2, up), lerp(1250, 250, up));
  g.scale(big, big);
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,.45)';
  g.shadowBlur = 24;
  g.font = '900 140px "Arial Black", Arial';
  g.lineWidth = 22;
  g.strokeStyle = '#1b1420';
  g.strokeText(label(i), 0, 0);
  g.shadowBlur = 0;
  g.fillStyle = i === STUBBORN && d > 0.4 && d < 1.3 ? '#ffd23c' : '#fff';
  g.fillText(label(i), 0, 0);
  g.font = '900 56px "Arial Black", Arial';
  g.lineWidth = 13;
  g.strokeText(`${i} / ${COUNT}`, 0, 84);
  g.fillStyle = '#ffd23c';
  g.fillText(`${i} / ${COUNT}`, 0, 84);
  g.restore();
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
