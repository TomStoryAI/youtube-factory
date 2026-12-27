// Sculpts creatures out of soft shapes that melt into one skin, puts bones into them and plants every single hair.
import * as THREE from 'three';
import { LIGHT_ARGS } from './studio.js';

const { hypot, max, min, exp, abs, floor, sqrt } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const rand = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - floor(x);
};
const cell = (x, y, z) => rand(x * 1.17 + y * 57.31 + z * 113.73);
/** Soft noise in space, 0 to 1. */
export function noise(x, y, z) {
  const [i, j, k] = [floor(x), floor(y), floor(z)];
  const s = (v) => v * v * (3 - 2 * v);
  const [u, v, w] = [s(x - i), s(y - j), s(z - k)];
  const line = (b, c) => mix(cell(i, j + b, k + c), cell(i + 1, j + b, k + c), u);
  return mix(mix(line(0, 0), line(1, 0), v), mix(line(0, 1), line(1, 1), v), w);
}

/** Distance to one shape. Shapes: { a, r: [x,y,z] } an egg, { a, b, ra, rb } a bone with two thicknesses. */
function distance(s, x, y, z) {
  let px = x - s.a[0];
  let py = y - s.a[1];
  let pz = z - s.a[2];
  if (s.r) {
    if (s.turn) {
      const e = s.inverse;
      const [ox, oy] = [px, py];
      px = e[0] * ox + e[1] * oy + e[2] * pz;
      py = e[3] * ox + e[4] * oy + e[5] * pz;
      pz = e[6] * ox + e[7] * oy + e[8] * pz;
    }
    px /= s.r[0];
    py /= s.r[1];
    pz /= s.r[2];
    const k0 = sqrt(px * px + py * py + pz * pz);
    px /= s.r[0];
    py /= s.r[1];
    pz /= s.r[2];
    const k1 = sqrt(px * px + py * py + pz * pz);
    return k1 < 1e-6 ? -min(s.r[0], s.r[1], s.r[2]) : (k0 * (k0 - 1)) / k1;
  }
  const bx = s.b[0] - s.a[0];
  const by = s.b[1] - s.a[1];
  const bz = s.b[2] - s.a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  px -= bx * h;
  py -= by * h;
  pz -= bz * h;
  return sqrt(px * px + py * py + pz * pz) - (s.ra + (s.rb - s.ra) * h);
}

/** A ball round every shape, so that far shapes cost nothing. */
function prepare(shapes) {
  for (const s of shapes) {
    s.k ??= 0.1;
    s.mid = s.r ? s.a : s.a.map((v, i) => (v + s.b[i]) / 2);
    s.size = s.r ? max(...s.r) : hypot(...s.a.map((v, i) => v - s.b[i])) / 2 + max(s.ra, s.rb);
    if (s.turn)
      s.inverse = new THREE.Matrix3().setFromMatrix4(
        new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...s.turn)),
      ).elements;
  }
}
const atLeast = (s, x, y, z) =>
  (sqrt((x - s.mid[0]) ** 2 + (y - s.mid[1]) ** 2 + (z - s.mid[2]) ** 2) - s.size) * 0.7;

export function solid(shapes, warp) {
  prepare(shapes);
  return (x, y, z) => {
    let d = 1e3;
    for (const s of shapes) {
      const k = s.k;
      if (atLeast(s, x, y, z) > (s.cut ? k - d : d + k)) continue;
      const e = distance(s, x, y, z);
      if (s.cut) {
        const h = max(k - abs(-e - d), 0) / k;
        d = max(d, -e) + h * h * k * 0.25;
      } else {
        const h = max(k - abs(e - d), 0) / k;
        d = min(d, e) - h * h * k * 0.25;
      }
    }
    return warp ? d + warp(x, y, z) : d;
  };
}

/** Skin of a solid as triangles: one point per cell that the surface crosses, pulled exactly onto it. */
export function skin(field, [lo, hi], step) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1);
  const values = new Float32Array(n[0] * n[1] * n[2]);
  const id = (i, j, k) => i + n[0] * (j + n[1] * k);
  // Far from the surface only every fourth point is worked out.
  const skip = 4;
  for (let k = 0; k < n[2]; k += skip)
    for (let j = 0; j < n[1]; j += skip)
      for (let i = 0; i < n[0]; i += skip) {
        const d = field(
          lo[0] + (i + 1.5) * step,
          lo[1] + (j + 1.5) * step,
          lo[2] + (k + 1.5) * step,
        );
        const far = abs(d) > step * skip * 1.6;
        for (let c = k; c < min(k + skip, n[2]); c++)
          for (let b = j; b < min(j + skip, n[1]); b++)
            for (let a = i; a < min(i + skip, n[0]); a++)
              values[id(a, b, c)] = far
                ? d
                : field(lo[0] + a * step, lo[1] + b * step, lo[2] + c * step);
      }
  const point = new Int32Array(values.length).fill(-1);
  const positions = [];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1]);
  const edges = [];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) edges.push([a, a | bit]);
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const v = corners.map(([a, b, c]) => values[id(i + a, j + b, k + c)]);
        const inside = v.filter((x) => x < 0).length;
        if (inside === 0 || inside === 8) continue;
        const sum = [0, 0, 0];
        let count = 0;
        for (const [a, b] of edges) {
          if (v[a] < 0 === v[b] < 0) continue;
          const h = v[a] / (v[a] - v[b]);
          for (let q = 0; q < 3; q++) sum[q] += mix(corners[a][q], corners[b][q], h);
          count++;
        }
        point[id(i, j, k)] = positions.length / 3;
        positions.push(
          lo[0] + (i + sum[0] / count) * step,
          lo[1] + (j + sum[1] / count) * step,
          lo[2] + (k + sum[2] / count) * step,
        );
      }
  const index = [];
  const at = [1, n[0], n[0] * n[1]];
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const o = id(i, j, k);
        for (let q = 0; q < 3; q++) {
          const inside = values[o] < 0;
          if (inside === values[o + at[q]] < 0) continue;
          const [u, w] = [at[(q + 1) % 3], at[(q + 2) % 3]];
          const [a, b, c, d] = [point[o], point[o - u], point[o - u - w], point[o - w]];
          if (inside) index.push(a, b, c, a, c, d);
          else index.push(a, c, b, a, d, c);
        }
      }
  const position = new Float32Array(positions);
  const normal = new Float32Array(position.length);
  const e = step * 0.35;
  for (let i = 0; i < position.length; i += 3) {
    let [x, y, z] = position.subarray(i, i + 3);
    let g = [0, 1, 0];
    for (let round = 0; round < 3; round++) {
      g = [
        field(x + e, y, z) - field(x - e, y, z),
        field(x, y + e, z) - field(x, y - e, z),
        field(x, y, z + e) - field(x, y, z - e),
      ].map((v) => v / (2 * e));
      const size = max(0.2, g[0] ** 2 + g[1] ** 2 + g[2] ** 2);
      const d = clamp(field(x, y, z) / size, -step, step);
      if (round < 2) [x, y, z] = [x - g[0] * d, y - g[1] * d, z - g[2] * d];
    }
    const long = hypot(...g) || 1;
    position.set([x, y, z], i);
    normal.set([g[0] / long, g[1] / long, g[2] / long], i);
  }
  return { position, normal, index: new Uint32Array(index) };
}

/** Which bones move a point: the shapes next to it, or what `rig` says. */
function weigher(shapes, bones, reach, rig) {
  const names = Object.keys(bones);
  return (x, y, z) => {
    let near = 1e3;
    const d = names.map(() => 1e3);
    for (const s of shapes) {
      if (s.cut) continue;
      if (atLeast(s, x, y, z) > near + reach * 3) continue;
      const e = distance(s, x, y, z);
      s.id ??= names.indexOf(s.bone);
      const b = s.id;
      d[b] = min(d[b], e);
      near = min(near, e);
    }
    let w = Object.fromEntries(names.map((n, i) => [n, exp(-(((d[i] - near) / reach) ** 2))]));
    w = rig?.(x, y, z, w) ?? w;
    const best = names
      .map((n, i) => [w[n] ?? 0, i])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 4);
    const all = best.reduce((s, b) => s + b[0], 0) || 1;
    return { index: best.map((b) => b[1]), weight: best.map((b) => b[0] / all) };
  };
}

/** Hair light: a white and a coloured highlight along the hair, and a bright edge when the lamp stands behind it. */
const HAIR = `
varying vec3 vAlong; varying float vTip;
uniform float hairShine;
void hair( const in vec3 l, const in vec3 color, const in vec3 v, const in vec3 n, const in PhysicalMaterial m, const in float gloss, inout ReflectedLight r ) {
  vec3 t = normalize( vAlong );
  float tl = dot( t, l );
  float side = sqrt( max( 0., 1. - tl * tl ) );
  float front = dot( n, l );
  float open = mix( .3, 1., vTip );
  r.directDiffuse += color * m.diffuseContribution * RECIPROCAL_PI * ( side * .55 + .45 ) * smoothstep( -.75, .9, front ) * open;
  vec3 h = normalize( l + v );
  float a = dot( normalize( t + n * .1 ), h ), b = dot( normalize( t - n * .16 ), h );
  float white = pow( max( 0., 1. - a * a ), 60. ), warm = pow( max( 0., 1. - b * b ), 14. );
  float lit = smoothstep( -.3, .6, front ) * open * gloss * hairShine;
  r.directSpecular += color * ( vec3( .055 ) * white + m.diffuseContribution * .16 * warm ) * lit;
  float through = pow( saturate( dot( v, - l ) ), 4. );
  r.directSpecular += color * m.diffuseContribution * through * .55 * vTip * side;
}
void RE_Hair( ${LIGHT_ARGS} ) { hair( directLight.direction, directLight.color, geometryViewDir, geometryNormal, material, 1., reflectedLight ); }
void RE_HairDome( ${LIGHT_ARGS} ) { hair( directLight.direction, directLight.color, geometryViewDir, geometryNormal, material, .25, reflectedLight ); }
void RE_HairShine( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {}
#undef RE_Direct
#undef RE_Dome
#undef RE_IndirectSpecular
#define RE_Direct RE_Hair
#define RE_Dome RE_HairDome
#define RE_IndirectSpecular RE_HairShine
`;
const HAIR_VERTEX = `
attribute vec3 aRoot, aColor; attribute vec4 aNormal, aWay, aBone, aWeight;
uniform highp sampler2D bones; uniform vec4 front, bite; uniform float edge, grown; uniform vec3 wind;
varying vec3 vAlong; varying float vTip; varying vec3 vHair;
mat4 boneOf( float i ) { int s = textureSize( bones, 0 ).x; int j = int( i + .5 ) * 4; int x = j % s, y = j / s;
  return mat4( texelFetch( bones, ivec2( x, y ), 0 ), texelFetch( bones, ivec2( x + 1, y ), 0 ), texelFetch( bones, ivec2( x + 2, y ), 0 ), texelFetch( bones, ivec2( x + 3, y ), 0 ) ); }
vec3 hairNormal;
vec3 hairPoint() {
  mat4 b = boneOf( aBone.x ) * aWeight.x + boneOf( aBone.y ) * aWeight.y + boneOf( aBone.z ) * aWeight.z + boneOf( aBone.w ) * aWeight.w;
  vec3 root = ( b * vec4( aRoot, 1. ) ).xyz;
  hairNormal = normalize( mat3( b ) * aNormal.xyz + vec3( 0., 1e-5, 0. ) );
  float here = clamp( ( front.w - distance( aRoot, front.xyz ) ) / edge, 0., 1. );
  float grow = grown * ( aNormal.w > .5 ? here : aNormal.w < -.5 ? 1. - here : 1. );
  grow *= step( bite.w * 1.12, distance( aRoot, bite.xyz ) );
  vec3 d = mat3( b ) * aWay.xyz * grow;
  float size = length( d );
  vec3 tip = d + wind * size * ( .6 + .4 * sin( dot( root, vec3( 7., 5., 6. ) ) ) );
  vec3 knee = hairNormal * size * .42 + d * .18;
  float s = position.y;
  vec3 p = root + 2. * s * ( 1. - s ) * knee + s * s * tip;
  vec3 along = 2. * ( 1. - s ) * knee * ( 1. - s ) + 2. * s * ( tip - knee ) + knee * .02 + hairNormal * 1e-6;
  vec3 eye = isOrthographic ? vec3( viewMatrix[ 0 ].z, viewMatrix[ 1 ].z, viewMatrix[ 2 ].z ) : cameraPosition - p;
  vec3 side = normalize( cross( along, eye ) + vec3( 1e-7 ) );
  float thick = aWay.w * .05 * length( b[ 0 ].xyz ) * ( 1. - .82 * s * s ) * step( .02, grow );
  vAlong = ( viewMatrix * vec4( along, 0. ) ).xyz;
  vTip = s;
  vHair = aColor * aColor * mix( .5, 1.08, s );
  return p + side * position.x * thick;
}
`;

function hairMaterial(uniforms) {
  const change = (shader, light) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${HAIR_VERTEX}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = hairPoint();');
    if (!light) return;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      'hairPoint(); vec3 objectNormal = hairNormal;\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( 1. );\n#endif',
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHair;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vHair;')
      .replace(
        '#include <lights_physical_pars_fragment>',
        `#include <lights_physical_pars_fragment>\n${HAIR}`,
      );
  };
  const look = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0 });
  look.onBeforeCompile = (s) => change(s, true);
  look.customProgramCacheKey = () => 'hair';
  const depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = (s) => change(s, false);
  depth.customProgramCacheKey = () => 'hair depth';
  depth.side = THREE.DoubleSide;
  look.side = THREE.DoubleSide;
  // The strip always faces the camera; its back must not turn the light round.
  look.onBeforeCompile = (s) => {
    change(s, true);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;',
    );
  };
  return { look, depth };
}

const byte = (v) => Math.round(clamp(v) * 255);
const signed = (v) => Math.round(clamp(v, -1, 1) * 127);
const wide = (v) => Math.round(clamp(v, -1, 1) * 32767);

/**
 * Works a creature out: skin, bone weights and every hair. Slow, so tools/bake.mjs does it once and keeps the result.
 * shapes: see distance(), each with the name of its bone. bones: { name: [parent, [x,y,z]] }.
 * paint(x,y,z,n) gives { color, rough, wet }, hair(x,y,z,n,i) gives { long, way, color, thick } or nothing.
 */
export function work(o) {
  const { position, normal, index } = skin(solid(o.shapes, o.warp), o.box, o.step);
  const weigh = weigher(o.shapes, o.bones, o.reach ?? 0.12, o.rig);
  const count = position.length / 3;
  const color = new Uint8Array(count * 4);
  const before = new Uint8Array(count * 4);
  const feel = new Uint8Array(count * 4);
  const skinIndex = new Uint8Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  const c = new THREE.Color();
  // Colours are kept as square roots, else dark tones would show steps.
  const paintTo = (list, i) =>
    list.set([byte(sqrt(c.r)), byte(sqrt(c.g)), byte(sqrt(c.b)), 255], i * 4);
  for (let i = 0; i < count; i++) {
    const p = position.subarray(i * 3, i * 3 + 3);
    const n = normal.subarray(i * 3, i * 3 + 3);
    const w = weigh(...p);
    skinIndex.set(w.index, i * 4);
    skinWeight.set(w.weight, i * 4);
    const paint = o.paint(p[0], p[1], p[2], n);
    c.set(paint.color);
    if (paint.shade) c.multiplyScalar(paint.shade);
    paintTo(color, i);
    if (paint.was) {
      c.set(paint.was);
      if (paint.shade) c.multiplyScalar(paint.shade);
    }
    paintTo(before, i);
    feel.set(
      [
        byte(paint.rough ?? 0.6),
        byte(paint.wet ?? 0),
        byte(paint.thin ?? 0),
        byte(paint.wasThin ?? paint.thin ?? 0),
      ],
      i * 4,
    );
  }
  const body = {
    position,
    normal: Int8Array.from({ length: count * 4 }, (_, i) =>
      i % 4 < 3 ? signed(normal[(i >> 2) * 3 + (i % 4)]) : 0,
    ),
    color,
    before,
    feel,
    skinIndex,
    skinWeight,
    index,
  };
  if (!o.hair) return body;

  // Hair stands evenly: every triangle gets as many as its area asks for.
  const areas = new Float32Array(index.length / 3);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  let all = 0;
  for (let i = 0; i < areas.length; i++) {
    const [p, q, r] = [0, 1, 2].map((k) => index[i * 3 + k] * 3);
    a.set(
      position[q] - position[p],
      position[q + 1] - position[p + 1],
      position[q + 2] - position[p + 2],
    );
    b.set(
      position[r] - position[p],
      position[r + 1] - position[p + 1],
      position[r + 2] - position[p + 2],
    );
    areas[i] =
      a.cross(b).length() * (o.dense?.(position[p], position[p + 1], position[p + 2]) ?? 1);
    all += areas[i];
  }
  const N = o.hairs;
  const root = new Float32Array(N * 3);
  const up = new Int8Array(N * 4);
  const way = new Int16Array(N * 4);
  const tone = new Uint8Array(N * 4);
  const bone = new Uint8Array(N * 4);
  const weight = new Uint8Array(N * 4);
  let triangle = 0;
  let sum = areas[0];
  let made = 0;
  for (let i = 0; i < N; i++) {
    const goal = ((i + rand(i)) / N) * all;
    while (sum < goal && triangle < areas.length - 1) sum += areas[++triangle];
    let [s, t] = [rand(i * 1.31 + 3), rand(i * 1.77 + 9)];
    if (s + t > 1) [s, t] = [1 - s, 1 - t];
    const at = [0, 1, 2].map((k) => index[triangle * 3 + k] * 3);
    const join = (list, k) =>
      list[at[0] + k] * (1 - s - t) + list[at[1] + k] * s + list[at[2] + k] * t;
    const p = [join(position, 0), join(position, 1), join(position, 2)];
    let n = [join(normal, 0), join(normal, 1), join(normal, 2)];
    const size = hypot(...n) || 1;
    n = n.map((x) => x / size);
    const h = o.hair(p[0], p[1], p[2], n, i);
    if (!h || h.long <= 0.001) continue;
    // Combed along the skin, in small tufts, no two hairs the same.
    const along = h.way[0] * n[0] + h.way[1] * n[1] + h.way[2] * n[2];
    const flat = h.way.map((x, k) => x - n[k] * along);
    const f = hypot(...flat) || 1;
    const { lift = 0.45, tuft = 9, wild = 0.35 } = h;
    const d = [0, 1, 2].map(
      (k) =>
        (flat[k] / f) * (1 - lift) +
        n[k] * lift +
        (noise(p[0] * tuft + k * 31, p[1] * tuft, p[2] * tuft) - 0.5) * wild * 2 +
        (rand(i * 3.3 + k * 17) - 0.5) * wild * 0.7,
    );
    const dl = hypot(...d) || 1;
    const L = h.long * (0.65 + 0.5 * rand(i * 2.7));
    const m = made++;
    root.set(
      p.map((x, k) => x - n[k] * 0.004),
      m * 3,
    );
    // 0 always there, 1 grows with the change, -1 falls out with it
    up.set([...n.map(signed), signed(h.when ?? 0)], m * 4);
    way.set(
      [
        ...d.map((x) => wide((x / dl) * L)),
        wide((h.thick ?? 0.0028) * (0.7 + 0.6 * rand(i * 7.7)) * 20),
      ],
      m * 4,
    );
    c.set(h.color).multiplyScalar(0.8 + 0.4 * rand(i * 5.9));
    paintTo(tone, m);
    const v = (at[0] / 3) * 4;
    bone.set(skinIndex.subarray(v, v + 4), m * 4);
    weight.set(Array.from(skinWeight.subarray(v, v + 4), byte), m * 4);
  }
  const part = (list, n) => list.slice(0, made * n);
  return {
    ...body,
    hRoot: part(root, 3),
    hNormal: part(up, 4),
    hWay: part(way, 4),
    hColor: part(tone, 4),
    hBone: part(bone, 4),
    hWeight: part(weight, 4),
  };
}

const LISTS = { Float32Array, Int8Array, Uint8Array, Int16Array, Uint32Array };
/** Creatures that tools/bake.mjs has worked out already. */
const baked = new Map();
export async function load(names) {
  await Promise.all(
    names.map(async (name) => {
      const { default: text, parts } = await import(`./build/${name}.js`);
      const bytes = Uint8Array.fromBase64
        ? Uint8Array.fromBase64(text)
        : Uint8Array.from(atob(text), (x) => x.charCodeAt(0));
      baked.set(
        name,
        Object.fromEntries(
          parts.map(([key, kind, from, count]) => [
            key,
            new LISTS[kind](bytes.buffer, from, count),
          ]),
        ),
      );
    }),
  );
}

/** A creature on the stage: skin over bones, and its fur. */
export class Sculpture {
  constructor(parent, o) {
    const d = baked.get(o.name) ?? work(o);
    const names = Object.keys(o.bones);
    this.bone = {};
    for (const name of names) {
      const [up, at] = o.bones[name];
      const bone = new THREE.Bone();
      this.bone[name] = bone;
      bone.userData.at = at;
      const base = up ? o.bones[up][1] : [0, 0, 0];
      bone.userData.home = at.map((v, i) => v - base[i]);
      bone.position.set(...bone.userData.home);
      if (up) this.bone[up].add(bone);
      else this.root = bone;
    }
    const geometry = new THREE.BufferGeometry();
    const put = (g, name, list, n, even = false) =>
      g.setAttribute(name, new THREE.BufferAttribute(list, n, even));
    put(geometry, 'position', d.position, 3);
    put(geometry, 'normal', d.normal, 4, true);
    put(geometry, 'tone', d.color, 4, true);
    put(geometry, 'before', d.before, 4, true);
    put(geometry, 'feel', d.feel, 4, true);
    put(geometry, 'skinIndex', d.skinIndex, 4);
    put(geometry, 'skinWeight', d.skinWeight, 4);
    geometry.setIndex(new THREE.BufferAttribute(d.index, 1));
    this.group = new THREE.Group();
    this.uniforms = {
      bones: { value: null },
      front: { value: new THREE.Vector4(0, 0, 0, 1e3) },
      edge: { value: 0.4 },
      bite: { value: new THREE.Vector4(0, 0, 0, 0) },
      grown: { value: 1 },
      wind: { value: new THREE.Vector3() },
      hairShine: { value: o.hairShine ?? 1 },
      glow: { value: new THREE.Color(0) },
    };
    this.material = flesh({ soft: o.soft, bump: o.bump, uniforms: this.uniforms });
    const mesh = new THREE.SkinnedMesh(geometry, this.material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(this.root);
    this.group.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(names.map((n) => this.bone[n]));
    this.group.add(mesh);
    mesh.bind(this.skeleton, new THREE.Matrix4());
    this.skeleton.computeBoneTexture();
    this.mesh = mesh;
    this.uniforms.bones.value = this.skeleton.boneTexture;
    // Only now: the bones have to be measured where they were sculpted.
    parent.add(this.group);
    if (!d.hRoot) return;
    const STEPS = 6;
    const strip = [];
    const faces = [];
    for (let i = 0; i <= STEPS; i++) strip.push(-1, i / STEPS, 0, 1, i / STEPS, 0);
    for (let i = 0; i < STEPS; i++)
      faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const hair = new THREE.InstancedBufferGeometry();
    hair.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
    hair.setAttribute('normal', new THREE.Float32BufferAttribute(strip, 3));
    hair.setIndex(faces);
    const each = (name, list, n, even) =>
      hair.setAttribute(name, new THREE.InstancedBufferAttribute(list, n, even));
    each('aRoot', d.hRoot, 3, false);
    each('aNormal', d.hNormal, 4, true);
    each('aWay', d.hWay, 4, true);
    each('aColor', d.hColor, 4, true);
    each('aBone', d.hBone, 4, false);
    each('aWeight', d.hWeight, 4, true);
    hair.instanceCount = d.hRoot.length / 3;
    const { look, depth } = hairMaterial(this.uniforms);
    this.fur = new THREE.Mesh(hair, look);
    this.fur.customDepthMaterial = depth;
    this.fur.castShadow = this.fur.receiveShadow = true;
    this.fur.frustumCulled = false;
    this.group.add(this.fur);
    // The bones already say where in the world every hair is.
    this.fur.updateMatrixWorld = () => {};
  }

  /** Back to the way it was sculpted; then the caller moves single bones. */
  rest() {
    for (const b of Object.values(this.bone)) {
      b.position.set(...b.userData.home);
      b.rotation.set(0, 0, 0);
      b.scale.set(1, 1, 1);
    }
  }

  /** After posing: the hair needs the bones too. */
  ready() {
    this.group.updateMatrixWorld(true);
    this.skeleton.update();
  }
}

/** Living skin: soft light, fine pores, wet places. Uses colour and feel of every point if the shape has them. */
export function flesh({
  soft = '#ff6a4a',
  bump = 0.25,
  points = true,
  color = '#ffffff',
  rough = 0.5,
  coat = 0,
  uniforms = {},
} = {}) {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: rough,
    clearcoat: points ? 1 : coat,
    clearcoatRoughness: 0.12,
  });
  material.defines = { ...material.defines, SOFT: '' };
  material.onBeforeCompile = (s) => {
    s.uniforms.softColor = { value: new THREE.Color(soft) };
    s.uniforms.poreSize = { value: bump };
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${points ? 'attribute vec4 tone, before, feel; varying vec4 vFeel; varying vec3 vTone, vBefore;' : ''} varying vec3 vRest;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n vRest = position; ${points ? 'vFeel = feel; vTone = tone.rgb * tone.rgb; vBefore = before.rgb * before.rgb;' : ''}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${points ? 'varying vec4 vFeel; varying vec3 vTone, vBefore; uniform vec4 front, bite; uniform float edge; uniform vec3 glow;' : ''} varying vec3 vRest; uniform float poreSize;
        float h3( vec3 p ) { p = fract( p * .3183 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
        float n3( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f );
          return mix( mix( mix( h3( i ), h3( i + vec3( 1, 0, 0 ) ), f.x ), mix( h3( i + vec3( 0, 1, 0 ) ), h3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
            mix( mix( h3( i + vec3( 0, 0, 1 ) ), h3( i + vec3( 1, 0, 1 ) ), f.x ), mix( h3( i + vec3( 0, 1, 1 ) ), h3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
        vec3 bumped( vec3 n, vec3 q, float amount ) {
          float e = .5; float c = n3( q );
          vec3 g = vec3( n3( q + vec3( e, 0, 0 ) ) - c, n3( q + vec3( 0, e, 0 ) ) - c, n3( q + vec3( 0, 0, e ) ) - c );
          return normalize( n - ( viewMatrix * vec4( g, 0. ) ).xyz * amount ); }`,
      )
      .replace(
        '#include <color_fragment>',
        !points
          ? '#include <color_fragment>'
          : `if ( distance( vRest, bite.xyz ) < bite.w + ( n3( vRest * 22. ) - .5 ) * .03 ) discard;
             float here = smoothstep( 0., 1., ( front.w - distance( vRest, front.xyz ) ) / edge + ( n3( vRest * 14. ) - .5 ) * .5 );
             diffuseColor.rgb *= mix( vBefore, vTone, here );
             float onion = mix( vFeel.w, vFeel.z, here );
             float turn = atan( vRest.z, vRest.x ) + ( n3( vRest * 3. ) - .5 ) * .06;
             float vein = pow( abs( sin( turn * 21. + n3( vec3( turn * 9., vRest.y * 1.5, 3. ) ) * 1.6 ) ), 14. ) * .75 + pow( abs( sin( turn * 67. + 1. ) ), 6. ) * .3;
             float spot = n3( vec3( turn * 7., vRest.y * 2.2, 1. ) ) * .6 + n3( vec3( turn * 40., vRest.y * 5., 7. ) ) * .4;
             diffuseColor.rgb *= mix( vec3( 1. ), mix( vec3( 1.18, 1.1, .95 ), vec3( .62, .4, .3 ), clamp( vein * .8 + ( spot - .5 ) * .9, 0., 1. ) ), onion );`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        points
          ? 'float roughnessFactor = clamp( vFeel.x + ( n3( vRest * 60. ) - .5 ) * .12, .05, 1. );'
          : '#include <roughnessmap_fragment>',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n normal = bumped( bumped( normal, vRest * 70., poreSize ), vRest * 24., poreSize * .7 );' +
          (points
            ? '\n if ( onion > .01 ) normal = normalize( normal + normalize( dFdx( vViewPosition ) ) * dFdx( vein ) * -1.2 * onion + normalize( dFdy( vViewPosition ) ) * dFdy( vein ) * -1.2 * onion );'
            : ''),
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>\n${points ? 'material.clearcoat = vFeel.y; if ( vFeel.x > .98 ) { material.specularColor *= 0.; material.specularColorBlended *= 0.; material.specularF90 = 0.; } totalEmissiveRadiance += glow * vTone;' : ''}`,
      );
  };
  material.customProgramCacheKey = () => `flesh ${points}`;
  return material;
}
