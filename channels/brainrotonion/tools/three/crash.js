// Things that break and fall. The motion is worked out once at the start, step by step like in reality, and then only
// played back: every picture of a moment looks the same, whichever page draws it.
import * as THREE from 'three';

const { abs, hypot, max, min, floor } = Math;
const STEP = 1 / 240;
const KEEP = 2;

/**
 * bodies: { p, v, w, half: [x, y, z], at } - place, speed, spin, half size, second in which it comes loose.
 * balls(t): moving balls [x, y, z, radius] that push the bodies away.
 */
export function simulate(bodies, { seconds, balls = () => [], gravity = 9.8, ground = 0 }) {
  const n = bodies.length;
  const p = Float64Array.from(bodies.flatMap((b) => b.p));
  const v = Float64Array.from(bodies.flatMap((b) => b.v ?? [0, 0, 0]));
  const w = Float64Array.from(bodies.flatMap((b) => b.w ?? [0, 0, 0]));
  const q = bodies.map(() => new THREE.Quaternion());
  const r = bodies.map((b) => (b.half[0] + b.half[1] + b.half[2]) / 3);
  const loose = bodies.map((b) => b.at ?? 0);
  const cell = 2.05 * max(...r);
  const steps = Math.ceil(seconds / STEP);
  const frames = floor(steps / KEEP) + 1;
  const out = new Float32Array(frames * n * 7);
  const turn = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const key = (x, y, z) =>
    (floor(x / cell) + 512) * 1048576 + (floor(y / cell) + 512) * 1024 + floor(z / cell) + 512;
  for (let s = 0; s < steps + KEEP; s++) {
    const t = s * STEP;
    if (s % KEEP === 0 && s / KEEP < frames)
      for (let i = 0; i < n; i++)
        out.set(
          [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], q[i].x, q[i].y, q[i].z, q[i].w],
          ((s / KEEP) * n + i) * 7,
        );
    const free = (i) => t >= loose[i];
    const grid = new Map();
    for (let i = 0; i < n; i++) {
      if (free(i)) {
        v[i * 3 + 1] -= gravity * STEP;
        for (let k = 0; k < 3; k++) p[i * 3 + k] += v[i * 3 + k] * STEP;
        const speed = hypot(w[i * 3], w[i * 3 + 1], w[i * 3 + 2]);
        if (speed > 1e-4) {
          turn.setFromAxisAngle(
            new THREE.Vector3(w[i * 3] / speed, w[i * 3 + 1] / speed, w[i * 3 + 2] / speed),
            speed * STEP,
          );
          q[i].premultiply(turn).normalize();
        }
      }
      const c = key(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      if (grid.has(c)) grid.get(c).push(i);
      else grid.set(c, [i]);
    }
    // Against each other.
    for (let i = 0; i < n; i++) {
      if (!free(i)) continue;
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++) {
            const near = grid.get(
              key(p[i * 3] + dx * cell, p[i * 3 + 1] + dy * cell, p[i * 3 + 2] + dz * cell),
            );
            if (!near) continue;
            for (const j of near) {
              if (j === i || (j < i && free(j))) continue;
              const d = [0, 1, 2].map((k) => p[i * 3 + k] - p[j * 3 + k]);
              const far = hypot(...d) || 1e-6;
              const deep = (r[i] + r[j]) * 0.8 - far;
              if (deep <= 0) continue;
              const both = free(j) ? 0.5 : 1;
              let hit = 0;
              for (let k = 0; k < 3; k++) hit += ((v[i * 3 + k] - v[j * 3 + k]) * d[k]) / far;
              for (let k = 0; k < 3; k++) {
                const push = (d[k] / far) * deep * 0.35 * both;
                p[i * 3 + k] += push;
                if (free(j)) p[j * 3 + k] -= push;
                if (hit >= 0) continue;
                const change = (d[k] / far) * hit * 1.25 * both;
                v[i * 3 + k] -= change;
                if (free(j)) v[j * 3 + k] += change;
                w[i * 3 + ((k + 1) % 3)] += change * 0.8;
              }
              // A hard hit knocks standing pieces out.
              if (hit < -2.6 && !free(j)) loose[j] = min(loose[j], t + 0.02);
            }
          }
    }
    const pushers = balls(t);
    for (let i = 0; i < n; i++) {
      if (!free(i)) continue;
      const a = i * 3;
      for (const [x, y, z, size] of pushers) {
        const d = [p[a] - x, p[a + 1] - y, p[a + 2] - z];
        const far = hypot(...d) || 1e-6;
        const deep = size + r[i] - far;
        if (deep <= 0) continue;
        const hit = (v[a] * d[0] + v[a + 1] * d[1] + v[a + 2] * d[2]) / far;
        for (let k = 0; k < 3; k++) {
          p[a + k] += (d[k] / far) * min(deep, 0.03);
          v[a + k] += (d[k] / far) * (max(0, -hit) * 1.35 + 0.05);
        }
        w[a] += d[2] * 0.6;
        w[a + 2] -= d[0] * 0.6;
      }
      // Against the ground: the lowest corner counts, and slow boxes lie down flat.
      m.makeRotationFromQuaternion(q[i]);
      const e = m.elements;
      const h = bodies[i].half;
      const low = abs(e[1]) * h[0] + abs(e[5]) * h[1] + abs(e[9]) * h[2];
      if (p[a + 1] < ground + low) {
        p[a + 1] += (ground + low - p[a + 1]) * 0.5;
        const down = v[a + 1];
        if (down < 0) v[a + 1] = down < -0.7 ? -down * 0.32 : 0;
        const grip = down < -0.7 ? 0.8 : 0.965;
        v[a] *= grip;
        v[a + 2] *= grip;
        const flat = [e[1], e[5], e[9]].map(abs);
        const k = flat.indexOf(max(...flat));
        const sign = Math.sign([e[1], e[5], e[9]][k]);
        const axis = [e[k * 4] * sign, e[k * 4 + 1] * sign, e[k * 4 + 2] * sign];
        const roll = [v[a + 2] / low, 0, -v[a] / low];
        const back = [-axis[2], 0, axis[0]];
        for (let c = 0; c < 3; c++)
          w[a + c] = w[a + c] * 0.86 + (roll[c] * 0.55 + back[c] * 7) * 0.14;
      }
    }
  }
  const [qa, qb] = [new THREE.Quaternion(), new THREE.Quaternion()];
  /** Puts body i where it is at second t. */
  return (i, t, o) => {
    const x = min(frames - 1.001, max(0, t / STEP / KEEP));
    const f = floor(x);
    const k = x - f;
    const a = (f * n + i) * 7;
    const b = a + n * 7;
    o.position.set(
      out[a] + (out[b] - out[a]) * k,
      out[a + 1] + (out[b + 1] - out[a + 1]) * k,
      out[a + 2] + (out[b + 2] - out[a + 2]) * k,
    );
    qa.fromArray(out, a + 3);
    qb.fromArray(out, b + 3);
    o.quaternion.slerpQuaternions(qa, qb, k);
  };
}

/** A house that is made of broken pieces which fit together without a gap. Each piece hangs on an own bone. */
export class Tower {
  constructor(parent, { wide = 1.5, high = 5.4, parts = [5, 18, 5], place, beat }) {
    const [nx, ny, nz] = parts;
    const rand = (s) => abs(Math.sin(s * 127.1 + 3.7) * 43758.5453) % 1;
    const size = [wide / nx, high / ny, wide / nz];
    const corner = (i, j, k) => {
      const at = [i * size[0] - wide / 2, j * size[1], k * size[2] - wide / 2];
      const inner = [i > 0 && i < nx, j > 0 && j < ny, k > 0 && k < nz];
      const s = i * 7.3 + j * 31.7 + k * 113.9;
      return at.map((v, c) => v + (inner[c] ? (rand(s + c * 9.1) - 0.5) * size[c] * 0.62 : 0));
    };
    const position = [];
    const outer = [];
    const joint = [];
    const uv = [];
    this.home = [];
    this.half = [];
    const SIDES = [
      [
        [0, 0, 0],
        [0, 0, 1],
        [0, 1, 1],
        [0, 1, 0],
      ],
      [
        [1, 0, 1],
        [1, 0, 0],
        [1, 1, 0],
        [1, 1, 1],
      ],
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, 1],
        [0, 0, 1],
      ],
      [
        [0, 1, 1],
        [1, 1, 1],
        [1, 1, 0],
        [0, 1, 0],
      ],
      [
        [1, 0, 0],
        [0, 0, 0],
        [0, 1, 0],
        [1, 1, 0],
      ],
      [
        [0, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [0, 1, 1],
      ],
    ];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < nz; k++) {
          const id = this.home.length;
          const at = (c) => corner(i + c[0], j + c[1], k + c[2]);
          const all = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => at([c & 1, (c >> 1) & 1, (c >> 2) & 1]));
          const mid = [0, 1, 2].map((c) => all.reduce((s, x) => s + x[c], 0) / 8);
          this.home.push(mid.map((v, c) => v + place[c]));
          this.half.push(
            [0, 1, 2].map(
              (c) => (max(...all.map((x) => x[c])) - min(...all.map((x) => x[c]))) * 0.46,
            ),
          );
          const edge = [i === 0, i === nx - 1, false, j === ny - 1, k === 0, k === nz - 1];
          for (const [side, quad] of SIDES.entries()) {
            const c = quad.map(at);
            for (const n of [0, 1, 2, 0, 2, 3]) {
              position.push(...c[n]);
              joint.push(id, 0, 0, 0);
              outer.push(edge[side] ? 1 : 0);
              uv.push(side < 2 ? c[n][2] : c[n][0], c[n][1]);
            }
          }
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('aOuter', new THREE.Float32BufferAttribute(outer, 1));
    g.setAttribute('aWall', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joint, 4));
    g.setAttribute(
      'skinWeight',
      new THREE.Float32BufferAttribute(
        joint.map((_, i) => (i % 4 ? 0 : 1)),
        4,
      ),
    );
    g.computeVertexNormals();
    const material = new THREE.MeshPhysicalMaterial({ roughness: 0.55, clearcoat: 0.3 });
    material.onBeforeCompile = (s) => {
      s.uniforms.beat = beat;
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aOuter; attribute vec2 aWall; varying float vOuter; varying vec2 vWall; varying vec3 vP;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvOuter = aOuter; vWall = aWall; vP = position;',
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying float vOuter; varying vec2 vWall; varying vec3 vP; uniform float beat;
          float h1( vec3 p ) { p = fract( p * .3183 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
          float n1( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f );
            return mix( mix( mix( h1( i ), h1( i + vec3( 1, 0, 0 ) ), f.x ), mix( h1( i + vec3( 0, 1, 0 ) ), h1( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( h1( i + vec3( 0, 0, 1 ) ), h1( i + vec3( 1, 0, 1 ) ), f.x ), mix( h1( i + vec3( 0, 1, 1 ) ), h1( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
          float pane, lampOn;`,
        )
        .replace(
          '#include <color_fragment>',
          `vec2 cell = vWall / vec2( .15, .2 ); vec2 inn = fract( cell ); float r = h1( vec3( floor( cell ), 7.5 ) );
          pane = vOuter * smoothstep( .14, .2, inn.x ) * smoothstep( .86, .8, inn.x ) * smoothstep( .16, .22, inn.y ) * smoothstep( .84, .78, inn.y );
          lampOn = step( .5, r ) * fract( r * 31. );
          float grain = n1( vP * 34. ) * .5 + n1( vP * 90. ) * .5;
          vec3 stone = mix( vec3( .4, .36, .34 ), vec3( .62, .55, .48 ), grain );
          stone = mix( stone, vec3( .3, .13, .09 ), smoothstep( .62, .7, n1( vP * 9. ) ) );
          vec3 wall = vec3( .2, .15, .2 ) * ( .7 + .5 * grain );
          diffuseColor.rgb = mix( stone, mix( wall, vec3( .02, .025, .04 ), pane ), vOuter );`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `vec3 warm = mix( vec3( 1., .62, .25 ), vec3( .5, .8, 1. ), step( .8, fract( lampOn * 13. ) ) );
          totalEmissiveRadiance += pane * warm * lampOn * 1.7;`,
        );
    };
    const root = new THREE.Group();
    root.position.set(0, 0, 0);
    this.bones = this.home.map((h) => {
      const b = new THREE.Bone();
      b.position.set(...h);
      root.add(b);
      return b;
    });
    this.mesh = new THREE.SkinnedMesh(g, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    root.updateMatrixWorld(true);
    // The pieces were built around the foot of the house.
    const inverse = this.home.map((h) =>
      new THREE.Matrix4().makeTranslation(...h.map((v, c) => place[c] - v)),
    );
    this.mesh.bind(new THREE.Skeleton(this.bones, inverse), new THREE.Matrix4());
    this.group = new THREE.Group();
    this.group.add(root, this.mesh);
    parent.add(this.group);
  }
}

/** Soft clouds of dust: round cards that always face the camera. */
export class Dust {
  constructor(parent, count, color = '#ffffff') {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const pen = canvas.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const d = 5.6 * Math.sqrt(i);
      const [x, y, r] = [64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 34 - d * 0.4];
      const g = pen.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.17)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      pen.fillStyle = g;
      pen.fillRect(0, 0, 128, 128);
    }
    const map = new THREE.CanvasTexture(canvas);
    this.cards = Array.from({ length: count }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: true }),
      );
      parent.add(s);
      return s;
    });
  }

  set() {
    for (const c of this.cards) c.visible = false;
  }

  /** puffs: [seconds since, place, how far it spreads, size, strength]; a list so that several can overlap. */
  puff(puffs, color) {
    const each = floor(this.cards.length / max(1, puffs.length));
    const rand = (s) => abs(Math.sin(s * 91.7 + 1.3) * 43758.5453) % 1;
    for (const [i, c] of this.cards.entries()) {
      const n = floor(i / each);
      const [since, at, wide, size, strong] = puffs[n] ?? [-1];
      const life = 0.7 + 0.8 * rand(i * 3.1);
      c.visible = since > 0 && since < life;
      if (!c.visible) continue;
      const a = rand(i * 1.7 + n) * Math.PI * 2;
      const k = 1 - Math.exp(-since * 5);
      const d = wide * (0.35 + 0.65 * rand(i * 5.3)) * k;
      c.position.set(
        at[0] + Math.cos(a) * d,
        at[1] + size * 0.3 + (0.25 + 0.7 * rand(i * 7.9)) * size * k + since * 0.2,
        at[2] + Math.sin(a) * d,
      );
      c.scale.setScalar(size * (0.5 + 1.2 * k) * (0.7 + 0.6 * rand(i * 2.3)));
      c.material.rotation = rand(i * 9.7) * 6 + since * (rand(i) - 0.5);
      c.material.opacity = strong * (1 - since / life) ** 1.4 * min(1, since * 25);
      if (color) c.material.color.set(color);
    }
  }
}
