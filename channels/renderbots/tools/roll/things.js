/** The glass ball with its cushion, the stones, the canyon and the sky. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { group, lathe, mesh, std } from '/kit/solids.js';
import { clamp, hash, lerp, smooth, v } from '/kit/studio.js';
import { LIE, R, STONE } from './model.mjs';

const noise = (x, y) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [f, g] = [smooth(0, 1, x - i), smooth(0, 1, y - j)];
  return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g);
};

/** Clear in the middle, bright at the rim. Paw prints all around and two dashed bands of colour show that it rolls. */
export function glass() {
  const skin = (side) => {
    const m = new THREE.MeshPhysicalMaterial({
      color: '#eaf6ff',
      roughness: 0.02,
      metalness: 0,
      transparent: true,
      depthWrite: false,
      side,
      envMapIntensity: side === THREE.BackSide ? 0.5 : 1.3,
    });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 4.);
        float shine = clamp(dot(outgoingLight, vec3(.3)) - .55, 0., 1.);
        diffuseColor.a = ${side === THREE.BackSide ? '.01 + .2*rim' : '.012 + .75*rim + .3*shine'};
        #include <opaque_fragment>`,
      );
    };
    return m;
  };
  const back = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), skin(THREE.BackSide));
  const front = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), skin(THREE.FrontSide));
  back.renderOrder = 1;
  front.renderOrder = 5;
  // All around the ball, and fainter on the near side, so that one always sees her face; the axis of the ball is z.
  const prints = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  for (const [x, y, a, b] of [
    [128, 165, 58, 46],
    [52, 100, 24, 31],
    [102, 58, 25, 34],
    [156, 58, 25, 34],
    [205, 100, 24, 31],
  ]) {
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, 7);
    g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 8;
  const etched = new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    opacity: 0.62,
    roughness: 0.6,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fainter = (m, near) => {
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `if (gl_FrontFacing) diffuseColor.a *= mix(.8, ${near.toFixed(2)}, smoothstep(.62, .92, abs(dot(normalize(normal), normalize(vViewPosition)))));
        #include <opaque_fragment>`,
      );
    };
    m.customProgramCacheKey = () => `near${near}`;
  };
  fainter(etched, 0.22);
  const COUNT = 18;
  for (let i = 0; i < COUNT; i++) {
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const row = Math.asin(clamp(((i + 0.5) / COUNT) * 2 - 1, -0.94, 0.94));
    // A small piece of the ball itself, so that the print lies on the glass.
    const piece = new THREE.PlaneGeometry(0.34, 0.34, 8, 8);
    const at = piece.attributes.position;
    const out = v(Math.cos(a) * Math.cos(row), Math.sin(a) * Math.cos(row), Math.sin(row));
    const way = v(-Math.sin(a), Math.cos(a), 0);
    const over = v().crossVectors(way, out);
    for (let k = 0; k < at.count; k++) {
      const p = out.clone().addScaledVector(over, at.getX(k)).addScaledVector(way, at.getY(k));
      p.normalize().multiplyScalar(R * 1.004);
      at.setXYZ(k, p.x, p.y, p.z);
    }
    piece.computeVertexNormals();
    const print = new THREE.Mesh(piece, etched);
    print.renderOrder = 6;
    prints.add(print);
  }
  for (const [side, colours] of [
    [1, ['#2fc4b2', '#ffd05a']],
    [-1, ['#ffd05a', '#2fc4b2']],
  ])
    for (let i = 0; i < 6; i++) {
      const m = new THREE.MeshStandardMaterial({
        color: colours[i % 2],
        transparent: true,
        opacity: 0.62,
        roughness: 0.4,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      fainter(m, 0.2);
      const at = Math.PI / 2 - side * 0.66;
      const dash = new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.003, 24, 4, (i / 6) * Math.PI * 2, 0.72, at - 0.05, 0.1),
        m,
      );
      dash.rotation.x = Math.PI / 2;
      dash.renderOrder = 6;
      prints.add(dash);
    }
  return { back, front, prints };
}

/** Lies in the lowest part of the ball without touching the glass; its top is LIE above the lowest point. */
export function cushion() {
  const r = R - 0.03;
  const list = [];
  const low = -r;
  const top = LIE - R;
  for (let i = 0; i <= 16; i++) {
    const y = lerp(low, top - 0.05, i / 16);
    list.push([Math.sqrt(Math.max(0, r * r - y * y)) * (i > 13 ? 0.995 : 1), y]);
  }
  const wide = list.at(-1)[0];
  list.push(
    [wide - 0.006, top - 0.022],
    [wide - 0.035, top - 0.004],
    [wide - 0.08, top],
    [0, top - 0.004],
  );
  const m = mesh(
    lathe(list, 72),
    std('#2f8f9d', { roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#8fe3ea') }),
  );
  const cord = mesh(
    new THREE.TorusGeometry(wide - 0.022, 0.018, 12, 90).rotateX(Math.PI / 2),
    std('#ffd76a', { roughness: 0.5 }),
  );
  cord.position.y = top - 0.028;
  return group(m, cord);
}

/** Pores and cracks of the stone, as heights. */
const pores = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const d = g.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) {
    const [x, y] = [i % 512, Math.floor(i / 512)];
    const crack = Math.abs(noise(x / 90, y / 90) + 0.35 * noise(x / 22, y / 22) - 0.68);
    const h =
      150 +
      70 * (noise(x / 9, y / 9) - 0.5) +
      60 * (noise(x / 3, y / 3) - 0.5) -
      110 * smooth(0.014, 0, crack);
    d.data.set([h, h, h, 255], i * 4);
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
})();
/** A flat slab of sandstone with a little moss. Its top is y = 0. */
export function slab(id) {
  const g = new RoundedBoxGeometry(STONE.long, STONE.thick, STONE.wide, 10, 0.085);
  const at = g.attributes.position;
  const colour = new Float32Array(at.count * 3);
  const sand = new THREE.Color().setHSL(
    0.085 + 0.015 * hash(id, 3),
    0.34,
    0.66 + 0.05 * hash(id, 5),
  );
  const dark = sand.clone().multiplyScalar(0.6);
  const moss = new THREE.Color('#4c8f2c');
  const c = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const n =
      0.6 * noise(x * 5 + id * 9, z * 5 + y * 7) +
      0.4 * noise(x * 17 + id * 5, z * 17 + y * 23) -
      0.5;
    const edge = smooth(0.55, 0.72, Math.max(Math.abs(x) / 0.98, Math.abs(z) * 0.755));
    // Never further out than the box itself: the test counts with the box.
    at.setXYZ(
      i,
      x * (1 - 0.035 * (n + 0.5)),
      y > 0 ? y : y * (1 - 0.25 * (n + 0.5)),
      z * (1 - 0.03 * (n + 0.5)),
    );
    c.copy(sand)
      .lerp(dark, 0.55 * smooth(0.05, -0.2, y) + 1.1 * Math.max(0, n))
      .lerp(moss, edge * smooth(0.05, 0.3, n + 0.12) * (y > 0 ? 0.9 : 0.35));
    c.toArray(colour, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.computeVertexNormals();
  g.translate(0, -STONE.thick / 2, 0);
  return group(
    mesh(
      g,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.9,
        map: pores,
        bumpMap: pores,
        bumpScale: 2.2,
      }),
    ),
  );
}

export const DEPTH = 150;
/** How far the rock stands from the middle, for a place along it and a height (0 is the path). */
const wall = (x, y, side) => {
  const k = clamp(-y / DEPTH);
  const ledge = Math.floor(k * 5 + noise(x * 0.02, side * 7) * 1.2) / 5;
  return (
    lerp(46, 24, lerp(k, ledge, 0.88) ** 0.8) +
    10 * (noise(x * 0.03 + side * 31, y * 0.012) - 0.5) +
    6 * (noise(x * 0.16 + side * 17, y * 0.06) - 0.5) +
    4 * (noise(x * 0.42 + side * 3, y * 0.07) - 0.5) +
    side * (7 * Math.sin(x * 0.021) + 0.0013 * x * x)
  );
};
/** A deep canyon along x, with a small river at the bottom, trees on its ledges and mist that grows with the depth. */
export function canyon(mist) {
  const all = new THREE.Group();
  const deep = (m) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.mist = { value: mist };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vDeep;')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 dw = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
          dw = instanceMatrix * dw;
          #endif
          vDeep = -(modelMatrix * dw).y;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vDeep; uniform vec3 mist;')
        .replace(
          '#include <opaque_fragment>',
          `outgoingLight = mix(outgoingLight, mist, .9*smoothstep(6., 110., vDeep));
          #include <opaque_fragment>`,
        );
    };
    return m;
  };
  const bands = ['#8d749d', '#9a82a8', '#846b96', '#a48bb0', '#7e6690', '#927aa2'].map(
    (c) => new THREE.Color(c),
  );
  const [nx, ny] = [700, 200];
  const [x0, x1, top] = [-330, 330, 16];
  const c = new THREE.Color();
  for (const side of [-1, 1]) {
    const g = new THREE.PlaneGeometry(1, 1, nx, ny);
    const at = g.attributes.position;
    const colour = new Float32Array(at.count * 3);
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const n = j * (nx + 1) + i;
        const x = lerp(x0, x1, i / nx);
        const y = lerp(top, -DEPTH, j / ny);
        at.setXYZ(n, x, y, side * wall(x, y, side));
        const b = (y + 300) / 4.2 + 1.6 * noise(x * 0.03, side);
        c.copy(bands[Math.floor(b) % 6]).lerp(
          bands[(Math.floor(b) + 1) % 6],
          smooth(0.7, 1, b % 1),
        );
        c.toArray(colour, n * 3);
      }
    g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    g.computeVertexNormals();
    const rock = new THREE.Mesh(
      g,
      deep(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.95,
          side: THREE.DoubleSide,
        }),
      ),
    );
    rock.receiveShadow = true;
    rock.frustumCulled = false;
    all.add(rock);
  }
  const river = new THREE.PlaneGeometry(x1 - x0, 500, 300, 1).rotateX(-Math.PI / 2);
  const w = new THREE.Mesh(
    river,
    deep(
      new THREE.MeshStandardMaterial({
        color: '#2fc6d6',
        roughness: 0.2,
        emissive: '#15808f',
        emissiveIntensity: 0.5,
      }),
    ),
  );
  w.position.y = -DEPTH + 3;
  all.add(w);
  // Trees: very small ones, that is how deep it is.
  const spots = [];
  for (let i = 0; i < 9000; i++) {
    const side = i % 2 ? 1 : -1;
    const x = lerp(x0, x1, hash(i, 1));
    const y = lerp(10, -DEPTH + 8, hash(i, 2));
    // Only where the rock is flat enough to stand on.
    const flat = wall(x, y + 1.5, side) - wall(x, y - 1.5, side);
    if (flat < 1.7) continue;
    spots.push([x, y, side * (wall(x, y, side) - 0.4), 1.1 + 1.2 * hash(i, 3)]);
  }
  const trees = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.34, 1.1, 9).translate(0, 0.5, 0),
    deep(new THREE.MeshStandardMaterial({ color: '#2f7a4a', roughness: 0.9 })),
    spots.length,
  );
  const m = new THREE.Matrix4();
  for (const [i, [x, y, z, h]] of spots.entries())
    trees.setMatrixAt(i, m.makeScale(h, h, h).setPosition(x, y, z));
  trees.frustumCulled = false;
  all.add(trees);
  return all;
}

/** Small clouds between the path and the river. */
export function clouds(home) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [
      64 + (hash(i, 1) - 0.5) * 56,
      64 + (hash(i, 2) - 0.5) * 40,
      14 + hash(i, 3) * 18,
    ];
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(255,255,255,.3)');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, 128, 128);
  }
  const map = new THREE.CanvasTexture(c);
  const all = new THREE.Group();
  for (let n = 0; n < 60; n++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        color: '#fff6f0',
        transparent: true,
        depthWrite: false,
        opacity: 0.75,
        rotation: (hash(n, 9) - 0.5) * 0.5,
      }),
    );
    const [x, y] = [lerp(-200, 160, hash(n, 5)), lerp(-70, -120, hash(n, 6))];
    // So small that it ends before the rock: a cloud that is cut off by a wall has a hard edge.
    const wide = 14 + 10 * hash(n, 8);
    const room = (side) =>
      Math.min(
        ...[-12, -6, 0, 6, 12].flatMap((d) => [-5, 0, 5].map((h) => wall(x + d, y + h, side))),
      ) -
      wide / 2;
    const [left, right] = [-room(-1), room(1)];
    s.position.set(x, y, left < right ? lerp(left, right, hash(n, 7)) : (left + right) / 2);
    s.scale.set(wide, 7 + 4 * hash(n, 4), 1);
    all.add(s);
  }
  // What she falls through: a few separate pieces, and for a moment a thick one, behind which the meadow appears.
  for (let n = 0; n < 34; n++) {
    const s = new THREE.Sprite(all.children[n % 60].material.clone());
    const a = hash(n, 21) * Math.PI * 2;
    const thick = n < 18;
    const far = thick ? 3 + 16 * hash(n, 22) : 4 + 9 * hash(n, 22);
    s.position.set(
      home[0] + 1 + Math.cos(a) * far,
      home[1] + (thick ? 19.5 + 3 * hash(n, 23) : 12 + 14 * hash(n, 23)),
      home[2] + Math.sin(a) * far,
    );
    const size = thick ? 1 : 0.42;
    s.scale.set(size * (9 + 7 * hash(n, 24)), size * (5 + 3 * hash(n, 25)), 1);
    s.userData.veil = true;
    s.userData.thick = thick;
    all.add(s);
  }
  return all;
}

/** Firs on the meadow: along the giant, across, how big. */
const FIRS = [
  [-3, -11.5, 1.25],
  [0.5, -13, 1],
  [4.5, -11.2, 0.85],
  [8.5, -11.6, 1.15],
  [11.5, -9.6, 0.7],
  [-9.5, -6, 1.3],
  [-10.5, 3, 1.1],
  [-8.5, 7.5, 1.35],
];
/** The meadow falls a little towards its edge. */
const height = (a, d) => 0.02 - (0.27 * Math.hypot(a, d)) / 15.5;
/** The rock on which the giant sleeps, and the clouds that hide her until the ball falls. */
export function bed([x, y, z]) {
  const list = [[0, 0.02]];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    list.push([15.5 + 1.2 * noise(k * 9, 3) + 5 * k, -0.25 - 120 * k * k - 1.5 * k]);
  }
  const g = lathe(list.reverse(), 90);
  const at = g.attributes.position;
  const colour = new Float32Array(at.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const [a, b, d] = [at.getX(i), at.getY(i), at.getZ(i)];
    const s = 1 + 0.1 * (noise(Math.atan2(d, a) * 4 + 20, b * 0.05) - 0.5) * (b < -0.1 ? 1 : 0);
    at.setXYZ(i, a * s, b, d * s);
    c.set(b > -0.3 ? '#5d8f45' : '#8d749d').lerp(new THREE.Color('#584878'), clamp(-b / 60) * 0.8);
    c.toArray(colour, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.computeVertexNormals();
  const all = group(
    mesh(
      g,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        envMapIntensity: 0.35,
        side: THREE.DoubleSide,
      }),
    ),
  );
  all.position.set(x + 3, y, z);
  // Places are seen from the middle of the giant. Free of everything: she herself, her tail, and the way of the ball.
  const free = (a, d, r) =>
    Math.hypot(a - 3, d) < 15 - r &&
    !(a > -8 && a < 9.6 + r && Math.abs(d) < 8.6 + r) &&
    !(a > -6 - r && a < 15 + r && d > 2.4 - r && d < 13.2 + r) &&
    !(a > 9 && a < 15.5 + r && Math.abs(d) < 2.6 + r);
  const lawn = (a, d) => Math.hypot(a - 3, d) < 15 && !(a > -7 && a < 7.5 && Math.abs(d) < 7);
  const scatter = (many, seed, r, size, geometry, colours, where = free) => {
    const spots = [];
    for (let n = 0; n < many; n++) {
      const [a, d] = [lerp(-12.5, 18.5, hash(n, seed)), lerp(-15.5, 15.5, hash(n, seed + 1))];
      if (where(a, d, r))
        spots.push([a - 3, d, size[0] + (size[1] - size[0]) * hash(n, seed + 2), n]);
    }
    const o = new THREE.InstancedMesh(
      geometry,
      new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.5 }),
      spots.length,
    );
    const [m, turn] = [new THREE.Matrix4(), new THREE.Quaternion()];
    for (const [k, [a, d, h, n]] of spots.entries()) {
      turn.setFromEuler(
        new THREE.Euler(0.3 * (hash(n, seed + 3) - 0.5), 6.28 * hash(n, seed + 4), 0),
      );
      o.setMatrixAt(
        k,
        m.compose(new THREE.Vector3(a, height(a, d), d), turn, new THREE.Vector3(h, h, h)),
      );
      o.setColorAt(k, c.set(colours[Math.floor(hash(n, seed + 5) * colours.length)]));
    }
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    all.add(o);
  };
  const blade = new THREE.ConeGeometry(0.07, 0.42, 5).translate(0, 0.15, 0);
  scatter(20000, 41, 0.1, [0.8, 1.6], blade, ['#77a953', '#5f9346', '#8cb962', '#547f40']);
  // So short that the tail can lie on it.
  scatter(26000, 71, 0, [0.22, 0.36], blade, ['#77a953', '#5f9346', '#86b45c', '#547f40'], lawn);
  const flower = new THREE.SphereGeometry(0.13, 12, 8).scale(1, 0.6, 1).translate(0, 0.36, 0);
  scatter(480, 51, 0.2, [0.8, 1.3], flower, ['#fff8ee', '#ffd84f', '#ffffff']);
  scatter(60, 61, 0.7, [0.35, 0.8], new THREE.DodecahedronGeometry(0.8, 1).scale(1.2, 0.7, 1), [
    '#cfc4b4',
    '#bcb0a2',
  ]);
  // A few firs on the far side, so that one sees how big she is.
  for (const [a, d, h] of FIRS) {
    const fir = group(
      mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 12), std('#7a5238', { roughness: 0.9 })),
      ...[0, 1, 2].map((k) => {
        const o = mesh(
          new THREE.ConeGeometry(0.95 - 0.22 * k, 1.25, 20),
          std(['#2f7a4a', '#378652', '#40935b'][k], { roughness: 0.9 }),
        );
        o.position.y = 0.95 + 0.72 * k;
        return o;
      }),
    );
    fir.position.set(a - 3, 0.2 + height(a - 3, d), d);
    fir.scale.setScalar(h);
    all.add(fir);
  }
  return all;
}

export function heaven(sun, haze) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(5e4, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { sun: { value: sun }, haze: { value: haze } },
      vertexShader:
        'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 sun, haze;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.46,.66,.95), smoothstep(-.02,.2,y)); c=mix(c, vec3(.16,.40,.84), smoothstep(.15,.7,y));
        float s=max(dot(e,sun),0.); c+=vec3(1.,.7,.4)*pow(s,8.)*.22;
        float cl=smoothstep(.5,.76,fbm(e.xz/(y+.18)*1.4+3.))*smoothstep(.03,.2,y);
        c=mix(c, vec3(1.12,.98,.92), cl*.8); gl_FragColor=vec4(c,1.); }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}
