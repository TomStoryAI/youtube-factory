// Three.js: a glass drop of light, a mirror of water, and a tree that lives inside the drop.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as glsl from './shaders.js';
import { LOOP, TAU, backOut, clamp, mix, quintic, seeded, smooth, track } from './util.js';

const HEART = 2.4;            // where the tree folds into the drop
const TOP = 3.3;              // highest point of the drop
const APEX = 9.75;            // reached a little before the loop closes, so second 0 is already falling
const G = (2 * TOP) / 1.25 ** 2;
const LEAVE = 8.2;

const dropY = (t) => {
  if (t < 2) return TOP - (G / 2) * (t + LOOP - APEX) ** 2;
  if (t > APEX) return TOP - (G / 2) * (t - APEX) ** 2;
  return quintic(HEART, TOP, -G, APEX - LEAVE, t - LEAVE);
};
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** Rings of the splash turned to land: radius, half width, height, gaps. */
const RINGS = [
  { r: 0, w: 1.55, h: 0.55, gap: 0, birth: 2.05 },
  { r: 2.75, w: 0.46, h: 0.36, gap: 2, phase: 0.6, birth: 2.5 },
  { r: 4.35, w: 0.5, h: 0.42, gap: 3, phase: 2.1, birth: 2.9 },
];
function land(x, z) {
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);
  let best = -1;
  let ring = 0;
  RINGS.forEach((k, i) => {
    const w = k.w * (k.gap ? 0.15 + 1.0 * smooth(-0.75, 0.1, Math.sin(k.gap * a + k.phase) + 0.25 * Math.sin(5 * a)) : 1 + 0.08 * Math.sin(3 * a + 1) + 0.05 * Math.sin(7 * a));
    const d = Math.abs(r - k.r - (i ? 0.13 * Math.sin(3 * a + i * 2) : 0)) / w;
    const y = k.h * (w / k.w) * (1.25 - 1.45 * d ** 2.4) - 0.12;
    if (y > best) { best = y; ring = i; }
  });
  const bump = 0.05 * Math.sin(x * 5.1 + 1) * Math.sin(z * 4.7) + 0.02 * Math.sin(x * 13 + z * 9);
  return { y: Math.max(best, -0.8) + bump * smooth(-0.1, 0.2, best), ring };
}

function makeTree(rand) {
  const parts = [];
  const tips = [];
  const grow = (from, dir, length, r0, r1, depth, start, off) => {
    const side = v3(rand() - 0.5, rand() * 0.2, rand() - 0.5).multiplyScalar(length * 0.42);
    const end = from.clone().addScaledVector(dir, length).add(v3(0, length * 0.16, 0));
    const curve = new THREE.QuadraticBezierCurve3(from, from.clone().addScaledVector(dir, length * 0.5).add(side), end);
    tube(curve, length, r0, r1, start, false, off);
    if (depth >= 1) for (const s of depth === 1 ? [0.75] : [0.55, 1]) tips.push({ p: curve.getPoint(s), d: start + length * s });
    if (depth === 3) return;
    const kids = depth === 0 ? 3 : 3;
    const turn = rand() * TAU;
    const along = curve.getTangent(1);
    const u = v3(0, 1, 0).cross(along).normalize();
    const w = along.clone().cross(u);
    for (let i = 0; i < kids; i++) {
      const a = turn + (i / kids) * TAU + (rand() - 0.5) * 0.7;
      const open = 0.62 + rand() * 0.25;
      const d = along.clone().addScaledVector(u, Math.cos(a) * open).addScaledVector(w, Math.sin(a) * open);
      d.y += 0.1; d.normalize();
      const s = i === 0 ? 1 : 0.72 + rand() * 0.22;
      grow(curve.getPoint(s), d, length * (0.62 + rand() * 0.14), mix(r0, r1, s) * 0.85, r1 * 0.42, depth + 1, start + length * s, off);
    }
  };
  const tube = (curve, length, r0, r1, start, trunk, off = 0) => {
    const long = Math.ceil(length * 14);
    const round = trunk ? 20 : 9;
    const g = new THREE.TubeGeometry(curve, long, 1, round, false);
    const pos = g.attributes.position;
    const n = g.attributes.normal;
    const center = new Float32Array(pos.count * 3);
    const dist = new Float32Array(pos.count * 2);
    const c = v3();
    for (let i = 0; i <= long; i++) {
      const s = i / long;
      curve.getPointAt(s, c);
      for (let j = 0; j <= round; j++) {
        const k = i * (round + 1) + j;
        const a = (j / round) * TAU;
        let r = mix(r0, r1, s ** 0.8);
        if (trunk) r *= (1 + 0.9 * Math.exp(-s * 9)) * (1 + 0.13 * Math.sin(a * 5 + s * 9) + 0.06 * Math.sin(a * 9 - s * 14));
        pos.setXYZ(k, c.x + n.getX(k) * r, c.y + n.getY(k) * r, c.z + n.getZ(k) * r);
        c.toArray(center, k * 3);
        dist[k * 2] = start + length * s;
        dist[k * 2 + 1] = trunk ? Math.abs(HEART - c.y) : start + length * s - off;
      }
    }
    g.setAttribute('aCenter', new THREE.BufferAttribute(center, 3));
    g.setAttribute('aDist', new THREE.BufferAttribute(dist, 2));
    parts.push(g);
  };
  const trunk = new THREE.CatmullRomCurve3([v3(0.1, 0.1, 0), v3(-0.2, 0.9, 0.1), v3(0.16, 1.8, -0.06), v3(0, HEART, 0), v3(-0.1, 3.5, 0.05)]);
  tube(trunk, 3.5, 0.29, 0.13, 0, true);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + 0.4;
    const s = [0.6, 0.68, 0.76, 0.86, 0.94, 1][i];
    const up = [0.32, 0.4, 0.55, 0.8, 1.2, 2.6][i];
    const p = trunk.getPointAt(s);
    grow(p, v3(Math.cos(a), up, Math.sin(a)).normalize(), [1.5, 1.42, 1.36, 1.3, 1.25, 1.25][i], 0.125, 0.06, 0, p.y, p.y - Math.abs(HEART - p.y));
  }
  return { geometry: mergeGeometries(parts), tips };
}

export async function setup({ width, height }) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  document.body.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const rand = seeded(20);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 400);
  const uniforms = {
    uT: { value: 0 }, uSway: { value: 1 }, uDrop: { value: v3() }, uGrow: { value: 0 }, uFold: { value: 9 },
    uWorld: { value: 0 }, uHorizon: { value: new THREE.Color() }, uLight: { value: v3() }, uLightColor: { value: new THREE.Color() },
    uMoon: { value: v3() }, uMoonOn: { value: 0 }, uStars: { value: 1 },
  };

  /** Lets a standard material (and its shadow) use one of our `place` functions. */
  const alive = (material, code, fragment = '') => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${glsl.common}\n${code}`)
        .replace('#include <beginnormal_vertex>', 'vec3 placed_, objectNormal; place(position, normal, placed_, objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed, turned_; place(position, normal, transformed, turned_);' + (code === glsl.grass ? ' vColor.rgb *= mix(0.07, 0.62, position.y);' : ''));
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vSap;')
        .replace('#include <emissivemap_fragment>', fragment)
        // Leaves have soft normals of their own: do not turn them on the back side.
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif')
        .replace('#include <opaque_fragment>', 'outgoingLight /= max(1.0, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b))/1.7);\n#include <opaque_fragment>');
      if (!code.includes('vSap')) shader.fragmentShader = shader.fragmentShader.replace('varying float vSap;', '');
    };
    material.customProgramCacheKey = () => code + fragment;
    return material;
  };
  const add = (geometry, material, code, fragment, shadow = true) => {
    const mesh = new THREE.Mesh(geometry, alive(material, code, fragment));
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    if (shadow) mesh.customDepthMaterial = alive(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), code);
    scene.add(mesh);
    return mesh;
  };
  const instanced = (base, count, attributes) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    for (const name of ['position', 'normal']) g.setAttribute(name, base.attributes[name]);
    for (const [name, [data, size]] of Object.entries(attributes)) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(data), size));
    g.instanceCount = count;
    return g;
  };

  // --- Light -------------------------------------------------------------------------------
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(new THREE.SphereGeometry(50), new THREE.MeshBasicMaterial({ color: 0x07131f, side: THREE.BackSide })));
  for (const [x, y, z, w, h, color, power] of [[-14, 12, 6, 5, 16, 0x9fd4ff, 9], [15, 7, 3, 3, 14, 0xffc890, 6], [0, 22, -4, 16, 5, 0x88aaff, 5], [3, 3, -20, 22, 3, 0x9a6cff, 2.5]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.02).texture;
  const moonlight = new THREE.DirectionalLight(0xa9c4ff, 1);
  moonlight.position.set(-6, 11, -5);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(2048, 2048);
  Object.assign(moonlight.shadow.camera, { left: -6.5, right: 6.5, top: 7.5, bottom: -6, near: 1, far: 30 });
  moonlight.shadow.bias = -0.0008;
  moonlight.shadow.normalBias = 0.03;
  moonlight.shadow.radius = 3;
  const front = new THREE.DirectionalLight(0xffb9a0, 1);
  const heart = new THREE.PointLight(0xffa04a, 10, 0, 1.7);
  scene.add(moonlight, front, front.target, heart);

  // --- Sky, moon, water --------------------------------------------------------------------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fragmentShader: glsl.skyFragment,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  }));
  sky.renderOrder = -2;
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uOn: uniforms.uMoonOn }, transparent: true, depthWrite: false, fragmentShader: glsl.moonFragment,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vP; varying float vY; void main(){ vP = position.xy*2.4; vY = (modelMatrix*vec4(position*2.4,1.0)).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position*2.4,1.0); }',
  }));
  scene.add(sky, moon);

  const disc = new THREE.RingGeometry(0.00002, 1, 200, 220);
  {
    const p = disc.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getY(i));
      const k = (r * 9 + 170 * r ** 5) / r;
      p.setXY(i, p.getX(i) * k, p.getY(i) * k);
    }
  }
  const water = new Reflector(disc, {
    textureWidth: width, textureHeight: height, multisample: 4, clipBias: 0.002, color: 0x010a10,
    shader: {
      name: 'Water', vertexShader: glsl.waterVertex, fragmentShader: glsl.waterFragment,
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    },
  });
  for (const k of ['uT', 'uWorld', 'uLight', 'uLightColor', 'uHorizon', 'uMoon', 'uMoonOn']) water.material.uniforms[k] = uniforms[k];
  water.rotation.x = -Math.PI / 2;
  water.frustumCulled = false;
  const renderMirror = water.onBeforeRender;
  water.onBeforeRender = () => {}; // rendered once per picture, by hand
  scene.add(water);

  // --- The drop, the crown of the splash, the jet -------------------------------------------
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.02, transmission: 1, ior: 1.36, thickness: 0.9, attenuationColor: 0xffb052, attenuationDistance: 1.5,
    iridescence: 0.7, iridescenceIOR: 1.3, iridescenceThicknessRange: [150, 420], envMapIntensity: 1.7, specularIntensity: 1,
    emissive: 0xff7a1e, emissiveIntensity: 0.045,
  });
  // Light gathers at the edge and at the bottom of a real drop.
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      float edge = 1.0-abs(dot(normal, normalize(vViewPosition)));
      totalEmissiveRadiance += vec3(1.0,0.45,0.10)*(0.5*pow(edge,3.0) + 1.5*pow(edge,1.6)*smoothstep(0.15,0.95,-normal.y));`);
  };
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 72), glass);
  const ball = drop.geometry.attributes.position.array.slice();
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial());
  // The world to come, as motes that circle inside the drop. Whole turns only, so the loop closes.
  const motes = Array.from({ length: 70 }, (_, i) => ({ r: 0.27 + 0.2 * rand(), a: rand() * TAU, tilt: (rand() - 0.5) * 2.2, turn: rand() * TAU, n: (i % 4 ? 1 : -1) * (3 + Math.floor(rand() * 4)), size: 0.007 + 0.013 * rand() ** 2 }));
  const swarm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial(), motes.length);
  motes.forEach((_, i) => swarm.setColorAt(i, new THREE.Color([0xffd08a, 0xff6fa5, 0xffb060, 0x5ff0ff][i % 4]).multiplyScalar(2.4)));
  swarm.frustumCulled = false;
  scene.add(drop, core, swarm);

  const liquid = glass.clone();
  Object.assign(liquid, { side: THREE.DoubleSide, thickness: 0.16, emissiveIntensity: 0.085, attenuationDistance: 1.4, iridescence: 0.2 });
  const grid = (across, along) => {
    const g = new THREE.PlaneGeometry(1, 1, across, along);
    g.deleteAttribute('uv');
    const mesh = new THREE.Mesh(g, liquid);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, across, along, shape(f) {
      const p = g.attributes.position;
      let i = 0;
      for (let v = 0; v <= along; v++) for (let u = 0; u <= across; u++) p.setXYZ(i++, ...f((u / across) * TAU, v / along));
      p.needsUpdate = true;
      g.computeVertexNormals();
      const n = g.attributes.normal; // close the seam
      for (let v = 0; v <= along; v++) {
        const a = v * (across + 1);
        const b = a + across;
        const m = v3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
        n.setXYZ(a, m.x, m.y, m.z);
        n.setXYZ(b, m.x, m.y, m.z);
      }
    } };
  };
  const crown = grid(320, 26);
  const jet = grid(48, 60);
  const spikes = 15;
  const tall = Array.from({ length: spikes }, () => 0.6 + rand() * 0.4);
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), liquid, 90);
  spray.frustumCulled = false;
  const jets = Array.from({ length: 90 }, (_, i) => {
    const a = ((i % spikes) + 0.0 + (i < spikes ? 0 : (rand() - 0.5) * 0.9)) / spikes * TAU;
    const out = i < spikes ? 1.35 : 0.7 + rand() * 2.1;
    return { a, out, up: i < spikes ? 3.3 + tall[i] : 2.2 + rand() * 3.6, size: 0.022 + 0.055 * rand() ** 2, start: 1.04 + rand() * 0.16 };
  });
  scene.add(spray);

  // --- Land, grass, mushrooms ---------------------------------------------------------------
  const ground = new THREE.RingGeometry(0.01, 5.5, 260, 90);
  ground.rotateX(-Math.PI / 2);
  const groundTo = [];
  {
    const p = ground.attributes.position;
    const colors = [];
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const { y, ring } = land(p.getX(i), p.getZ(i));
      groundTo.push(y, ring);
      c.set(0x0b1a1c).lerp(new THREE.Color(0x1f5a3c), smooth(0.02, 0.24, y));
      colors.push(c.r, c.g, c.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  const island = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }));
  island.receiveShadow = true;
  island.frustumCulled = false;
  scene.add(island);

  const spot = (low) => {
    for (;;) {
      const r = Math.sqrt(rand()) * 4.95;
      const a = rand() * TAU;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const l = land(x, z);
      if (l.y > low) return { x, z, r, ...l };
    }
  };
  {
    const blade = new THREE.PlaneGeometry(2, 1, 1, 4).translate(0, 0.5, 0);
    const N = 44000;
    const root = [];
    const look = [];
    const color = [];
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const s = spot(0.06);
      root.push(s.x, s.y - 0.03, s.z, rand() * TAU);
      const patch = 0.5 + 0.5 * Math.sin(s.x * 2.3 + 1) * Math.sin(s.z * 2.9);
      look.push((0.13 + 0.2 * rand()) * (0.65 + 0.7 * patch), rand() * 0.5, RINGS[s.ring].birth + 0.3 + rand() * 0.7, rand() * 6);
      c.setHSL(mix(0.44, 0.27, clamp(patch * 0.7 + rand() * 0.3)), 0.78, 0.22 + rand() * 0.06);
      color.push(c.r, c.g, c.b);
    }
    add(instanced(blade, N, { aRoot: [root, 4], aLook: [look, 4], color: [color, 3] }),
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 }), glsl.grass,
      'totalEmissiveRadiance += vColor.rgb*0.06;', false);
  }

  const profile = (list) => new THREE.LatheGeometry(list.map(([x, y]) => new THREE.Vector2(x, y)), 28);
  const paint = (g, color) => {
    const c = new THREE.Color(color);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
    return g;
  };
  const cap = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 0.56; cap.push([Math.sin(a) * 0.5, 0.72 + Math.cos(a) * 0.36]); }
  cap.push([0.36, 0.68], [0.06, 0.74]);
  const MUSH = 64;
  const stems = new THREE.InstancedMesh(profile([[0.1, -0.1], [0.07, 0.2], [0.055, 0.5], [0.07, 0.78]]), new THREE.MeshStandardMaterial({ color: 0xbfe6dc, emissive: 0x1a8f8a, emissiveIntensity: 0.35, roughness: 0.6 }), MUSH);
  const caps = new THREE.InstancedMesh(profile(cap), new THREE.MeshPhysicalMaterial({ color: 0x1fc7c0, emissive: 0x13c9d6, emissiveIntensity: 0.75, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, side: THREE.DoubleSide }), MUSH);
  const mushrooms = [];
  while (mushrooms.length < MUSH) {
    const s = spot(0.1);
    if (s.r < 0.65) continue;
    mushrooms.push({ ...s, size: 0.16 + 0.34 * rand() ** 2.2, turn: rand() * TAU, tilt: (rand() - 0.5) * 0.35, birth: RINGS[s.ring].birth + 0.9 + rand() * 1.0, phase: rand() * TAU });
  }
  scene.add(stems, caps);

  // --- Tree and blossom ----------------------------------------------------------------------
  const { geometry: wood, tips } = makeTree(seeded(7));
  add(wood, new THREE.MeshStandardMaterial({ color: 0x4a2c26, roughness: 0.72 }), glsl.branch,
    'totalEmissiveRadiance += vec3(1.0,0.36,0.07)*min(vSap,1.3)*1.25;');
  {
    const one = new THREE.PlaneGeometry(0.62, 1, 2, 3).translate(0, 0.5, 0);
    const p = one.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const w = [0.25, 0.95, 1.1, 0.45][Math.round(y * 3)];
      p.setXYZ(i, p.getX(i) * w, y, 0.32 * y * y + Math.abs(p.getX(i)) * 0.25);
    }
    one.rotateX(-1.15);
    const bloom = mergeGeometries([0, 1, 2, 3, 4].map((i) => one.clone().rotateY((i / 5) * TAU)));
    bloom.computeVertexNormals();
    const data = { aPos: [[], 3], aQuat: [[], 4], aOut: [[], 3], aTime: [[], 4], aSize: [[], 1], color: [[], 3] };
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    const N = 24000;
    for (let i = 0; i < N; i++) {
      const tip = tips[Math.floor(rand() * tips.length)];
      const o = v3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      const at = tip.p.clone().addScaledVector(o.clone().multiply(v3(1, 0.72, 1)), 0.33 * Math.cbrt(rand()));
      const away = at.clone().sub(v3(0, 3.7, 0)).normalize();
      const n = o.clone().multiplyScalar(0.75).add(away).normalize();
      q.setFromUnitVectors(v3(0, 1, 0), n.clone().add(v3(rand() - 0.5, rand() - 0.5, rand() - 0.5)).normalize());
      const loose = i % 26 === 0;
      data.aPos[0].push(...at);
      data.aQuat[0].push(q.x, q.y, q.z, q.w);
      data.aOut[0].push(...n);
      data.aTime[0].push(1.95 + tip.d * 0.31 + rand() * 0.75, loose ? 4.7 + rand() * 2.4 : 99, 6.95 + rand() * 0.55 + at.distanceTo(v3(0, HEART, 0)) * 0.09, rand() * TAU);
      data.aSize[0].push(0.05 + 0.055 * rand());
      const h = clamp((at.y - 2.6) / 3.6 + (rand() - 0.5) * 0.45);
      c.set(0xff6fa2).lerp(new THREE.Color(0xff93c4), smooth(0, 0.6, h)).lerp(new THREE.Color(0xffe4f2), smooth(0.45, 1.1, h));
      data.color[0].push(c.r, c.g, c.b);
    }
    add(instanced(bloom, N, data), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }), glsl.petal,
      'totalEmissiveRadiance += vColor.rgb*0.07;');
  }

  // --- Lotus on the water --------------------------------------------------------------------
  const leaf = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI, 0, Math.PI);
  {
    const p = leaf.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = (p.getY(i) + 1) / 2;
      const x = p.getX(i) * 0.3 * Math.sin(Math.PI * Math.min(1, y * 0.92 + 0.05)) ** 0.2;
      p.setXYZ(i, x, y, p.getZ(i) * 0.07 - 0.5 * x * x - 0.25 * y * (1 - y));
    }
    leaf.computeVertexNormals();
  }
  const lotuses = [];
  for (let i = 0; i < 400 && lotuses.length < 15; i++) {
    const r = 1.9 + rand() * 3.6;
    const a = rand() * TAU;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (land(x, z).y > -0.3 || lotuses.some((l) => Math.hypot(l.x - x, l.z - z) < 0.75)) continue;
    lotuses.push({ x, z, size: 0.22 + rand() * 0.13, birth: 3.3 + r * 0.2 + rand() * 0.6, turn: rand() * TAU, phase: rand() * TAU });
  }
  const LEAVES = 21;
  const lotus = new THREE.InstancedMesh(leaf, new THREE.MeshPhysicalMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.4, sheen: 1, sheenColor: 0xffc0dd, emissive: 0xff5f8f, emissiveIntensity: 0.13 }), lotuses.length * LEAVES);
  for (let i = 0; i < lotus.count; i++) lotus.setColorAt(i, new THREE.Color([0xffe9c4, 0xffb7cf, 0xe87ab8][Math.floor((i % LEAVES) / 7)]));
  const wicks = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.55, 0.16).multiplyScalar(3) }), lotuses.length);
  lotus.frustumCulled = wicks.frustumCulled = stems.frustumCulled = caps.frustumCulled = false;
  scene.add(lotus, wicks);

  // --- Butterflies and sparks ----------------------------------------------------------------
  const wing = new THREE.ShapeGeometry(new THREE.Shape().moveTo(0, -0.1).bezierCurveTo(0.25, -0.75, 0.85, -0.6, 0.62, -0.08).bezierCurveTo(1.25, 0.15, 1.1, 0.95, 0.75, 0.85).bezierCurveTo(0.4, 0.75, 0.1, 0.35, 0, 0.1), 10);
  wing.rotateX(-Math.PI / 2);
  const flies = Array.from({ length: 26 }, (_, i) => ({ r: 1.7 + rand() * 1.6, y: 1.1 + rand() * 4.6, a: rand() * TAU, v: (rand() < 0.5 ? -1 : 1) * (0.45 + rand() * 0.4), size: 0.09 + rand() * 0.08, birth: 4 + rand() * 1.3, phase: rand() * TAU, fold: 7 + rand() * 0.5 }));
  const wings = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flies.length * 2);
  for (let i = 0; i < wings.count; i++) wings.setColorAt(i, new THREE.Color().setHSL(0.5 + 0.09 * ((i >> 1) % 3) / 2, 0.9, 0.55).multiplyScalar(1.5));
  wings.frustumCulled = false;
  scene.add(wings);

  const SPARKS = 420;
  const sparkle = new THREE.BufferGeometry();
  {
    const p = [];
    const s = [];
    for (let i = 0; i < SPARKS; i++) {
      const r = 0.5 + 4.6 * Math.sqrt(rand());
      const a = rand() * TAU;
      p.push(Math.cos(a) * r, 0.1 + 5.6 * rand() ** 1.7, Math.sin(a) * r);
      s.push(rand(), rand(), rand());
    }
    sparkle.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    sparkle.setAttribute('aSeed', new THREE.Float32BufferAttribute(s, 3));
  }
  const sparks = new THREE.Points(sparkle, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${glsl.common} attribute vec3 aSeed; varying vec3 vC;
      void main(){
        float t0 = 2.3+aSeed.x*2.2; float g = ease((uT-t0)/1.3);
        vec3 p = position; p.y *= 0.15+0.85*g; p.xz *= 0.5+0.5*g;
        p = spin(p, uT*0.22*(0.4+aSeed.y));
        p += 0.16*vec3(sin(uT*1.3+aSeed.y*30.0), sin(uT*1.7+aSeed.z*30.0), cos(uT*1.1+aSeed.x*30.0));
        float f = ease((uT-7.0-aSeed.z*0.7)/1.3);
        p = uDrop+spin(p-uDrop, 5.0*f*f)*pow(1.0-f, 1.2);
        float glow = g*(1.0-smoothstep(0.9,1.0,f))*(0.55+0.45*sin(uT*(2.0+3.0*aSeed.y)+aSeed.x*40.0));
        vC = mix(vec3(1.0,0.62,0.2), vec3(0.25,0.9,1.0), step(0.72, aSeed.y))*glow*2.6;
        vec4 m = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*m;
        gl_PointSize = (0.05+0.07*aSeed.z)*3140.0/-m.z*step(0.001,glow);
      }`,
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord-0.5)*2.0; float a = pow(max(1.0-r,0.0),2.6); gl_FragColor = vec4(vC*a,1.0); }',
  }));
  sparks.frustumCulled = false;
  scene.add(sparks);

  // --- Film ----------------------------------------------------------------------------------
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.62, 0.95);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; vec2 p = (vUv-0.5)*vec2(0.85,1.0);
        c *= 1.0-0.6*smoothstep(0.34,0.76,length(p));
        c = mix(vec3(dot(c,vec3(0.3,0.59,0.11))), c, 1.1);
        c += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715))))-0.5)/255.0;
        gl_FragColor = vec4(c,1.0); }`,
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(grade);

  // --- Time ----------------------------------------------------------------------------------
  const world = track([0, 0], [1.5, 0], [4.9, 1], [6.9, 1], [8.8, 0]);
  const distance = track([0, 9], [1, 9], [2, 11.8], [4.9, 20.5], [6.7, 19.6], [8.4, 13], [9.6, 9.1]);
  const eyeY = track([0, 1.8], [0.95, 2.7], [2, 3.7], [4.4, 5.6], [6.6, 4.4], [8.3, 2.9], [9.6, 1.75]);
  const lookY = track([0, 2.3], [1, 0.8], [1.9, 1.0], [4.4, 2.7], [6.6, 2.9], [8.2, 2.5], [9.7, 2.38]);
  const orbit = track([0, 0.05], [2, -0.28], [6.8, 0.55], [9.2, 0.12]);
  const lampY = track([0, 1], [1.05, 0.25], [2, 0.5], [3.9, HEART + 0.4], [7, HEART + 0.4], [8.2, HEART]);
  const lamp = track([0, 13], [0.95, 14], [1.25, 34], [2.1, 12], [4.2, 22], [6.8, 22], [7.7, 9], [8.4, 5], [9.3, 13]);
  const m4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const [pos, size, Y] = [v3(), v3(), v3(0, 1, 0)];
  const night = new THREE.Color(0.008, 0.030, 0.046);
  const dusk = new THREE.Color(0.085, 0.060, 0.150);

  function draw(time) {
    const t = ((time % LOOP) + LOOP) % LOOP;
    const w = world(t);
    uniforms.uT.value = t;
    uniforms.uWorld.value = w;
    uniforms.uHorizon.value.copy(night).lerp(dusk, w);

    // Drop: round at the top, a tear when fast, liquid all the time.
    const y = dropY(t);
    const flying = t < 1.3 || t > 7.2;
    const born = t < 2 ? 1 : backOut(smooth(7.2, 8.45, t), 0.9);
    const speed = t < 2 ? clamp((t + LOOP - APEX) / 1.25) : t > APEX ? (t - APEX) / 1.25 : 0;
    const rising = smooth(8.3, 8.95, t) * (1 - smooth(8.95, 9.7, t));
    drop.visible = core.visible = swarm.visible = flying && born > 0.002;
    uniforms.uDrop.value.set(0, t > 2 ? y : HEART, 0);
    if (drop.visible) {
      const p = drop.geometry.attributes.position;
      const tail = 0.95 * speed ** 2 - 0.55 * rising;
      const beat = (TAU * t) / LOOP;
      for (let i = 0; i < p.count; i++) {
        const [a, b, c] = [ball[i * 3], ball[i * 3 + 1], ball[i * 3 + 2]];
        const wave = 1 + 0.045 * Math.sin(beat * 13) * (1.5 * b * b - 0.5) + 0.022 * Math.sin(beat * 17 + 1) * (a * a - c * c) + 0.018 * Math.sin(beat * 11 + b * 4 + a * 2);
        const s = tail > 0 ? (b + 1) / 2 : (1 - b) / 2;
        const k = Math.abs(tail);
        const thin = 1 - 0.62 * k * s ** 2.2;
        p.setXYZ(i, a * wave * thin, b * wave + Math.sign(tail) * k * 0.95 * s ** 3, c * wave * thin);
      }
      p.needsUpdate = true;
      drop.geometry.computeVertexNormals();
      drop.scale.setScalar(0.66 * born);
      drop.position.set(0, y, 0);
      core.position.set(0, y - 0.03, 0);
      core.scale.setScalar(0.15 * born * (1 + 0.05 * Math.sin(beat * 8)));
      motes.forEach((m, i) => {
        const a = m.a + beat * m.n;
        pos.set(Math.cos(a) * m.r, Math.sin(a) * m.r * Math.sin(m.tilt), Math.sin(a) * m.r * Math.cos(m.tilt)).applyAxisAngle(Y, m.turn).multiplyScalar(born);
        pos.y += y;
        swarm.setMatrixAt(i, m4.compose(pos, quat.identity(), size.setScalar(m.size * born)));
      });
      swarm.instanceMatrix.needsUpdate = true;
      core.material.color.setRGB(1, 0.56, 0.2).multiplyScalar(3.6);
    }

    // Splash.
    const c = (t - 0.98) / 1.05;
    crown.mesh.visible = c > 0 && c < 1;
    if (crown.mesh.visible) {
      const R = 0.35 + 1.2 * Math.sqrt(c);
      const H = 1.75 * (4 * c * (1 - c)) ** 0.9 * (1.15 - 0.4 * c);
      crown.shape((a, v) => {
        const k = (a / TAU) * spikes;
        const i = Math.round(k);
        const spike = Math.exp(-(((k - i) / 0.2) ** 2)) * tall[i % spikes];
        const u = v < 0.5 ? 2 * v : 2 - 2 * v;
        const side = Math.cos(Math.PI * v);
        const h = H * (0.5 + 0.05 * Math.sin(a * 3 + 1) + 0.62 * spike * smooth(0.1, 0.5, c));
        const r = R + 0.42 * u * u * h * (0.6 + c * 0.6) + side * (0.075 + 0.05 * (1 - u)) * (1 - 0.4 * c) + side * 0.16 * (1 - u) ** 4;
        return [Math.cos(a) * r, h * (1 - (1 - u) ** 1.5) - 0.06, Math.sin(a) * r];
      });
    }
    const j = (t - 1.32) / 1.5;
    jet.mesh.visible = j > 0 && j < 1;
    if (jet.mesh.visible) {
      const H = 2.5 * Math.sin(Math.PI * j ** 0.8) ** 1.15;
      jet.shape((a, v) => {
        const h = v * H;
        const neck = (0.09 + 0.05 * (1 - j)) * (1 + 0.16 * Math.sin(v * 17 - t * 9) * v);
        const bead = 0.13 * Math.exp(-(((v - 0.93) / 0.07) ** 2)) * smooth(0, 0.35, H);
        const r = (0.55 * Math.exp(-h * 4.2) + neck + bead) * Math.sqrt(clamp((1 - v) * 14)) * smooth(0, 0.25, H);
        return [Math.cos(a) * r, h - 0.05, -Math.sin(a) * r];
      });
    }
    spray.visible = t > 1 && t < 2.9;
    if (spray.visible) {
      jets.forEach((d, i) => {
        const s = Math.max(0, t - d.start);
        const h = 0.1 + d.up * s - 4.3 * s * s;
        const r = 0.45 + d.out * s;
        pos.set(Math.cos(d.a) * r, h, Math.sin(d.a) * r);
        const k = d.size * smooth(0, 0.12, s) * smooth(-0.12, 0.02, h);
        const stretch = 1 + 0.12 * Math.abs(d.up - 8.6 * s);
        euler.set(0, -d.a, -Math.atan2(d.out, d.up - 8.6 * s));
        spray.setMatrixAt(i, m4.compose(pos, quat.setFromEuler(euler), size.set(k, k * stretch, k)));
      });
      spray.instanceMatrix.needsUpdate = true;
    }

    // Land rises ring by ring and sinks from the outside in.
    const up = RINGS.map((k, i) => backOut(smooth(k.birth, k.birth + 1.15, t), 0.6) * (1 - smooth(7.1 + (2 - i) * 0.18, 8.3 + (2 - i) * 0.12, t)));
    island.visible = up[0] > 0.001;
    const lift = (yy, ring) => mix(-0.75, yy, up[ring]);
    if (island.visible) {
      const p = ground.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, lift(groundTo[i * 2], groundTo[i * 2 + 1]));
      p.needsUpdate = true;
      ground.computeVertexNormals();
    }
    mushrooms.forEach((m, i) => {
      const s = m.size * backOut(clamp((t - m.birth) / 0.8), 2.2) * (t > m.birth ? 1 : 0) * (1 - smooth(6.9, 7.7, t + m.r * 0.08));
      euler.set(m.tilt + 0.05 * Math.sin(t * 2 + m.phase), m.turn, m.tilt * 0.6 + 0.05 * Math.cos(t * 1.7 + m.phase));
      m4.compose(pos.set(m.x, lift(m.y, m.ring) - 0.01, m.z), quat.setFromEuler(euler), size.set(s, s * (1 + 0.03 * Math.sin(t * 3 + m.phase)), s));
      stems.setMatrixAt(i, m4);
      caps.setMatrixAt(i, m4);
    });
    stems.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
    caps.material.emissiveIntensity = 0.62 + 0.2 * Math.sin(t * 2.2);

    uniforms.uGrow.value = mix(-0.2, 9.2, smooth(1.45, 4.7, t));
    uniforms.uFold.value = mix(6.2, -0.2, smooth(6.9, 8.5, t));
    uniforms.uSway.value = 1 - smooth(6.9, 8, t);

    const local = new THREE.Matrix4();
    lotuses.forEach((l, k) => {
      const grown = backOut(smooth(l.birth, l.birth + 1, t), 1) * (1 - smooth(6.95, 7.9, t));
      const open = smooth(l.birth + 0.3, l.birth + 1.9, t) * (1 - smooth(6.6, 7.5, t));
      const yy = 0.02 + 0.014 * Math.sin(t * 2.4 + l.phase);
      euler.set(0.05 * Math.sin(t * 1.9 + l.phase), l.turn + 0.12 * Math.sin(t * 0.8 + l.phase), 0.05 * Math.cos(t * 1.6 + l.phase));
      m4.compose(pos.set(l.x, yy, l.z), quat.setFromEuler(euler), size.setScalar(l.size * grown));
      for (let i = 0; i < LEAVES; i++) {
        const row = Math.floor(i / 7);
        const a = ((i % 7) / 7 + row * 0.07) * TAU;
        const lean = mix(0.08 + row * 0.05, 0.42 + row * 0.42, open) + 0.02 * Math.sin(t * 2 + i);
        euler.set(lean, a, 0, 'YXZ');
        const s = 0.8 + row * 0.15;
        local.compose(pos.set(Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1), quat.setFromEuler(euler), size.set(s, s, s));
        lotus.setMatrixAt(k * LEAVES + i, local.premultiply(m4));
      }
      euler.order = 'XYZ';
      wicks.setMatrixAt(k, m4.compose(pos.set(l.x, yy + 0.3 * l.size * grown, l.z), quat.identity(), size.setScalar(l.size * 0.15 * grown * open)));
    });
    lotus.instanceMatrix.needsUpdate = wicks.instanceMatrix.needsUpdate = true;

    flies.forEach((b, i) => {
      const f = smooth(b.fold, b.fold + 1.3, t);
      const path = (s, out) => {
        const a = b.a + b.v * s + 3.5 * f * f;
        const r = (b.r + 0.45 * Math.sin(s * 1.1 + b.phase)) * (1 - f);
        return out.set(Math.cos(a) * r, mix(b.y + 0.3 * Math.sin(s * 1.9 + b.phase), uniforms.uDrop.value.y, f), Math.sin(a) * r);
      };
      const here = path(t, pos);
      const next = path(t + 0.05, size).sub(here);
      const heading = Math.atan2(-next.x, -next.z);
      const s = b.size * smooth(b.birth, b.birth + 0.9, t) * (1 - smooth(0.7, 1, f));
      const flap = 0.25 + 0.95 * Math.sin(t * 17 + b.phase);
      for (const k of [0, 1]) {
        m4.makeRotationFromEuler(euler.set(0.3, heading, 0, 'YXZ'));
        local.makeRotationZ(k ? -flap : flap).scale(size.set(k ? -s : s, s, s));
        wings.setMatrixAt(i * 2 + k, m4.multiply(local).setPosition(here));
      }
      euler.order = 'XYZ';
    });
    wings.instanceMatrix.needsUpdate = true;

    // Light.
    const ly = t < 1.6 ? mix(Math.max(y, 0.2), lampY(t), smooth(0.9, 1.6, t)) : mix(lampY(t), y, smooth(8.0, 8.2, t));
    heart.position.set(0, ly, 0);
    heart.intensity = lamp(t);
    uniforms.uLight.value.copy(heart.position);
    uniforms.uLightColor.value.setRGB(1, 0.44, 0.12).multiplyScalar(heart.intensity * 0.55);
    moonlight.intensity = 0.5 + 3.4 * w;
    front.intensity = 0.1 + 1.0 * w;
    scene.environmentIntensity = mix(1, 0.42, w);

    // Camera and moon.
    const a = orbit(t);
    const far = distance(t);
    camera.position.set(Math.sin(a) * far, eyeY(t), Math.cos(a) * far);
    camera.lookAt(0, lookY(t), 0);
    camera.updateMatrixWorld();
    front.position.set(Math.sin(a + 0.7) * 10, 5, Math.cos(a + 0.7) * 10);
    const ma = a * 0.95 - 0.045;
    const rise = w * w * (3 - 2 * w);
    moon.position.set(-Math.sin(ma) * 110, mix(-40, 19, rise), -Math.cos(ma) * 110);
    moon.scale.setScalar(14.5);
    moon.lookAt(camera.position);
    moon.visible = w > 0.01;
    uniforms.uMoon.value.copy(moon.position);
    uniforms.uMoonOn.value = rise;

    scene.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
    uniforms.uStars.value = 0; // points of light break into zigzags on the waves
    renderMirror.call(water, renderer, scene, camera);
    uniforms.uStars.value = 1;
    composer.render();
  }
  return { canvas, draw };
}
