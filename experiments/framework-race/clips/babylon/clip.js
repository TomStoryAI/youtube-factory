import {
  Engine, Scene, FreeCamera, Vector3, Color3, Color4, Matrix, Quaternion, Mesh, VertexData, VertexBuffer, MeshBuilder,
  PBRMaterial, ShaderMaterial, Effect, MirrorTexture, Plane, RawCubeTexture, RawTexture, Texture, HDRFiltering, Constants,
  CubeMapToSphericalPolynomialTools, PointLight, DirectionalLight, ShadowGenerator, DefaultRenderingPipeline,
  ImageProcessingConfiguration, DepthOfFieldEffectBlurLevel,
} from '@babylonjs/core';
import { TAU, clamp, mix, smooth, backOut, random, dropY, dropSpeed, dropSize, packets, waveAt, track } from './motion.js';
import { skyVertex, skyFragment, waterVertex, waterFragment, emberVertex, emberFragment, liquidVertex, liquidFragment } from './shaders.js';

const MOON = new Vector3(0.1, 0.125, 1).normalize();
const camDist = track([[0, 6.5], [1.0, 6.5], [2.2, 7.6], [4.2, 10.2], [5.8, 11.6], [7.2, 10.8], [8.6, 7.8], [9.5, 6.7]]);
const camY = track([[0, 2.3], [1.0, 2.5], [2.2, 3.0], [4.2, 4.3], [5.8, 4.6], [7.2, 4.0], [8.6, 2.6], [9.5, 2.3]]);
const lookY = track([[0, 2.75], [1.0, 1.0], [1.5, 0.9], [2.6, 1.15], [4.4, 2.1], [5.8, 2.6], [7.2, 2.35], [8.4, 1.5], [9.6, 2.85]]);

// ---------- light: an environment made of soft boxes, prefiltered on the GPU ----------
async function makeEnvironment(engine, scene) {
  const size = 128;
  const lamps = [
    [[-0.7, 0.55, -0.45], 0.42, [3.2, 2.5, 2.7]], [[0.85, 0.3, -0.3], 0.3, [0.5, 2.2, 2.8]],
    [[0.15, 0.95, 0.1], 0.3, [1.5, 1.7, 2.6]], [[0.1, 0.15, 1], 0.3, [4, 3.2, 3.4]], [[-0.9, 0.1, 0.45], 0.22, [2.8, 0.7, 2.4]],
  ].map(([d, w, c]) => [new Vector3(...d).normalize(), w, c]);
  const look = (x, y, z) => {
    const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
    const band = Math.exp(-((y - 0.02) ** 2) * 28);
    const c = [0.02 + 0.07 * band, 0.035 + 0.13 * band, 0.075 + 0.21 * band];
    for (const [d, w, col] of lamps) {
      const a = Math.acos(clamp(d.x * x + d.y * y + d.z * z, -1, 1));
      const k = 1 - smooth(w * 0.65, w * 1.25, a);
      for (let i = 0; i < 3; i++) c[i] += col[i] * k;
    }
    return c;
  };
  const sides = [(u, v) => [1, -v, -u], (u, v) => [-1, -v, u], (u, v) => [u, 1, v], (u, v) => [u, -1, -v], (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1]];
  const faces = sides.map((side) => {
    const data = new Float32Array(size * size * 4);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++)
      data.set([...look(...side(((i + 0.5) / size) * 2 - 1, ((j + 0.5) / size) * 2 - 1)), 1], (j * size + i) * 4);
    return data;
  });
  const cube = new RawCubeTexture(scene, faces, size, Constants.TEXTUREFORMAT_RGBA, Constants.TEXTURETYPE_FLOAT, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  cube.gammaSpace = false;
  const [right, left, up, down, front, back] = faces;
  cube.sphericalPolynomial = CubeMapToSphericalPolynomialTools.ConvertCubeMapToSphericalPolynomial({
    size, right, left, up, down, front, back, format: Constants.TEXTUREFORMAT_RGBA, type: Constants.TEXTURETYPE_FLOAT, gammaSpace: false });
  await new HDRFiltering(engine, { hdrScale: 1, samples: 512 }).prefilter(cube);
  return cube;
}

/** Grid mesh whose points are computed anew for every picture; normals follow. */
function liveGrid(name, scene, parts, nu, nv, colors, uvs) {
  const row = nv + 1, per = (nu + 1) * row, index = [];
  for (let p = 0; p < parts; p++) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = p * per + i * row + j;
    index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
  }
  const mesh = new Mesh(name, scene), data = new VertexData();
  const positions = new Float32Array(parts * per * 3), normals = new Float32Array(parts * per * 3);
  data.positions = positions; data.normals = normals; data.indices = index;
  if (colors) data.colors = colors;
  if (uvs) data.uvs = uvs;
  data.applyToMesh(mesh, true);
  mesh.alwaysSelectAsActiveMesh = true;
  return { mesh, positions, per, row, update(closed) {
    VertexData.ComputeNormals(positions, index, normals);
    if (closed) for (let p = 0; p < parts; p++) for (let i = 0; i <= nu; i++) {
      const a = (p * per + i * row) * 3, b = a + nv * 3;
      for (let k = 0; k < 3; k++) normals[a + k] = normals[b + k] = (normals[a + k] + normals[b + k]) / 2;
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions);
    mesh.updateVerticesData(VertexBuffer.NormalKind, normals);
  } };
}

function instances(mesh, count, colors) {
  const data = new Float32Array(count * 16);
  mesh.thinInstanceSetBuffer('matrix', data, 16, false);
  if (colors) mesh.thinInstanceSetBuffer('color', colors, 4, true);
  mesh.alwaysSelectAsActiveMesh = true;
  const q = new Quaternion(), s = new Vector3(), p = new Vector3(), m = new Matrix();
  return {
    set(i, x, y, z, yaw, pitch, roll, sx, sy = sx, sz = sx) {
      Quaternion.RotationYawPitchRollToRef(yaw, pitch, roll, q);
      Matrix.ComposeToRef(s.set(sx, sy, sz), q, p.set(x, y, z), m);
      m.copyToArray(data, i * 16);
    },
    flush() { mesh.thinInstanceBufferUpdated('matrix'); },
  };
}

function pbr(name, scene, options) {
  const m = new PBRMaterial(name, scene);
  m.metallic = 0; m.roughness = 0.4; m.backFaceCulling = false; m.twoSidedLighting = true; m.maxSimultaneousLights = 3;
  return Object.assign(m, options);
}

// ---------- flowers ----------
const NU = 26, NV = 14;
const RINGS = [ // length, width, petals, turn, open angle at base and tip, closed scale
  { l: 2.75, w: 0.78, n: 11, turn: 0.0, base: 1.62, tip: 0.95 },
  { l: 2.6, w: 0.76, n: 10, turn: 0.28, base: 1.36, tip: 0.7 },
  { l: 2.35, w: 0.7, n: 9, turn: 0.1, base: 1.08, tip: 0.42 },
  { l: 2.05, w: 0.6, n: 8, turn: 0.45, base: 0.82, tip: 0.14 },
  { l: 1.7, w: 0.48, n: 6, turn: 0.2, base: 0.55, tip: -0.12 },
];
function bendPetal(grid, ring, open) {
  let r = 0.1, y = 0, o = 0;
  const lift = 1 - 0.13 * clamp(1 - open);
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const shut = mix(0.62, -0.62, smooth(-0.15, 0.95, u));
    const wide = mix(ring.base, ring.tip, u) - 0.5 * open * smooth(0.65, 1.1, u);
    const a = mix(shut, wide, open), s = Math.sin(a), c = Math.cos(a);
    if (i) { r += (s * ring.l * lift) / NU; y += (c * ring.l * lift) / NU; }
    const w = ring.w * (0.16 + 0.84 * Math.pow(Math.sin(Math.min(u * 1.02, 1) * 1.72), 1.1)) * Math.pow(Math.max(1 - Math.pow(u, 3.4), 0), 0.62) * mix(0.9, 1, open);
    const cup = mix(0.62, 0.34, open) * w;
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV) * 2 - 1;
      const inward = cup * v * v + 0.02 * Math.cos(v * 9) * w * u;
      grid.positions[o++] = v * w;
      grid.positions[o++] = y + s * inward;
      grid.positions[o++] = r - c * inward;
    }
  }
  grid.update(false);
}
function petalGrid(name, scene) {
  const uvs = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) uvs.push(j / NV, i / NU);
  return liveGrid(name, scene, 1, NU, NV, null, uvs);
}
function petalTexture(scene, stops, veins) {
  const w = 256, h = 512, data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = j / (h - 1), v = (i / (w - 1)) * 2 - 1;
    const k = clamp(u * (stops.length - 1), 0, stops.length - 1.001), n = Math.floor(k), f = k - n;
    const fan = v / (0.35 + 0.9 * u);
    const line = Math.pow(0.5 + 0.5 * Math.cos(fan * 46 + Math.sin(u * 9) * 0.6), 5) * smooth(0.02, 0.3, u) * (1 - 0.6 * u);
    const mid = Math.exp(-((v / 0.05) ** 2)) * (1 - u);
    const shade = 1 - veins * (0.75 * line + 0.8 * mid);
    for (let c = 0; c < 3; c++) data[(j * w + i) * 4 + c] = 255 * clamp(mix(stops[n][c], stops[n + 1][c], f) * (c === 0 ? 1 - (1 - shade) * 0.4 : shade));
    data[(j * w + i) * 4 + 3] = 255;
  }
  const texture = RawTexture.CreateRGBATexture(data, w, h, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE;
  texture.anisotropicFilteringLevel = 8;
  return texture;
}

export async function setup({ width, height }) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  document.body.append(canvas);
  const engine = new Engine(canvas, false, { preserveDrawingBuffer: true, stencil: true, antialias: false, powerPreference: 'high-performance' }, false);
  engine.getCaps().parallelShaderCompile = undefined; // a picture must never miss an object because its shader is still compiling
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 1);
  scene.useConstantAnimationDeltaTime = true;
  scene.skipPointerMovePicking = true;
  const camera = new FreeCamera('camera', new Vector3(0, 3, -9), scene);
  camera.fov = 0.8; camera.minZ = 0.5; camera.maxZ = 120;
  scene.environmentTexture = await makeEnvironment(engine, scene);
  scene.environmentIntensity = 0.62;
  const rand = random(20);

  // Lights: the moon from behind (with shadows) and the heart, which is the drop, later the flower, later the drop again.
  const moon = new DirectionalLight('moon', new Vector3(0.55, -0.9, -0.55), scene);
  moon.position = new Vector3(-7, 12, 7); moon.intensity = 2.6; moon.diffuse = new Color3(0.78, 0.86, 1);
  moon.autoUpdateExtends = false; moon.autoCalcShadowZBounds = false;
  moon.orthoLeft = -6; moon.orthoRight = 6; moon.orthoTop = 6; moon.orthoBottom = -6; moon.shadowMinZ = 1; moon.shadowMaxZ = 28;
  const heart = new PointLight('heart', new Vector3(0, 1, 0), scene);
  heart.diffuse = new Color3(1, 0.55, 0.22); heart.specular = new Color3(1, 0.6, 0.3);
  const shadows = new ShadowGenerator(2048, moon);
  shadows.usePercentageCloserFiltering = true; shadows.bias = 0.006; shadows.normalBias = 0.03; shadows.darkness = 0.25;

  // ---------- sky and water ----------
  Effect.ShadersStore.nightVertexShader = skyVertex; Effect.ShadersStore.nightFragmentShader = skyFragment;
  Effect.ShadersStore.lakeVertexShader = waterVertex; Effect.ShadersStore.lakeFragmentShader = waterFragment;
  const sky = MeshBuilder.CreateSphere('sky', { diameter: 180, segments: 24, sideOrientation: Mesh.DOUBLESIDE }, scene);
  const night = new ShaderMaterial('night', scene, 'night', { attributes: ['position'], uniforms: ['world', 'viewProjection', 'moonDir', 'phase', 'bloomed'] });
  night.backFaceCulling = false; night.disableDepthWrite = true; night.setVector3('moonDir', MOON);
  sky.material = night; sky.alwaysSelectAsActiveMesh = true; sky.renderingGroupId = 0; sky.alphaIndex = 0;

  const lakeMesh = new Mesh('lake', scene);
  {
    const rows = 210, turns = 160, positions = [], indices = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= turns; j++) {
      const r = 14 * (i / rows) ** 1.5 + 75 * Math.max(0, i / rows - 0.85) ** 1.2 * 7, a = (j / turns) * TAU;
      positions.push(r * Math.cos(a), 0, r * Math.sin(a));
      if (i < rows && j < turns) { const k = i * (turns + 1) + j; indices.push(k, k + 1, k + turns + 1, k + 1, k + turns + 2, k + turns + 1); }
    }
    const data = new VertexData(); data.positions = positions; data.indices = indices; data.applyToMesh(lakeMesh);
  }
  lakeMesh.alwaysSelectAsActiveMesh = true;
  const mirror = new MirrorTexture('mirror', { width: width * 0.75, height: height * 0.75 }, scene, false, Constants.TEXTURETYPE_HALF_FLOAT, Texture.BILINEAR_SAMPLINGMODE);
  mirror.mirrorPlane = new Plane(0, -1, 0, 0.02);
  mirror.samples = 2;
  scene.customRenderTargets.push(mirror); // a ShaderMaterial does not announce its render targets by itself
  const lake = new ShaderMaterial('lake', scene, 'lake', {
    attributes: ['position'], samplers: ['mirror'],
    uniforms: ['viewProjection', 'rings', 'eye', 'moonDir', 'phase', 'bloomed', 'heart', 'heartColor', 'submerged'] });
  lake.backFaceCulling = false; lake.setTexture('mirror', mirror); lake.setVector3('moonDir', MOON);
  lakeMesh.material = lake;

  // ---------- drop ----------
  const DU = 48, DV = 48;
  const shell = liveGrid('shell', scene, 1, DU, DV), core = liveGrid('core', scene, 1, DU, DV);
  shell.mesh.material = pbr('amber', scene, { albedoColor: new Color3(1, 0.42, 0.1), roughness: 0.03, alpha: 0.16, indexOfRefraction: 1.6, environmentIntensity: 1.0 });
  shell.mesh.material.clearCoat.isEnabled = true;
  shell.mesh.material.iridescence.isEnabled = true; shell.mesh.material.iridescence.intensity = 0.8;
  Effect.ShadersStore.emberVertexShader = emberVertex; Effect.ShadersStore.emberFragmentShader = emberFragment;
  const ember = new ShaderMaterial('ember', scene, 'ember', { attributes: ['position', 'normal'], uniforms: ['viewProjection', 'eye', 'phase', 'middle'] });
  ember.backFaceCulling = false; core.mesh.material = ember;
  const shapeDrop = (grid, y, size, pull) => {
    let o = 0;
    const k = 0.95 * pull * Math.abs(pull), grow = 1 + 0.42 * Math.abs(k);
    for (let i = 0; i <= DU; i++) for (let j = 0; j <= DV; j++) {
      const a = (i / DU) * Math.PI, b = (j / DV) * TAU, c = Math.cos(a);
      const thin = Math.sin(a) * (1 - 0.62 * k * c - 0.1 * Math.abs(k)) * (1 - 0.18 * Math.abs(k) * Math.max(0, c * Math.sign(k)));
      grid.positions[o++] = size * thin * Math.cos(b);
      grid.positions[o++] = y + size * c * (c * k > 0 ? grow + 0.35 * Math.abs(k) : 1);
      grid.positions[o++] = size * thin * Math.sin(b);
    }
    grid.update(true);
  };

  // ---------- splash: crown, jet, droplets ----------
  Effect.ShadersStore.liquidVertexShader = liquidVertex; Effect.ShadersStore.liquidFragmentShader = liquidFragment;
  const liquid = new ShaderMaterial('liquid', scene, 'liquid', { attributes: ['position', 'normal'], uniforms: ['world', 'viewProjection', 'eye', 'warmth'], samplers: ['surroundings'], needAlphaBlending: true });
  liquid.backFaceCulling = false; liquid.setTexture('surroundings', scene.environmentTexture);
  const CU = 30, CV = 340, spikes = 17;
  const spike = Array.from({ length: spikes }, () => [0.65 + 0.7 * rand(), (rand() - 0.5) * 0.25]);
  const crown = liveGrid('crown', scene, 1, CU, CV), jet = liveGrid('jet', scene, 1, 40, 32);
  crown.mesh.material = jet.mesh.material = liquid;
  const crownAt = (x) => ({ R: 0.45 + 1.2 * (1 - Math.exp(-1.9 * x)), H: 1.75 * Math.sin(Math.PI * clamp(x / 0.95) ** 0.62) });
  const shapeCrown = (x) => {
    const { R, H } = crownAt(x);
    let o = 0;
    for (let i = 0; i <= CU; i++) {
      const s = i / CU, up = 1 - Math.abs(2 * s - 1), side = s < 0.5 ? 1 : -1;
      for (let j = 0; j <= CV; j++) {
        const f = ((j % CV) / CV) * spikes, n = Math.floor(f), d = f - n - 0.5;
        const tooth = (0.6 * Math.exp(-((d / 0.09) ** 2)) + 0.4 * Math.exp(-((d / 0.26) ** 2)) - 0.4 * Math.exp(-3.698)) * spike[n][0];
        const thick = (0.035 + 0.075 * Math.exp(-(((up - 0.88) / 0.12) ** 2))) * Math.sqrt(Math.max(1 - up ** 8, 0));
        const a = (f / spikes) * TAU + spike[n][1] * tooth * up * 0.25;
        const h = H * (0.6 * up + 0.52 * tooth * up ** 3), r = R * (1 + 0.3 * up * up) - 0.1 * (1 - up) + side * thick;
        crown.positions[o++] = r * Math.cos(a);
        crown.positions[o++] = h - 0.12;
        crown.positions[o++] = r * Math.sin(a);
      }
    }
    crown.update(true);
  };
  const shapeJet = (h, w, bead) => {
    let o = 0;
    for (let i = 0; i <= 40; i++) for (let j = 0; j <= 32; j++) {
      const s = i / 40, a = (j / 32) * TAU;
      const r = w * (0.3 + 1.9 * (1 - s) ** 5 + bead * Math.exp(-(((s - 0.88) / 0.1) ** 2))) * Math.sqrt(Math.max(1 - s ** 12, 0));
      jet.positions[o++] = r * Math.cos(a); jet.positions[o++] = s * h - 0.15; jet.positions[o++] = r * Math.sin(a);
    }
    jet.update(true);
  };
  const BEADS = 190;
  const beadMesh = MeshBuilder.CreateSphere('beads', { diameter: 2, segments: 10 }, scene);
  beadMesh.material = liquid;
  const beads = instances(beadMesh, BEADS);
  const bead = Array.from({ length: BEADS }, (_, i) => {
    const tip = i < spikes * 5, n = i % spikes;
    return { a: tip ? ((n + 0.5) / spikes) * TAU + (rand() - 0.5) * 0.12 : rand() * TAU, from: tip ? 0.1 + 0.055 * Math.floor(i / spikes) + rand() * 0.04 : rand() * 0.1,
      out: tip ? 0.9 + rand() * 0.8 : 0.7 + rand() * 2.6, up: tip ? 2.6 + rand() * 1.8 : 2.2 + rand() * 4.2, size: 0.014 + 0.045 * rand() ** 2.4, tip };
  });

  // ---------- flowers ----------
  const petal = (name, stops, glow) => {
    const m = pbr(name, scene, { albedoTexture: petalTexture(scene, stops, 0.4), roughness: 0.42, environmentIntensity: 1 });
    m.subSurface.isTranslucencyEnabled = true; m.subSurface.translucencyIntensity = 0.85; m.subSurface.tintColor = new Color3(...glow); m.subSurface.useAlbedoToTintTranslucency = true;
    m.sheen.isEnabled = true; m.sheen.intensity = 0.5; m.sheen.color = new Color3(1, 0.6, 0.85); m.sheen.roughness = 0.35;
    m.iridescence.isEnabled = true; m.iridescence.intensity = 0.45; m.iridescence.minimumThickness = 180; m.iridescence.maximumThickness = 420;
    m.clearCoat.isEnabled = true; m.clearCoat.intensity = 0.35; m.clearCoat.roughness = 0.18;
    return m;
  };
  const rose = petal('rose', [[1, 0.86, 0.5], [1, 0.62, 0.62], [0.98, 0.36, 0.6], [0.85, 0.16, 0.55], [0.55, 0.07, 0.5]], [1, 0.42, 0.4]);
  const pearl = petal('pearl', [[1, 0.9, 0.6], [0.72, 0.9, 0.98], [0.4, 0.68, 0.98], [0.3, 0.42, 0.95], [0.32, 0.22, 0.8]], [0.5, 0.7, 1]);
  const big = RINGS.map((ring, k) => {
    const grid = petalGrid(`big${k}`, scene);
    grid.mesh.material = rose;
    return { ring, grid, set: instances(grid.mesh, ring.n), k };
  });
  const small = [];
  for (let tries = 0; small.length < 13 && tries < 4000; tries++) {
    const a = rand() * TAU, r = 3.7 + rand() * 6, x = r * Math.sin(a), z = r * Math.cos(a), s = 0.24 + 0.16 * rand();
    if (z < -5.2 || small.some((o) => Math.hypot(o.x - x, o.z - z) < 1.9)) continue;
    small.push({ x, z, r, s, turn: rand() * TAU });
  }
  const little = [0, 1, 3].map((k) => {
    const grid = petalGrid(`little${k}`, scene);
    grid.mesh.material = pearl;
    return { ring: RINGS[k], grid, set: instances(grid.mesh, RINGS[k].n * small.length), k };
  });
  const lampMesh = MeshBuilder.CreateSphere('lamps', { diameter: 2, segments: 12 }, scene);
  lampMesh.material = pbr('lamps', scene, { unlit: true, albedoColor: new Color3(2.6, 1.5, 0.55) });
  const lamps = instances(lampMesh, small.length);

  // Seed head and stamens.
  const podMesh = MeshBuilder.CreateSphere('pod', { diameterX: 0.62, diameterY: 0.5, diameterZ: 0.62, segments: 24 }, scene);
  podMesh.material = pbr('pod', scene, { albedoColor: new Color3(1, 0.7, 0.2), emissiveColor: new Color3(1.5, 0.62, 0.14), roughness: 0.35 });
  const STAMENS = 90;
  const threadMesh = MeshBuilder.CreateTube('thread', { path: Array.from({ length: 9 }, (_, i) => new Vector3(0, (i / 8) * 0.85, 0.14 * (i / 8) ** 2)), radius: 0.011, tessellation: 6 }, scene);
  threadMesh.material = pbr('thread', scene, { albedoColor: new Color3(1, 0.75, 0.35), emissiveColor: new Color3(0.5, 0.2, 0.04) });
  const antherMesh = MeshBuilder.CreateSphere('anther', { diameterX: 0.05, diameterY: 0.12, diameterZ: 0.05, segments: 8 }, scene);
  antherMesh.bakeTransformIntoVertices(Matrix.Translation(0, 0.88, 0.15));
  antherMesh.material = pbr('anther', scene, { unlit: true, albedoColor: new Color3(2.6, 1.35, 0.35) });
  const threads = instances(threadMesh, STAMENS), anthers = instances(antherMesh, STAMENS);
  const stamen = Array.from({ length: STAMENS }, (_, i) => ({ a: i * 2.39996, lean: 0.12 + 0.62 * Math.sqrt((i + 1) / STAMENS), s: 0.85 + 0.35 * rand() }));

  // ---------- lily pads and reeds ----------
  const padMesh = new Mesh('pads', scene);
  {
    const positions = [], indices = [], colors = [], normals = [], rows = 14, turns = 56;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= turns; j++) {
      const r = i / rows, a = 0.16 + (j / turns) * (TAU - 0.32), rim = smooth(0.86, 1, r), vein = Math.pow(Math.abs(Math.cos(a * 7)), 26) * smooth(0, 0.2, r);
      positions.push(r * Math.cos(a), 0.04 + 0.13 * rim + 0.02 * vein + 0.015 * Math.sin(a * 9) * r, r * Math.sin(a));
      colors.push(mix(0.03, 0.42, rim * 0.8) + 0.10 * vein, mix(0.24, 0.16, rim) + 0.28 * vein, mix(0.17, 0.26, rim) + 0.12 * vein, 1);
      if (i < rows && j < turns) { const k = i * (turns + 1) + j; indices.push(k, k + 1, k + turns + 1, k + 1, k + turns + 2, k + turns + 1); }
    }
    VertexData.ComputeNormals(positions, indices, normals);
    Object.assign(new VertexData(), { positions, indices, normals, colors }).applyToMesh(padMesh);
  }
  padMesh.material = pbr('pads', scene, { roughness: 0.38 });
  padMesh.material.clearCoat.isEnabled = true; padMesh.material.clearCoat.intensity = 0.6;
  padMesh.receiveShadows = true;
  const pad = small.map((o) => ({ x: o.x, z: o.z, r: o.r, s: o.s * 2.7, turn: rand() * TAU }));
  for (let tries = 0; pad.length < 74 && tries < 9000; tries++) {
    const a = rand() * TAU, r = 2.7 + rand() ** 0.8 * 10, x = r * Math.sin(a), z = r * Math.cos(a), s = 0.28 + 0.62 * rand();
    if (z < -6 || pad.some((o) => Math.hypot(o.x - x, o.z - z) < (o.s + s) * 1.02)) continue;
    pad.push({ x, z, r, s, turn: rand() * TAU });
  }
  const pads = instances(padMesh, pad.length);

  const curve = Array.from({ length: 20 }, (_, i) => { const s = i / 19; return new Vector3(0, s * 1 - 0.12 * s ** 5, 0.3 * s ** 2.6); });
  const reedMesh = MeshBuilder.CreateTube('reeds', { path: curve, radiusFunction: (i) => 0.012 * (1 - 0.6 * (i / 19)), tessellation: 7 }, scene);
  reedMesh.material = pbr('reeds', scene, { albedoColor: new Color3(0.05, 0.3, 0.28), emissiveColor: new Color3(0.0, 0.03, 0.035), roughness: 0.4 });
  const bulbMesh = MeshBuilder.CreateSphere('bulbs', { diameterX: 0.036, diameterY: 0.058, diameterZ: 0.036, segments: 10 }, scene);
  bulbMesh.bakeTransformIntoVertices(Matrix.Translation(0, 0.86, 0.305));
  const REEDS = 170, reed = [], bulbColors = new Float32Array(REEDS * 4);
  for (let i = 0; i < REEDS; i++) {
    // In tufts, high at the back and at the sides, low in front, so that they frame the flower.
    const tuft = Math.floor(i / 10), a = tuft * 2.39996 + 0.4, R = 4.3 + ((tuft * 0.618) % 1) * 4.5;
    let x = R * Math.sin(a) + (rand() - 0.5) * 1.1, z = R * Math.cos(a) + (rand() - 0.5) * 1.1;
    if (z < -3.2) z = 3.4 + rand() * 4;
    const back = smooth(-4, 5, z);
    reed.push({ x, z, r: Math.hypot(x, z), h: mix(1.0, 3.6, back) * (0.6 + 0.6 * rand()), turn: rand() * TAU, sway: rand() * TAU });
    const cyan = rand();
    bulbColors.set(cyan < 0.62 ? [0.08, 1.25, 1.45, 1] : cyan < 0.85 ? [1.7, 0.22, 1.1, 1] : [2.2, 0.95, 0.2, 1], i * 4);
  }
  bulbMesh.material = pbr('bulbs', scene, { unlit: true, albedoColor: new Color3(1, 1, 1) });
  const reeds = instances(reedMesh, REEDS), bulbs = instances(bulbMesh, REEDS, bulbColors);

  // ---------- koi that swim through the air ----------
  const FISH = 17, SU = 26, SV = 14, FINS = 5, FU = 8, FV = 8;
  const fishColors = new Float32Array(FISH * (SU + 1) * (SV + 1) * 4), fish = [];
  for (let f = 0; f < FISH; f++) {
    const k = f / FISH, gold = f % 3 === 1;
    fish.push({ a: k * TAU * 3.7, R: 1.35 + 0.95 * ((f * 0.618) % 1), y: 2.35 + 3.3 * ((f * 0.382 + 0.1) % 1), size: 0.8 + 0.5 * rand(), from: 2.7 + 1.35 * k, home: 6.95 + 0.55 * ((f * 0.754) % 1), p: rand() * TAU, wob: 0.18 + 0.2 * rand() });
    const spots = Array.from({ length: 5 }, () => [0.08 + 0.75 * rand(), rand() * SV, 0.09 + 0.09 * rand()]);
    for (let i = 0; i <= SU; i++) for (let j = 0; j <= SV; j++) {
      const s = i / SU, top = Math.sin((j / SV) * TAU);
      let patch = 0;
      for (const [ps, pj, pr] of spots) { const d = Math.abs(j - pj); patch = Math.max(patch, 1 - smooth(pr * 0.8, pr * 1.15, Math.hypot(s - ps, Math.min(d, SV - d) * 0.045))); }
      patch *= smooth(-0.6, 0.1, top);
      const base = gold ? [1, 0.52, 0.1] : [0.95, 0.9, 0.88], mark = gold ? [1, 0.85, 0.6] : [1, 0.2, 0.05];
      fishColors.set([mix(base[0], mark[0], patch), mix(base[1], mark[1], patch), mix(base[2], mark[2], patch), 1], ((f * (SU + 1) + i) * (SV + 1) + j) * 4);
    }
  }
  const finColors = new Float32Array(FISH * FINS * (FU + 1) * (FV + 1) * 4);
  for (let f = 0; f < FISH * FINS; f++) for (let i = 0; i <= FU; i++) for (let j = 0; j <= FV; j++)
    finColors.set([1, mix(0.62, 0.8, i / FU), mix(0.4, 0.78, i / FU), mix(0.95, 0.22, i / FU) * (0.8 + 0.2 * Math.cos(j * 3))], ((f * (FU + 1) + i) * (FV + 1) + j) * 4);
  const bodies = liveGrid('koi', scene, FISH, SU, SV, fishColors), fins = liveGrid('fins', scene, FISH * FINS, FU, FV, finColors);
  fins.mesh.hasVertexAlpha = true;
  const scales = pbr('scales', scene, { roughness: 0.28, metallic: 0.15, environmentIntensity: 1.5, emissiveColor: new Color3(0.05, 0.035, 0.03) });
  scales.clearCoat.isEnabled = true; scales.iridescence.isEnabled = true; scales.iridescence.intensity = 0.5;
  bodies.mesh.material = scales;
  fins.mesh.material = pbr('fins', scene, { roughness: 0.3, environmentIntensity: 1.6, emissiveColor: new Color3(0.16, 0.08, 0.06) });
  const eyeMesh = MeshBuilder.CreateSphere('eyes', { diameter: 2, segments: 10 }, scene);
  eyeMesh.material = pbr('eyes', scene, { albedoColor: new Color3(0.01, 0.01, 0.012), roughness: 0.08, environmentIntensity: 2 });
  const eyes = instances(eyeMesh, FISH * 2);
  const swimAt = (o, t, out) => {
    const e = smooth(o.from - 0.5, o.from + 1.7, t), x = smooth(o.home, o.home + 1.35, t);
    const a = o.a + 0.95 * t + 2.6 * x * x + 0.9 * e;
    const R = mix(2.9, o.R + o.wob * Math.sin(1.7 * t + o.p), e) * (1 - x * 0.985);
    out[0] = R * Math.cos(a); out[2] = R * Math.sin(a);
    out[1] = mix(mix(-1.1, o.y, e) + o.wob * Math.sin(1.3 * t + o.p * 2), 1.2, x);
    return x;
  };
  const shapeFish = (t) => {
    let o = 0, q = 0, e = 0;
    const p = [0, 0, 0], prev = [0, 0, 0];
    const X = new Float32Array(SU + 1), Y = new Float32Array(SU + 1), Z = new Float32Array(SU + 1), DX = new Float32Array(SU + 1), DY = new Float32Array(SU + 1), DZ = new Float32Array(SU + 1);
    for (const one of fish) {
      const x = swimAt(one, t, prev);
      const size = one.size * smooth(one.from - 0.15, one.from + 0.5, t) * (1 - smooth(0.45, 0.97, x));
      const seg = (1.25 * one.size) / SU;
      let cx = prev[0], cy = prev[1], cz = prev[2];
      for (let i = 0; i <= SU; i++) {
        swimAt(one, t - (i + 1) * 0.018, p);
        let dx = prev[0] - p[0], dy = prev[1] - p[1], dz = prev[2] - p[2];
        const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        const s = i / SU, swing = 0.13 * one.size * (0.15 + s * s) * Math.sin(t * 9 + one.p - s * 5.2), h = Math.hypot(dx, dz) || 1;
        X[i] = cx + (-dz / h) * swing; Y[i] = cy; Z[i] = cz + (dx / h) * swing;
        DX[i] = dx; DY[i] = dy; DZ[i] = dz;
        cx -= dx * seg; cy -= dy * seg; cz -= dz * seg;
        prev[0] = p[0]; prev[1] = p[1]; prev[2] = p[2];
      }
      // Shrink around the middle of the body.
      const k = size / one.size, mx = X[SU >> 1], my = Y[SU >> 1], mz = Z[SU >> 1];
      for (let i = 0; i <= SU; i++) { X[i] = mx + (X[i] - mx) * k; Y[i] = my + (Y[i] - my) * k; Z[i] = mz + (Z[i] - mz) * k; }
      const frame = (i) => { const h = Math.hypot(DX[i], DZ[i]) || 1; return [-DZ[i] / h, 0, DX[i] / h]; };
      for (let i = 0; i <= SU; i++) {
        const s = i / SU, [sx, , sz] = frame(i);
        // up = side x forward, kept upright
        let ux = -DY[i] * DX[i], uy = 1 - DY[i] * DY[i], uz = -DY[i] * DZ[i]; const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
        const fat = size * 0.155 * Math.pow(Math.sin(Math.PI * Math.pow(s * 0.965 + 0.002, 0.62)), 0.72) * (1 - 0.35 * s);
        if (i === 3) for (const side of [-1, 1]) eyes.set(e++, X[i] + sx * side * fat * 0.74 + ux * fat * 0.3, Y[i] + uy * fat * 0.3, Z[i] + sz * side * fat * 0.74 + uz * fat * 0.3, 0, 0, 0, Math.max(size * 0.021, 1e-5));
        for (let j = 0; j <= SV; j++) {
          const a = (j / SV) * TAU, c = Math.cos(a) * fat * 0.78, v = Math.sin(a) * fat * 1.12;
          bodies.positions[o++] = X[i] + sx * c + ux * v; bodies.positions[o++] = Y[i] + uy * v; bodies.positions[o++] = Z[i] + sz * c + uz * v;
        }
      }
      // Fins: tail (two lobes in one fan), back, two at the chest, belly. Soft veils that trail behind.
      const sheet = (at, spread, length, lean, side, wide) => {
        const [sx, , sz] = frame(at);
        for (let i = 0; i <= FU; i++) for (let j = 0; j <= FV; j++) {
          const u = i / FU, v = j / FV - 0.5, wave = 0.09 * size * u * Math.sin(t * 9 + one.p - 5.2 * (at / SU) - u * 2.4 + v * 2);
          const back = size * (length * u * (1 - lean * 0.2) * (side === 0 && spread > 1 ? 0.72 + 1.1 * Math.abs(v) : 1) - (spread > 1 ? 0 : v * wide));
          const high = size * (spread > 1 ? v * (0.09 + 1.0 * u ** 0.8 * 0.55) : lean * (0.1 + length * 0.75 * u * (1 - 0.7 * Math.max(0, v))));
          const outw = size * side * (0.07 + length * 0.85 * u) + wave;
          fins.positions[q++] = X[at] - DX[at] * back + sx * outw;
          fins.positions[q++] = Y[at] - DY[at] * back + high;
          fins.positions[q++] = Z[at] - DZ[at] * back + sz * outw;
        }
      };
      sheet(SU - 1, 2, 0.62, 0, 0, 0);
      sheet(11, 0, 0.27, 1, 0, 0.42);
      sheet(7, 0, 0.36, -0.35, 1, 0.16);
      sheet(7, 0, 0.36, -0.35, -1, 0.16);
      sheet(17, 0, 0.2, -0.8, 0, 0.16);
    }
    bodies.update(true); fins.update(false); eyes.flush();
  };

  // ---------- sparks ----------
  const SPARKS = 300, sparkColors = new Float32Array(SPARKS * 4);
  const spark = Array.from({ length: SPARKS }, (_, i) => {
    sparkColors.set(rand() < 0.65 ? [3.4, 1.7, 0.5, 1] : [0.5, 2.4, 2.8, 1], i * 4);
    return { a: rand() * TAU, R: 0.5 + 4.2 * rand() ** 0.8, y: 0.3 + 6.2 * rand(), s: 0.01 + 0.022 * rand() ** 2, p: rand() * TAU, q: rand() * TAU, from: 2.6 + rand() * 2.2, home: 7 + rand() * 0.8, turn: 1 + Math.floor(rand() * 2) };
  });
  const sparkMesh = MeshBuilder.CreateIcoSphere('sparks', { radius: 1, subdivisions: 2 }, scene);
  sparkMesh.material = pbr('sparks', scene, { unlit: true });
  const sparks = instances(sparkMesh, SPARKS, sparkColors);

  // ---------- who casts, who mirrors ----------
  for (const b of big) { shadows.addShadowCaster(b.grid.mesh); b.grid.mesh.receiveShadows = true; }
  for (const m of [bodies.mesh, podMesh]) { shadows.addShadowCaster(m); m.receiveShadows = true; }
  heart.excludedMeshes = [shell.mesh, core.mesh];
  mirror.renderList = scene.meshes.filter((m) => m !== lakeMesh);

  // ---------- post: MSAA, bloom, depth of field, ACES ----------
  const post = new DefaultRenderingPipeline('post', true, scene, [camera]);
  post.samples = 4;
  post.bloomEnabled = true; post.bloomThreshold = 0.75; post.bloomWeight = 0.55; post.bloomKernel = 110; post.bloomScale = 0.5;
  post.depthOfFieldEnabled = true; post.depthOfFieldBlurLevel = DepthOfFieldEffectBlurLevel.Medium;
  post.depthOfField.focalLength = 100; post.depthOfField.fStop = 1.9;
  post.imageProcessing.toneMappingEnabled = true; post.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  post.imageProcessing.exposure = 1.25; post.imageProcessing.contrast = 1.12;
  post.imageProcessing.vignetteEnabled = true; post.imageProcessing.vignetteWeight = 2.2; post.imageProcessing.vignetteColor = new Color4(0, 0, 0.02, 0);
  post.imageProcessing.imageProcessingConfiguration.ditheringEnabled = true; post.imageProcessing.imageProcessingConfiguration.ditheringIntensity = 1 / 255;

  const target = new Vector3(), middle = new Vector3(), ringData = new Float32Array(32), warm = new Color3();
  function draw(t) {
    t = ((t % 10) + 10) % 10;
    const phase = (t / 10) * TAU, list = packets(t);
    ringData.fill(0);
    for (let i = 0; i < 8; i++) ringData.set(list[i] ?? [0, 0, 1, 1], i * 4);
    const grown = smooth(2.6, 5.2, t) * (1 - smooth(6.9, 8.5, t));

    // Camera: swings around the scene and follows the drop.
    const swing = 0.42 * Math.sin(phase - 0.5) + 0.1 * Math.sin(2 * phase), dist = camDist(t);
    camera.position.set(Math.sin(swing) * dist, camY(t), -Math.cos(swing) * dist);
    camera.setTarget(target.set(0, lookY(t), 0));
    camera.computeWorldMatrix(true);
    post.depthOfField.focusDistance = 1000 * (Math.hypot(dist, camY(t) - lookY(t)) - 0.4 * grown);

    // Drop.
    const y = dropY(t), size = dropSize(t), alive = t < 1.35 || t > 8.0;
    const pull = clamp(-dropSpeed(t) / 9, -0.6, 0.75);
    shell.mesh.visibility = 1;
    shapeDrop(shell, alive ? y : -30, 0.58 * size, pull);
    shapeDrop(core, alive ? y : -30, 0.57 * size, pull);
    ember.setVector3('eye', camera.position); ember.setFloat('phase', phase); ember.setVector3('middle', middle.set(0, y, 0));

    // Splash.
    liquid.setVector3('eye', camera.position); liquid.setFloat('warmth', 1 - 0.55 * smooth(1.4, 2.4, t) + 0.5 * smooth(8, 8.4, t));
    const x = t - 1.02;
    crown.mesh.setEnabled(true);
    if (x > 0 && x < 0.95) shapeCrown(x); else { crown.positions.fill(-30); crown.update(true); }
    const jetUp = smooth(1.5, 2.0, t) * (1 - smooth(1.95, 2.5, t)), pulled = smooth(8.1, 8.6, t) * (1 - smooth(8.55, 9.0, t));
    if (jetUp > 0.001) shapeJet(2.0 * jetUp, 0.3 * jetUp ** 0.5, 0.7);
    else if (pulled > 0.001) shapeJet(1.35 * pulled, 0.12 * pulled ** 0.5, 0);
    else { jet.positions.fill(-30); jet.update(true); }
    bead.forEach((b, i) => {
      const s = x - b.from;
      if (s <= 0 || s > 2) return beads.set(i, 0, -30, 0, 0, 0, 0, 0);
      const start = b.tip ? crownAt(b.from) : { R: 0.45, H: 0 };
      const r = start.R * (b.tip ? 1.3 : 1) + b.out * s, h = start.H * (b.tip ? 1.1 : 0) + (b.tip ? b.up * 0.6 : b.up) * s - 4.2 * s * s;
      const k = b.size * smooth(0, 0.1, s) * smooth(-0.15, 0.05, h);
      beads.set(i, r * Math.cos(b.a), h, r * Math.sin(b.a), 0, 0, 0, k, k * 1.15, k);
    });
    beads.flush();

    // Main flower: rises as a bud through the jet, opens from outside in, closes from inside out.
    const bud = smooth(1.85, 3.2, t), melt = smooth(7.9, 8.65, t);
    const scale = mix(0.35, 1.04, bud) * (1 - melt), base = mix(-1.45, 0.12, bud) + 0.83 * melt + waveAt(list, 0.4, 0) * 0.3;
    const spin = 0.35 * smooth(2, 6, t) + 1.5 * smooth(6.8, 8.7, t);
    const openOf = (k) => smooth(2.85 + k * 0.32, 4.8 + k * 0.4, t) * (1 - smooth(6.75 + (4 - k) * 0.1, 7.95 + (4 - k) * 0.06, t));
    for (const { ring, grid, set, k } of big) {
      const o = openOf(k);
      bendPetal(grid, ring, o * (1 + 0.035 * Math.sin(3 * phase + k)));
      for (let i = 0; i < ring.n; i++) {
        const s = scale * (1 - 0.05 * ((i * 7 + k) % 3) * o);
        set.set(i, 0, base + 0.05 * k * scale, 0, (i / ring.n) * TAU + ring.turn * 2 + spin * (1 + k * 0.12), 0.03 * o * Math.sin(2 * phase + i * 1.7 + k), 0, s);
      }
      set.flush();
    }
    const inside = openOf(3);
    podMesh.position.set(0, base + 0.42 * scale, 0); podMesh.scaling.setAll(Math.max(scale, 1e-4));
    stamen.forEach((s, i) => {
      const lean = s.lean * mix(0.25, 1.25, inside) + 0.04 * Math.sin(3 * phase + i), k = s.s * scale * mix(0.6, 1, inside);
      for (const set of [threads, anthers]) set.set(i, 0.17 * scale * Math.sin(s.a + spin), base + 0.22 * scale, 0.17 * scale * Math.cos(s.a + spin), s.a + spin, lean, 0, k);
    });
    threads.flush(); anthers.flush();

    // Everything on the water arrives with the rings and leaves towards the middle.
    const alives = (r) => { const g = smooth(1.75 + r * 0.24, 3.05 + r * 0.24, t); return backOut(g) * (1 - smooth(6.75 + (12 - r) * 0.07, 7.75 + (12 - r) * 0.07, t)); };
    pad.forEach((o, i) => {
      const k = alives(o.r), away = 1 - smooth(6.9, 8.6, t) * 0.35, px = o.x * away, pz = o.z * away, h = waveAt(list, px, pz);
      const tx = (waveAt(list, px + 0.25, pz) - waveAt(list, px - 0.25, pz)) / 0.5, tz = (waveAt(list, px, pz + 0.25) - waveAt(list, px, pz - 0.25)) / 0.5;
      const c = Math.cos(o.turn), s = Math.sin(o.turn);
      pads.set(i, px, h + 0.07 - 0.16 * (1 - clamp(k)), pz, o.turn, -(tx * s + tz * c), tx * c - tz * s, Math.max(o.s * k, 1e-5));
      if (i < small.length) small[i].now = [px, h + 0.1, pz, k];
    });
    pads.flush();
    const openSmall = smooth(3.4, 5.4, t) * (1 - smooth(6.7, 7.8, t));
    for (const { ring, grid, set, k } of little) {
      bendPetal(grid, ring, openSmall * (0.92 + 0.04 * Math.sin(2 * phase + k)));
      small.forEach((o, f) => { for (let i = 0; i < ring.n; i++) set.set(f * ring.n + i, o.now[0], o.now[1], o.now[2], (i / ring.n) * TAU + ring.turn + o.turn, 0, 0, Math.max(o.s * o.now[3], 1e-5)); });
      set.flush();
    }
    small.forEach((o, i) => lamps.set(i, o.now[0], o.now[1] + 0.35 * o.s * o.now[3], o.now[2], 0, 0, 0, Math.max(0.26 * o.s * o.now[3] * (0.3 + 0.7 * openSmall), 1e-5)));
    lamps.flush();
    reed.forEach((o, i) => {
      const k = Math.max(o.h * alives(o.r + 1), 1e-5), a = 0.05 * Math.sin(2 * phase + o.sway) + 0.03 * Math.sin(5 * phase + o.sway * 2);
      for (const set of [reeds, bulbs]) set.set(i, o.x, -0.05, o.z, o.turn, a, a * 0.6, k);
    });
    reeds.flush(); bulbs.flush();

    shapeFish(t);
    spark.forEach((o, i) => {
      const e = smooth(o.from, o.from + 1.5, t), back = smooth(o.home, o.home + 1.4, t), a = o.a + o.turn * phase * 0.5 + 3 * back;
      const R = mix(mix(0.2, o.R, e), 0, back), h = mix(mix(0.6, o.y + 0.3 * Math.sin(3 * phase + o.p), e), dropY(Math.max(t, 8.0)), back);
      sparks.set(i, R * Math.cos(a), h, R * Math.sin(a), 0, 0, 0, Math.max(o.s * e * (1 - smooth(0.8, 1, back)) * (0.75 + 0.25 * Math.sin(7 * phase + o.q)), 1e-5));
    });
    sparks.flush();

    // The light: falls with the drop, burns under water, becomes the heart of the flower and returns.
    const dive = smooth(0.95, 1.2, t) * (1 - smooth(8.0, 8.6, t)), flower = smooth(1.6, 3.2, t) * (1 - smooth(7.9, 8.5, t));
    heart.position.set(0, mix(mix(t < 1.6 || t > 8 ? y : -1, 0.35, dive), base + 0.95 * Math.max(scale, 0.3), flower), 0);
    heart.intensity = mix(18, mix(2.6, 13, inside) * Math.min(1, 0.06 + scale * scale), flower) - 9 * Math.exp(-(((t - 1.15) / 0.22) ** 2)) + 1.5 * Math.exp(-(((t - 8.45) / 0.35) ** 2)) + 1.2 * Math.sin(4 * phase) * flower;
    warm.set(1, 0.5, 0.18).scaleToRef((mix(18, 13, flower) + 9 * Math.exp(-(((t - 1.15) / 0.22) ** 2))) / 20, warm);
    lake.setVector3('heart', heart.position); lake.setColor3('heartColor', warm);
    lake.setFloat('submerged', smooth(0.98, 1.2, t) * (1 - smooth(1.9, 3.6, t)) + 0.6 * smooth(7.6, 8.3, t) * (1 - smooth(8.4, 9.3, t)));
    lake.setArray4('rings', ringData); lake.setVector3('eye', camera.position); lake.setFloat('phase', phase); lake.setFloat('bloomed', grown);
    night.setFloat('phase', phase); night.setFloat('bloomed', grown);
    scene.render();
  }
  draw(5);
  await scene.whenReadyAsync();
  for (const t of [0.5, 1.4, 5, 8.4, 0]) draw(t);
  return { canvas, draw };
}
