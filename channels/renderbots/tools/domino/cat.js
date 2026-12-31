/** An orange kitten lying in wait: fur from many thin shells, eyes that can swallow the camera. Metres. */
import * as THREE from 'three';

export const ORANGE = new THREE.Color('#e8862e');
export const STRIPE = new THREE.Color('#a8480f');
export const WHITE = new THREE.Color('#fff3e2');
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => Math.min(1, Math.max(0, (k - a) / (b - a)));

/**
 * Fur on any shape: the shape itself plus shells, whose hairs get thinner and lighter towards the tip.
 * `bends`: the shape moves. Its attribute `rest` keeps every hair in its place, `coat` holds length and root shade per point.
 */
export function furry(
  geometry,
  paint,
  { long = 0.004, dense = 1500, layers: few = 22, droop = 0.3, root = 0.42, bends = false } = {},
) {
  // In 4K the shells show as little steps, so such a film asks for more of them.
  const layers = Math.round(few * (window.fineFur ?? 1));
  const at = geometry.attributes.position;
  const colours = new Float32Array(at.count * 3);
  const p = v();
  for (let i = 0; i < at.count; i++) paint(p.fromBufferAttribute(at, i)).toArray(colours, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const group = new THREE.Group();
  const skin = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      color: root > 0.6 || bends ? '#e6d8c8' : '#8a6a50',
      roughness: 1,
    }),
  );
  skin.castShadow = skin.receiveShadow = true;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  // Without its own key Three.js would hand out the program of a coat that does not move.
  if (bends) material.customProgramCacheKey = () => `bends ${layers}`;
  material.onBeforeCompile = (s) => {
    s.uniforms.hairs = { value: long };
    s.uniforms.dense = { value: dense };
    s.uniforms.droop = { value: droop };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vShell; varying vec3 vRoot; uniform float hairs, droop;' +
          (bends ? ' attribute vec3 rest; attribute vec2 coat; varying float vShade;' : ''),
      )
      .replace(
        '#include <begin_vertex>',
        `vShell = (float(gl_InstanceID) + 1.) / ${layers.toFixed(1)}; vRoot = ${bends ? 'rest; vShade = coat.y' : 'position'};
        vec3 transformed = position + normalize(normal + vec3(0., -droop, 0.) * vShell * vShell) * hairs${bends ? ' * coat.x' : ''} * vShell;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vShell; varying vec3 vRoot; uniform float dense;${bends ? ' varying float vShade;' : ''}
        float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 g = vRoot * dense; float hair = 0.;
        vec3 c0 = floor(g);
        for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
          vec3 c = c0 + vec3(x,y,z);
          // Too far away for any hair of this cell, whatever its root and length are.
          if (length(max(max(c - g, g - c - 1.), 0.)) >= .62*(1. - vShell)) continue;
          float a = h31(c), b = h31(c+17.3), d = h31(c+41.7);
          float top = .45 + .55*h31(c+7.7);
          float r = .62*(1. - vShell/top);
          if (r > 0. && distance(g, c + vec3(a,b,d)) < r) hair = max(hair, .88 + .24*a);
        }
        if (hair == 0.) discard;
        diffuseColor.rgb *= hair * mix(${bends ? 'vShade' : root.toFixed(2)}, 1.12, vShell);`,
      );
  };
  const shells = new THREE.InstancedMesh(geometry, material, layers);
  for (let i = 0; i < layers; i++) shells.setMatrixAt(i, new THREE.Matrix4());
  shells.receiveShadow = true;
  shells.frustumCulled = false;
  group.add(skin, shells);
  return group;
}

const ball = (x, y, z, sx, sy, sz, n = 48) =>
  new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z);

function eyeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const iris = g.createRadialGradient(512, 512, 130, 512, 512, 440);
  iris.addColorStop(0, '#d8f06a');
  iris.addColorStop(0.45, '#7fc13c');
  iris.addColorStop(0.85, '#2f7a2c');
  iris.addColorStop(1, '#0c2410');
  g.fillStyle = '#0a120a';
  g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = iris;
  g.beginPath();
  g.arc(512, 512, 440, 0, 7);
  g.fill();
  for (let i = 0; i < 260; i++) {
    const a = i * 2.39996;
    g.strokeStyle = i % 2 ? 'rgba(240,255,170,.16)' : 'rgba(10,50,10,.2)';
    g.lineWidth = 2 + (i % 5);
    g.beginPath();
    g.moveTo(512 + Math.cos(a) * 200, 512 + Math.sin(a) * 200);
    g.lineTo(
      512 + Math.cos(a + 0.03) * (360 + (i % 7) * 12),
      512 + Math.sin(a + 0.03) * (360 + (i % 7) * 12),
    );
    g.stroke();
  }
  g.fillStyle = '#000';
  g.beginPath();
  g.ellipse(512, 512, 225, 262, 0, 0, 7);
  g.fill();
  // The gleam is painted: many lamps light a picture, and each would leave its own dot.
  g.fillStyle = '#fff';
  for (const [x, y, r] of [
    [330, 300, 74],
    [690, 735, 34],
  ]) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const wet = (more) => {
  const m = new THREE.MeshPhysicalMaterial({
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 0.4,
    ...more,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      'reflectedLight.directSpecular = vec3(0.); clearcoatSpecularDirect = vec3(0.);\n#include <lights_fragment_end>',
    );
  };
  return m;
};

/** The head looks along +z of its own group; its middle is the origin. `fine`: how many times finer its hair is, for a giant. `rough`: a lighter one for the background. */
export function head(fine = 1, rough = false) {
  const n = rough ? 0.4 : 1;
  const layers = rough ? 9 : 22;
  const group = new THREE.Group();
  const face = (p) => {
    const muzzle = 1 - mix(0.011, 0.02, Math.hypot(p.x, (p.y + 0.011) * 1.1, (p.z - 0.036) * 0.7));
    const blaze =
      p.z > 0
        ? (1 - mix(0.002, 0.007, Math.abs(p.x))) *
          mix(-0.01, 0.004, p.y) *
          (1 - mix(0.012, 0.03, p.y))
        : 0;
    const lines = Math.sin(p.x * 900 + Math.sin(p.y * 260) * 0.8);
    const top = mix(0.012, 0.022, p.y) * mix(-0.1, 0.5, lines);
    const side = mix(0.024, 0.032, Math.abs(p.x)) * mix(0, 0.6, Math.sin(p.y * 620 + p.z * 200));
    return ORANGE.clone()
      .lerp(STRIPE, Math.max(top, side) * 0.85)
      .lerp(WHITE, Math.max(muzzle, blaze * 0.9, mix(0.02, 0.034, -p.y)));
  };
  // One closed shape: a round skull with cheeks, a short muzzle and hollows for the eyes.
  const skull = new THREE.SphereGeometry(1, Math.round(128 * n), Math.round(96 * n));
  const at = skull.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const p = v().fromBufferAttribute(at, i);
    const front = Math.max(0, p.z);
    const muzzle = Math.exp(-((p.x / 0.36) ** 2) - ((p.y + 0.3) / 0.27) ** 2) * front;
    const cheeks =
      Math.exp(-(((Math.abs(p.x) - 0.62) / 0.35) ** 2) - ((p.y + 0.3) / 0.4) ** 2) * 0.12;
    const hollow =
      Math.exp(-(((Math.abs(p.x) - 0.4) / 0.24) ** 2) - ((p.y - 0.06) / 0.24) ** 2) * front;
    const r = 1 + 0.27 * muzzle + cheeks - 0.17 * hollow;
    p.multiplyScalar(r);
    at.setXYZ(i, p.x * 0.043, p.y * 0.036, p.z * 0.036);
  }
  skull.computeVertexNormals();
  group.add(furry(skull, face, { long: 0.0042 / fine, dense: 1500 * fine, layers }));
  const eyes = [];
  const map = eyeTexture();
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.0112, 64, 48),
      wet({ color: '#000', roughness: 0.1 }),
    );
    // The iris is a cap that sits on the ball, so its picture is not bent.
    const cap = new THREE.SphereGeometry(0.01125, 64, 32, 0, Math.PI * 2, 0, 1.05);
    const uv = cap.attributes.uv;
    const pos = cap.attributes.position;
    const rim = 0.01125 * Math.sin(1.05);
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + (pos.getX(i) / rim) * 0.5, 0.5 - (pos.getZ(i) / rim) * 0.5);
    cap.rotateX(Math.PI / 2);
    const iris = new THREE.Mesh(
      cap,
      wet({
        map,
        roughness: 0.25,
        emissiveMap: map,
        emissive: '#ffffff',
        emissiveIntensity: 0.22,
      }),
    );
    eye.add(iris);
    eye.position.set(side * 0.0172, 0.003, 0.0262);
    eye.rotation.set(0.1, side * 0.13, 0);
    group.add(eye);
    eyes.push(eye);
    const cone = new THREE.ConeGeometry(0.0145, 0.031, 40, 12).translate(0, 0.0155, 0);
    const c = cone.attributes.position;
    for (let i = 0; i < c.count; i++) {
      const bulge = Math.sin((c.getY(i) / 0.031) * Math.PI) * 0.0022;
      const r = Math.hypot(c.getX(i), c.getZ(i)) || 1;
      c.setXYZ(
        i,
        c.getX(i) * (1 + bulge / r),
        c.getY(i),
        c.getZ(i) * 0.42 - (c.getZ(i) > 0 ? 0.004 * (1 - c.getY(i) / 0.031) : 0),
      );
    }
    cone.computeVertexNormals();
    const pink = new THREE.Color('#f0a08c');
    const ear = furry(
      cone,
      (p) =>
        ORANGE.clone().lerp(
          pink,
          p.z > 0.0004 && Math.abs(p.x) < 0.0085 * (1 - p.y / 0.03) ? 0.85 : 0,
        ),
      { long: 0.0026 / fine, dense: 1900 * fine, layers: 14 },
    );
    ear.position.set(side * 0.0265, 0.0225, 0.002);
    ear.rotation.set(0.12, side * 0.35, -side * 0.42);
    group.add(ear);
    const hairs = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.4 });
    for (let i = 0; i < 4; i++) {
      const curve = new THREE.QuadraticBezierCurve3(
        v(side * 0.009, -0.009 - i * 0.0018, 0.043),
        v(side * 0.032, -0.004 - i * 0.0045, 0.048),
        v(side * (0.056 - i * 0.002), -0.008 - i * 0.008, 0.036),
      );
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.00022, 5), hairs));
    }
  }
  const nose = new THREE.Mesh(
    ball(0, -0.0045, 0.0478, 0.0036, 0.0025, 0.0024, 24),
    new THREE.MeshPhysicalMaterial({ color: '#e8707a', roughness: 0.35, clearcoat: 0.6 }),
  );
  group.add(nose);
  return { group, eyes };
}

export function makeCat() {
  const cat = new THREE.Group();
  const coat = (p) => {
    const lines = Math.sin(p.z * 330 + Math.sin(p.x * 90) * 1.2);
    return ORANGE.clone()
      .lerp(STRIPE, mix(0.1, 0.7, lines) * 0.8)
      .lerp(WHITE, mix(0.02, 0.045, -p.y));
  };
  // Lying in wait: chest low, back round, tail up. It looks along +z of its own group.
  const body = new THREE.Group();
  const trunk = furry(ball(0, 0, 0, 0.046, 0.042, 0.09, 72), coat, { long: 0.006, dense: 1000 });
  trunk.position.set(0, 0.046, -0.105);
  trunk.rotation.x = 0.16;
  const rump = furry(ball(0, 0, 0, 0.055, 0.052, 0.058, 64), coat, { long: 0.006, dense: 1000 });
  rump.position.set(0, 0.058, -0.165);
  const tail = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      v(0, 0.07, -0.21),
      v(0.01, 0.12, -0.25),
      v(0.035, 0.18, -0.24),
      v(0.02, 0.23, -0.21),
    ]),
    40,
    0.0095,
    16,
  );
  body.add(
    trunk,
    rump,
    furry(tail, (p) => ORANGE.clone().lerp(STRIPE, mix(0, 0.5, Math.sin(p.y * 260))), {
      long: 0.005,
      dense: 1100,
    }),
  );
  const other = furry(ball(0, 0, 0, 0.011, 0.0085, 0.02), () => WHITE.clone(), {
    long: 0.002,
    dense: 2200,
  });
  other.position.set(0.03, 0.008, 0.012);
  body.add(other);
  const { group: face, eyes } = head();
  face.position.set(0, 0.056, 0);
  face.rotation.x = 0.2;
  cat.add(body, face);

  // The paw is posed from outside: it reaches from the shoulder to any point.
  const paw = new THREE.Group();
  const white = () => WHITE.clone();
  const fine = { long: 0.0012, dense: 5200, layers: 18, droop: 0.1, root: 0.74 };
  paw.add(furry(ball(0, 0.0012, -0.0035, 0.0066, 0.0052, 0.0075), white, fine));
  for (const [x, z] of [
    [-0.0048, 0.0018],
    [-0.0017, 0.0042],
    [0.0017, 0.0042],
    [0.0048, 0.0018],
  ])
    paw.add(furry(ball(x, 0, z, 0.0023, 0.0031, 0.0036, 32), white, { ...fine, long: 0.0008 }));
  const pads = new THREE.MeshStandardMaterial({ color: '#f08a94', roughness: 0.55 });
  for (const [x, z] of [
    [-0.0048, 0.002],
    [-0.0017, 0.0044],
    [0.0017, 0.0044],
    [0.0048, 0.002],
  ])
    paw.add(new THREE.Mesh(ball(x, -0.0027, z, 0.0013, 0.0011, 0.0019, 24), pads));
  paw.add(new THREE.Mesh(ball(0, -0.0032, -0.0035, 0.0032, 0.0015, 0.0026, 24), pads));
  const arm = furry(
    new THREE.CylinderGeometry(0.0062, 0.0105, 1, 40, 60, true)
      .rotateX(Math.PI / 2)
      .translate(0, 0, -0.5),
    (p) =>
      WHITE.clone()
        .lerp(ORANGE, mix(-0.2, -0.32, p.z))
        .lerp(STRIPE, p.z < -0.32 ? 0.7 * mix(0.3, 0.8, Math.sin(p.z * 34)) : 0),
    { ...fine, long: 0.0016, dense: 3400 },
  );
  return { cat, eyes, paw, arm };
}
