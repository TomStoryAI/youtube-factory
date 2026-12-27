// The places of film 002: a meadow, a city at night, space, the throat of the honse. And everything that flies about.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, flesh, mix, noise, rand, smooth } from './sculpt.js';

const TAU = Math.PI * 2;
const max0 = (x) => Math.max(0, x);
const NOISE = `
float h( vec3 p ) { p = fract( p * .3183 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float n( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f );
  return mix( mix( mix( h( i ), h( i + vec3( 1, 0, 0 ) ), f.x ), mix( h( i + vec3( 0, 1, 0 ) ), h( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( h( i + vec3( 0, 0, 1 ) ), h( i + vec3( 1, 0, 1 ) ), f.x ), mix( h( i + vec3( 0, 1, 1 ) ), h( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float fbm( vec3 p ) { float a = 0., w = .5; for ( int i = 0; i < 6; i++ ) { a += w * n( p ); p = p * 2.03 + 7.1; w *= .5; } return a; }
`;

/** A rounded block; e = 1 is an egg, small e is a box. */
export function block(w, h, d, e = 0.35, fine = 32) {
  const g = new THREE.SphereGeometry(1, fine, fine >> 1);
  const p = g.attributes.position;
  const f = (v) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, f(p.getX(i)) * w, f(p.getY(i)) * h, f(p.getZ(i)) * d);
  g.computeVertexNormals();
  return g;
}
const tinted = (g, color) => {
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3),
  );
  return g;
};
const shadowed = (m) => {
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
};

/** Changes a ready-made material: pieces of code before `main` and at the colour. */
function shaded(
  material,
  { uniforms = {}, vertex = '', start = '', color = '', emissive = '', key },
) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vN; ${start}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvP = position; vN = normal; ${vertex}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vP; varying vec3 vN; ${start} ${NOISE}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissive}`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

/** Sky all round. colours, sun, clouds, stars and coloured fog of space can be mixed. */
export function skyDome(scene) {
  const c = (x) => ({ value: new THREE.Color(x) });
  const u = {
    top: c('#4a90e0'),
    low: c('#ffe0b0'),
    sunColor: c('#fff0c0'),
    cloudColor: c('#ffffff'),
    sun: { value: new THREE.Vector3(0.4, 0.35, -1).normalize() },
    clouds: { value: 1 },
    stars: { value: 0 },
    nebula: { value: 0 },
    swirl: { value: 0 },
    power: { value: 1 },
    time: { value: 0 },
  };
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(400, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: u,
      vertexShader:
        'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,low,sunColor,cloudColor,sun; uniform float clouds,stars,nebula,swirl,power,time; ${NOISE}
      void main(){
        vec3 v=normalize(d); float y=max(v.y,0.);
        float a=swirl*(1.2-y)*2.5; vec3 w=vec3(cos(a)*v.x-sin(a)*v.z,v.y,sin(a)*v.x+cos(a)*v.z);
        vec3 c=mix(low,top,pow(y,.42));
        float s=max(dot(v,sun),0.); c+=sunColor*(pow(s,900.)*14.+pow(s,24.)*.55+pow(s,4.)*.22)*(1.-nebula);
        vec2 q=w.xz/(y+.16);
        float f=fbm(vec3(q*.75,time*.05)); float g=fbm(vec3(q*.75+.25,time*.05+.1));
        float k=smoothstep(.52,.7,f)*smoothstep(.0,.12,y)*clouds;
        c=mix(c,cloudColor*(.72+.9*clamp((f-g)*4.+.35,0.,1.))+sunColor*pow(s,6.)*.4,k*.92);
        if(stars>0.){ vec3 p=v*170.; vec3 i=floor(p); float r=h(i+3.); vec3 o=fract(p)-.5; float t=smoothstep(.985,1.,r)*exp(-dot(o,o)*26.); c+=t*vec3(.9+r,1.,1.4)*stars*5.; }
        if(nebula>0.){ float e=fbm(v*2.6+1.7); float e2=fbm(v*4.+e*2.); c+=nebula*(vec3(.75,.08,.7)*pow(e,3.)*2.2+vec3(.05,.3,.95)*pow(e2,3.5)*2.4+vec3(1.,.4,.1)*pow(e*e2,3.)*5.); }
        gl_FragColor=vec4(c*power,1.); }`,
    }),
  );
  m.frustumCulled = false;
  scene.add(m);
  return { mesh: m, u };
}

// --- meadow --------------------------------------------------------------------------------------------------
export class Meadow {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.u = {
      time: { value: 0 },
      grown: { value: 1 },
      gust: { value: 0.25 },
      dead: { value: 0 },
      softColor: { value: new THREE.Color('#8fd020') },
    };
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(160, 96).rotateX(-Math.PI / 2),
      shaded(new THREE.MeshStandardMaterial({ roughness: 0.95 }), {
        uniforms: this.u,
        start: 'uniform float grown, dead;',
        color: `float f = fbm( vP * 1.4 ); vec3 g = mix( vec3( .07, .13, .02 ), vec3( .17, .24, .045 ), f );
          g = mix( g, vec3( .14, .1, .05 ), smoothstep( .55, .7, fbm( vP * .9 + 9. ) ) * .6 );
          g = mix( g, vec3( .1, .035, .03 ), dead ); diffuseColor.rgb = g * mix( .02, 1., grown );`,
        key: 'ground',
      }),
    );
    ground.receiveShadow = true;
    this.group.add(ground);
    this.blades(150000, 17);
    this.flowers();
    this.trees();
  }

  blades(count, radius) {
    const STEPS = 6;
    const strip = [];
    const faces = [];
    for (let i = 0; i <= STEPS; i++) strip.push(-1, i / STEPS, 0, 1, i / STEPS, 0);
    for (let i = 0; i < STEPS; i++)
      faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(strip, 3));
    g.setIndex(faces);
    const root = new Float32Array(count * 3);
    const blade = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const a = rand(i * 1.3) * TAU;
      const r = radius * rand(i * 2.1 + 5) ** 0.62;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r - 1];
      const patch = noise(x * 0.9, 3, z * 0.9);
      // Short where the actors stand, so that their feet can be seen.
      const stage = smooth(1.6, 4.4, Math.hypot(x * 0.8, z - 0.4));
      root.set([x, 0, z], i * 3);
      blade.set(
        [
          rand(i * 3.7) * TAU,
          (0.1 + 0.42 * stage * (0.5 + 0.8 * patch)) * (0.6 + 0.7 * rand(i * 4.9)),
          0.25 + 0.7 * rand(i * 5.3),
          rand(i * 6.7) * 0.6 + patch * 0.4,
        ],
        i * 4,
      );
    }
    g.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 3));
    g.setAttribute('aBlade', new THREE.InstancedBufferAttribute(blade, 4));
    g.instanceCount = count;
    const u = this.u;
    const code = `attribute vec3 aRoot; attribute vec4 aBlade; uniform float time, grown, gust, dead; varying float vS; varying float vTone; vec3 bladeN;
      vec3 bladePoint() {
        float s = position.y, high = aBlade.y * grown;
        vec2 way = vec2( cos( aBlade.x ), sin( aBlade.x ) );
        float wave = sin( aRoot.x * .8 + time * 2.6 ) * .5 + sin( aRoot.x * 2.3 - aRoot.z * 1.7 + time * 4.3 ) * .3 + .4;
        vec2 bend = way * aBlade.z * .55 + vec2( wave, wave * .25 ) * gust;
        vec3 p = aRoot + vec3( bend.x * s * s, s * ( 1. - .28 * s * dot( bend, bend ) ), bend.y * s * s ) * high;
        vec3 side = vec3( - way.y, 0., way.x );
        bladeN = normalize( vec3( way.x, .9, way.y ) );
        vS = s; vTone = aBlade.w;
        return p + side * position.x * .0085 * ( 1. - s * s ) * ( .6 + aBlade.y * 1.6 ) * step( .01, grown ); }`;
    const change = (s, light) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${code}`)
        .replace('#include <begin_vertex>', 'vec3 transformed = bladePoint();');
      if (!light) return;
      s.vertexShader = s.vertexShader.replace(
        '#include <beginnormal_vertex>',
        'bladePoint(); vec3 objectNormal = bladeN;',
      );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying float vS, vTone; uniform float dead;',
        )
        .replace(
          '#include <normal_fragment_begin>',
          'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;',
        )
        .replace(
          '#include <color_fragment>',
          `vec3 g = mix( vec3( .1, .22, .02 ), vec3( .34, .46, .06 ), vTone ); g = mix( g * .35, g * 1.25, vS );
          diffuseColor.rgb = mix( g, vec3( .2, .06, .05 ) * ( .4 + vS ), dead );`,
        );
    };
    const look = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide });
    look.defines = { ...look.defines, SOFT: '' };
    look.onBeforeCompile = (s) => change(s, true);
    look.customProgramCacheKey = () => 'blade';
    const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    depth.onBeforeCompile = (s) => change(s, false);
    depth.customProgramCacheKey = () => 'blade depth';
    const m = shadowed(new THREE.Mesh(g, look));
    m.customDepthMaterial = depth;
    this.group.add(m);
  }

  flowers() {
    const kinds = [
      ['#ffffff', '#ffc020', 11],
      ['#ff6fa8', '#ffe070', 8],
      ['#8a6cff', '#fff0a0', 6],
    ];
    this.plants = kinds.map(([petal, heart, n], kind) => {
      const parts = [tinted(block(0.034, 0.018, 0.034, 1, 16).translate(0, 0.012, 0), heart)];
      for (let i = 0; i < n; i++)
        parts.push(
          tinted(
            block(0.055, 0.007, 0.022, 0.9, 14)
              .rotateZ(0.25)
              .translate(0.075, 0.01, 0)
              .rotateY((i / n) * TAU),
            petal,
          ),
        );
      const head = mergeGeometries(parts).rotateX(0.5).translate(0, 0.5, 0);
      const stem = tinted(
        new THREE.CylinderGeometry(0.006, 0.008, 0.5, 8).translate(0, 0.25, 0),
        '#3d7a18',
      );
      stem.deleteAttribute('uv');
      head.deleteAttribute('uv');
      const g = mergeGeometries([head, stem]);
      const COUNT = 150;
      const m = shadowed(
        new THREE.InstancedMesh(
          g,
          new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, sheen: 0.4 }),
          COUNT,
        ),
      );
      const spots = Array.from({ length: COUNT }, (_, i) => {
        const s = i + kind * 1000;
        const a = rand(s * 1.7) * TAU;
        const r = 2.3 + 10 * rand(s * 2.9) ** 0.8;
        return {
          x: Math.cos(a) * r,
          z: Math.sin(a) * r - 0.6,
          turn: rand(s * 4.1) * TAU,
          size: 0.7 + 0.7 * rand(s * 5.3),
          lean: (rand(s * 6.1) - 0.5) * 0.5,
        };
      }).filter((p) => !(p.z > 2 && Math.abs(p.x) < 1.6));
      m.count = spots.length;
      this.group.add(m);
      return { m, spots };
    });
  }

  trees() {
    const leaf = shaded(new THREE.MeshStandardMaterial({ roughness: 0.9 }), {
      uniforms: this.u,
      start: 'uniform float dead, grown;',
      color:
        'float f = fbm( vP * 9. ); diffuseColor.rgb = mix( mix( vec3( .07, .17, .03 ), vec3( .34, .5, .08 ), f * 1.2 ), vec3( .09, .02, .03 ), dead );',
      key: 'leaf',
    });
    const g = new THREE.IcosahedronGeometry(1, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const puff =
        0.75 +
        0.45 * noise(v.x * 2 + 9, v.y * 2 + 9, v.z * 2 + 9) +
        0.22 * noise(v.x * 6 + 9, v.y * 6 + 9, v.z * 6 + 9);
      v.multiplyScalar(puff);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    this.wood = shadowed(new THREE.InstancedMesh(g, leaf, 90));
    const m = new THREE.Matrix4();
    for (let i = 0; i < 90; i++) {
      const a = Math.PI * (1.02 + 0.96 * rand(i * 3.1));
      const r = 27 + 26 * rand(i * 4.7);
      const s = 1.6 + 2.6 * rand(i * 5.9);
      m.compose(
        new THREE.Vector3(Math.cos(a) * r, s * 0.7, Math.sin(a) * r),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(i) * 6, 0)),
        new THREE.Vector3(s, s * (1 + rand(i * 7.1) * 0.5), s),
      );
      this.wood.setMatrixAt(i, m);
    }
    this.group.add(this.wood);
  }

  set({ t, grown = 1, gust = 0.25, dead = 0 }) {
    this.u.time.value = t;
    this.u.grown.value = grown;
    this.u.gust.value = gust;
    this.u.dead.value = dead;
    this.wood.visible = grown > 0.05;
    this.wood.position.y = (grown - 1) * 6;
    const o = new THREE.Object3D();
    for (const { m, spots } of this.plants) {
      m.visible = grown > 0.02 && dead < 0.9;
      if (!m.visible) continue;
      spots.forEach((s, i) => {
        o.position.set(s.x, 0, s.z);
        o.rotation.set(
          0.08 * Math.sin(t * 2.2 + s.x),
          s.turn,
          s.lean - gust * 0.4 * (1 + 0.5 * Math.sin(t * 3 + s.x)),
          'ZXY',
        );
        o.scale.setScalar(Math.max(1e-4, s.size * smooth(0.15, 1, grown) * (1 - dead)));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  }
}

// --- city ----------------------------------------------------------------------------------------------------
export function carGeometry() {
  const body = [
    tinted(block(0.46, 0.13, 1, 0.45, 40).translate(0, 0.24, 0), '#ffffff'),
    tinted(block(0.39, 0.17, 0.52, 0.55, 32).translate(0, 0.44, -0.08), '#10151c'),
    tinted(block(0.35, 0.03, 0.4, 0.5, 24).translate(0, 0.6, -0.08), '#ffffff'),
    tinted(block(0.44, 0.04, 0.05, 0.5, 16).translate(0, 0.16, 0.97), '#222222'),
  ];
  for (const x of [-0.43, 0.43])
    for (const z of [-0.6, 0.62]) {
      body.push(
        tinted(
          new THREE.TorusGeometry(0.13, 0.055, 12, 28).rotateY(Math.PI / 2).translate(x, 0.17, z),
          '#0b0b0b',
        ),
      );
      body.push(tinted(block(0.04, 0.1, 0.1, 1, 16).translate(x, 0.17, z), '#b8bcc4'));
    }
  for (const x of [-0.31, 0.31]) {
    body.push(tinted(block(0.085, 0.05, 0.03, 0.8, 16).translate(x, 0.28, 0.98), '#fffbe0'));
    body.push(tinted(block(0.09, 0.04, 0.03, 0.8, 16).translate(x, 0.29, -0.98), '#ff1408'));
  }
  return mergeGeometries(body.map((g) => (g.index ? g.toNonIndexed() : g)));
}
const PAINTS = ['#e8203a', '#ffc400', '#1f8fff', '#f4f4f4', '#22c06a', '#ff6a00', '#c050ff'];

export class City {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.u = { beat: { value: 0 }, party: { value: 1 } };
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2),
      shaded(
        new THREE.MeshPhysicalMaterial({
          roughness: 0.32,
          clearcoat: 0.5,
          clearcoatRoughness: 0.15,
        }),
        {
          uniforms: this.u,
          start: 'uniform float beat;',
          color: `float f = fbm( vP * 6. ); diffuseColor.rgb = vec3( .018, .02, .026 ) * ( .6 + f );
          float mid = smoothstep( .035, .02, abs( vP.x ) ) * step( .45, fract( vP.z * .7 ) );
          float edge = smoothstep( .03, .015, abs( abs( vP.x ) - 1.32 ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .8, .75, .6 ), ( mid + edge ) * .8 );
          roughnessFix = mix( .5, .12, smoothstep( .45, .6, f ) );`,
          key: 'road',
        },
      ),
    );
    const before = road.material.onBeforeCompile;
    road.material.onBeforeCompile = (s) => {
      before(s);
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', 'void main() { float roughnessFix = .4;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughnessFix;');
    };
    road.receiveShadow = true;
    this.group.add(road);

    this.houses = [];
    for (let i = -9; i <= 9; i++)
      for (let j = -26; j <= 8; j++) {
        if (i === 0) continue;
        const s = i * 53 + j * 7.7;
        const x = i * 1.75 + Math.sign(i) * 0.75;
        const near = Math.abs(i) < 3;
        const high = (near ? 1.3 : 2.2) + (near ? 2.4 : 5.5) * rand(s * 1.9) ** 2.2;
        this.houses.push({
          x,
          z: j * 1.75,
          w: 0.52 + 0.24 * rand(s * 3.3),
          d: 0.52 + 0.24 * rand(s * 4.1),
          h: high,
          tone: rand(s * 5.7),
        });
      }
    const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1).translate(0, 0.5, 0);
    const N = this.houses.length;
    const dim = new Float32Array(N * 4);
    this.houses.forEach((b, i) => {
      dim.set([b.w, b.h, b.d, b.tone], i * 4);
    });
    g.setAttribute('aDim', new THREE.InstancedBufferAttribute(dim, 4));
    const wall = shaded(new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.25 }), {
      uniforms: this.u,
      start: 'varying vec4 vDim; uniform float beat, party;',
      vertex: 'vDim = aDim;',
      color: `
        vec3 q = vP * vDim.xyz * vec3( 2., 1., 2. ); vec3 an = abs( vN );
        vec2 w = an.y > .5 ? vec2( 0. ) : vec2( an.x > .5 ? q.z : q.x, q.y );
        vec2 cell = floor( w / vec2( .115, .15 ) ); vec2 inn = fract( w / vec2( .115, .15 ) );
        float pane = an.y > .5 ? 0. : smoothstep( .14, .2, inn.x ) * smoothstep( .86, .8, inn.x ) * smoothstep( .16, .22, inn.y ) * smoothstep( .84, .78, inn.y );
        float r = h( vec3( cell, vDim.w * 91. + an.x * 7. ) + .5 );
        vec3 wall = mix( vec3( .16, .15, .19 ), vec3( .34, .22, .2 ), step( .5, fract( vDim.w * 7. ) ) ) * ( .5 + vDim.w * .6 );
        diffuseColor.rgb = mix( wall * ( .75 + .4 * fbm( q * 6. ) ), vec3( .02, .025, .04 ), pane );`,
      emissive: `
        vec3 warm = mix( vec3( 1., .62, .25 ), vec3( .55, .8, 1. ), step( .8, fract( r * 13. ) ) );
        vec3 neon = .5 + .5 * cos( 6.283 * ( vDim.w * 3. + vec3( 0., .33, .67 ) ) + beat * .8 );
        totalEmissiveRadiance += pane * step( .66, r ) * warm * ( 1.1 + 1.6 * fract( r * 31. ) );
        float strip = an.y > .5 ? 0. : smoothstep( .03, .01, abs( vP.y - .985 ) * vDim.y ) + smoothstep( .012, .004, abs( abs( an.x > .5 ? q.z / vDim.z : q.x / vDim.x ) - .97 ) );
        totalEmissiveRadiance += strip * neon * neon * 5. * party * step( .35, fract( vDim.w * 17. ) );`,
      key: 'house',
    });
    const old = wall.onBeforeCompile;
    wall.onBeforeCompile = (s) => {
      old(s);
      s.vertexShader = s.vertexShader.replace(
        '#include <common>',
        '#include <common>\nattribute vec4 aDim;',
      );
    };
    this.walls = shadowed(new THREE.InstancedMesh(g, wall, N));
    this.group.add(this.walls);

    const COUNT = 150;
    const paint = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    });
    this.cars = shadowed(new THREE.InstancedMesh(carGeometry(), paint, COUNT));
    for (let i = 0; i < COUNT; i++)
      this.cars.setColorAt(i, new THREE.Color(PAINTS[i % PAINTS.length]));
    this.group.add(this.cars);
    this.o = new THREE.Object3D();
  }

  /** place(house, object, i) puts every house, drive(object, i) every car. */
  set({ b, place, drive, party = 1 }) {
    this.u.beat.value = b;
    this.u.party.value = party;
    const o = this.o;
    this.houses.forEach((h, i) => {
      o.position.set(h.x, 0, h.z);
      o.rotation.set(0, 0, 0);
      o.scale.set(h.w * 2, h.h, h.d * 2);
      place?.(h, o, i);
      o.updateMatrix();
      this.walls.setMatrixAt(i, o.matrix);
    });
    this.walls.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < this.cars.count; i++) {
      o.scale.setScalar(0.2);
      o.rotation.set(0, 0, 0);
      drive(o, i);
      o.updateMatrix();
      this.cars.setMatrixAt(i, o.matrix);
    }
    this.cars.instanceMatrix.needsUpdate = true;
  }
}

// --- things that fly -----------------------------------------------------------------------------------------
/** Many equal things; pose(object, i) puts them, scale 0 hides one. */
/** Height of a thing that falls and springs up again, lower each time. */
function bounce(y, speed, fall, t) {
  if (!fall) return y + speed * t;
  let [h, v, left] = [y, speed, t];
  for (let n = 0; n < 4; n++) {
    const down = (v + Math.sqrt(Math.max(0, v * v + 2 * fall * Math.max(0, h)))) / fall;
    if (left <= down) return h + v * left - (fall / 2) * left * left;
    left -= down;
    v = 0.42 * Math.abs(v - fall * down);
    h = 0;
  }
  return 0;
}
export class Swarm {
  constructor(parent, geometry, material, count, color) {
    this.mesh = shadowed(new THREE.InstancedMesh(geometry, material, count));
    if (color) for (let i = 0; i < count; i++) this.mesh.setColorAt(i, new THREE.Color(color(i)));
    parent.add(this.mesh);
    this.o = new THREE.Object3D();
  }
  set(pose) {
    this.mesh.visible = Boolean(pose);
    if (!pose) return;
    for (let i = 0; i < this.mesh.count; i++) {
      this.o.position.set(0, 0, 0);
      this.o.rotation.set(0, 0, 0);
      this.o.scale.setScalar(1);
      pose(this.o, i);
      this.o.updateMatrix();
      this.mesh.setMatrixAt(i, this.o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** Drops of juice: drawn out along their way, and they fall. dir = where most of them go. */
  spray(
    since,
    { from, dir = [0, 1, 0], speed = 4, wide = 0.8, size = 1, seed = 0, life = 0.8, fall = 9.8 },
  ) {
    if (since < 0 || since > life) return this.set(null);
    const v = new THREE.Vector3();
    const z = new THREE.Vector3(0, 0, 1);
    this.set((o, i) => {
      const s = i + seed * 613;
      const [a, b, c] = [rand(s * 1.7) - 0.5, rand(s * 2.9) - 0.5, rand(s * 4.3) - 0.5];
      const k = speed * (0.25 + rand(s * 6.1) ** 1.6);
      const drag = (1 - Math.exp(-since * 2.2)) / 2.2;
      v.set(dir[0] + a * 2 * wide, dir[1] + b * 2 * wide, dir[2] + c * 2 * wide).multiplyScalar(k);
      o.position.set(
        from[0] + v.x * drag,
        from[1] + v.y * drag - (fall / 2) * since * since,
        from[2] + v.z * drag,
      );
      v.multiplyScalar(Math.exp(-since * 2.2));
      v.y -= fall * since;
      const fast = v.length();
      o.quaternion.setFromUnitVectors(z, v.normalize());
      const r = size * (0.25 + 1.1 * rand(s * 8.7) ** 3) * smooth(life, life * 0.55, since);
      const long = 1 + Math.min(2.2, fast * 0.22);
      o.scale.set(
        Math.max(1e-4, r / Math.sqrt(long)),
        Math.max(1e-4, r / Math.sqrt(long)),
        Math.max(1e-4, r * long),
      );
      if (o.position.y < 0.015) o.scale.setScalar(1e-4);
    });
  }
  /** Bursts out of a point: seconds since the bang, and falls down to the ground. */
  burst(
    since,
    {
      from,
      speed = 4,
      up = 3,
      size = 1,
      floor = 0,
      seed = 0,
      life = 2.4,
      fall = 9.8,
      way = [0, 0, 0],
    },
  ) {
    if (since < 0 || since > life) return this.set(null);
    this.set((o, i) => {
      const s = i + seed * 977;
      const a = rand(s * 1.3) * TAU;
      const e = rand(s * 2.7) * 2 - 1;
      const v = speed * (0.35 + 0.9 * rand(s * 3.9));
      const f = Math.sqrt(1 - e * e);
      const y = bounce(from[1] - floor, e * v + up * rand(s * 5.1) + way[1], fall, since) + floor;
      o.position.set(
        from[0] + (Math.cos(a) * f * v + way[0]) * since,
        Math.max(floor + 0.02, y),
        from[2] + (Math.sin(a) * f * v + way[2]) * since,
      );
      o.rotation.set(rand(s) * 6 + since * 9 * e, rand(s * 7) * 6 + since * 7, 0);
      o.scale.setScalar(
        Math.max(1e-4, size * (0.4 + 0.9 * rand(s * 6.3)) * smooth(life, life * 0.7, since)),
      );
    });
  }
}

// --- space ---------------------------------------------------------------------------------------------------
/** A planet that can be bitten: bites are balls that are missing, with glowing rock inside. */
export class Planet {
  constructor(parent, { radius, moon = false }) {
    this.radius = radius;
    this.group = new THREE.Group();
    parent.add(this.group);
    this.bites = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0));
    const u = { bites: { value: this.bites }, time: { value: 0 } };
    this.u = u;
    const start = 'uniform vec4 bites[ 6 ]; uniform float time;';
    const gone =
      'for ( int i = 0; i < 6; i++ ) if ( distance( vP, bites[ i ].xyz ) < bites[ i ].w + ( n( vP * 9. ) - .5 ) * .06 ) discard;';
    const face = moon
      ? `float f = fbm( vP * 3. ); float cr = 0.; for ( int i = 0; i < 4; i++ ) { float k = 2.5 * pow( 1.9, float( i ) ); vec3 c = floor( vP * k ); vec3 o = fract( vP * k ) - .5; float q = length( o - ( h( c ) - .5 ) * .4 ) / ( .2 + .2 * h( c + 5. ) ); cr += ( smoothstep( 1.15, 1., q ) * smoothstep( .8, 1., q ) * .35 - smoothstep( .95, .7, q ) * .28 ); }
         diffuseColor.rgb = vec3( .52, .5, .47 ) * ( .55 + f * .7 ) * ( 1. + cr );`
      : `vec3 q = vP / ${radius.toFixed(3)}; float f = fbm( q * 1.9 + 3.3 ) + .12 * fbm( q * 9. ); float land = smoothstep( .545, .56, f );
         vec3 sea = mix( vec3( .004, .03, .12 ), vec3( .01, .16, .28 ), smoothstep( .46, .55, f ) );
         vec3 soil = mix( vec3( .04, .2, .02 ), vec3( .34, .24, .09 ), smoothstep( .6, .72, f + .1 * n( q * 5. ) ) ); soil = mix( soil, vec3( .8 ), smoothstep( .7, .76, f ) );
         diffuseColor.rgb = mix( sea, soil, land ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .92 ), smoothstep( .8, .88, abs( q.y ) + .08 * n( q * 9. ) ) );
         float cl = smoothstep( .5, .72, fbm( q * 3.4 + vec3( time * .03, 2., 0. ) + fbm( q * 2. ) * 1.4 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1. ), cl * .85 );`;
    const skin = shaded(new THREE.MeshPhysicalMaterial({ roughness: moon ? 0.95 : 0.55 }), {
      uniforms: u,
      start,
      color: `${gone}\n${face}`,
      key: `planet ${moon}`,
    });
    this.group.add(shadowed(new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 96), skin)));
    const rock = shaded(new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.BackSide }), {
      uniforms: { ...u, radius: { value: radius } },
      start: `${start} uniform float radius; varying vec3 vWhere;`,
      vertex: 'vWhere = ( instanceMatrix * vec4( position, 1. ) ).xyz;',
      color: `float deep = length( vWhere ) / radius; if ( deep > .995 ) discard;
        for ( int i = 0; i < 6; i++ ) if ( distance( vWhere, bites[ i ].xyz ) < bites[ i ].w * .985 ) discard;
        ${
          moon
            ? `float layer = deep * 9. + .25 * n( vWhere * 1.6 ); float line = smoothstep( .16, .04, abs( fract( layer ) - .5 ) );
        vec3 meat = mix( vec3( .93, .8, .9 ), vec3( .98, .94, .9 ), n( vWhere * 7. ) ) * ( .85 + .15 * n( vWhere * vec3( 30., 4., 30. ) ) );
        diffuseColor.rgb = mix( meat, vec3( .42, .05, .28 ), line * ( .55 + .45 * deep ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .3, .55, .1 ), smoothstep( .24, .1, deep ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .4, .38, .36 ), smoothstep( .955, .97, deep ) );`
            : 'diffuseColor.rgb = mix( vec3( .16, .06, .03 ), vec3( .3, .2, .13 ), smoothstep( .8, .98, deep ) );'
        }`,
      emissive: moon
        ? ''
        : 'float lava = pow( fbm( vWhere * 5. / radius + time * .4 ), 2. ) * 3.; totalEmissiveRadiance += mix( vec3( 9., 5., 1.4 ), vec3( 2.6, .22, .02 ), smoothstep( .15, .85, deep ) ) * lava * smoothstep( .97, .7, deep );',
      key: `rock ${moon}`,
    });
    this.holes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 64, 48), rock, 6);
    this.holes.frustumCulled = false;
    this.group.add(this.holes);
    if (moon) return;
    this.air = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.045, 96, 64),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'varying vec3 a,b; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); a=normalize(normalMatrix*normal); b=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
        uniforms: { left: { value: 1 } },
        fragmentShader:
          'varying vec3 a,b; uniform float left; void main(){ float k=1.-abs(dot(a,b)); gl_FragColor=vec4(vec3(.15,.5,1.)*pow(k,3.)*1.6*smoothstep(1.,.8,k)*left,1.); }',
      }),
    );
    this.group.add(this.air);
  }

  /** list of [direction, size 0 to 1, how deep]; missing ones are whole. */
  set(list, time) {
    const m = new THREE.Matrix4();
    this.u.time.value = time;
    if (this.air)
      this.air.material.uniforms.left.value = max0(1 - list.reduce((n, x) => n + x[1], 0) * 0.34);
    this.bites.forEach((b, i) => {
      const [d, k, r] = list[i] ?? [[0, 1, 0], 0, 1];
      const size = k > 0 ? this.radius * r : 0;
      const long = Math.hypot(...d);
      b.set(...d.map((x) => (x / long) * this.radius * (1.12 - 0.25 * k)), size);
      this.holes.setMatrixAt(
        i,
        m.makeScale(size || 1e-4, size || 1e-4, size || 1e-4).setPosition(b.x, b.y, b.z),
      );
    });
    this.holes.instanceMatrix.needsUpdate = true;
  }
}

// --- throat --------------------------------------------------------------------------------------------------
export const throatAt = (z) => [Math.sin(z * 0.16) * 1.5, Math.sin(z * 0.11 + 1) * 1.2];
export class Throat {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    const LONG = 70;
    const g = new THREE.CylinderGeometry(1, 1, LONG, 128, 700, true)
      .rotateX(Math.PI / 2)
      .translate(0, 0, -LONG / 2 + 4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const ring = Math.abs(Math.sin(z * 1.15)) ** 0.6;
      const r =
        1.55 +
        0.42 * ring +
        0.4 * (noise(x * 2 + 5, y * 2 + 5, z * 0.8) - 0.5) +
        0.12 * noise(x * 6, y * 6, z * 3);
      const [cx, cy] = throatAt(z);
      p.setXYZ(i, x * r + cx, y * r + cy, z);
    }
    g.computeVertexNormals();
    const meat = flesh({
      points: false,
      color: '#a85c76',
      soft: '#ff9a90',
      rough: 0.45,
      coat: 0.3,
      bump: 0.35,
    });
    meat.side = THREE.BackSide;
    const tube = new THREE.Mesh(g, meat);
    tube.receiveShadow = true;
    tube.frustumCulled = false;
    this.group.add(tube);
    const spike = block(0.1, 0.36, 0.085, 0.75, 28);
    const q = spike.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const k = 0.25 + 0.75 * smooth(0.36, -0.36, q.getY(i));
      q.setX(i, q.getX(i) * k);
      q.setZ(i, q.getZ(i) * k);
    }
    spike.computeVertexNormals();
    const RINGS = 24;
    const EACH = 16;
    const teeth = new Swarm(
      this.group,
      spike,
      flesh({ points: false, color: '#ffeccc', soft: '#ffb070', rough: 0.2, coat: 1, bump: 0.02 }),
      RINGS * EACH,
    );
    teeth.set((o, i) => {
      const ring = Math.floor(i / EACH);
      const a = ((i % EACH) / EACH) * TAU + ring * 0.21;
      const z = -(ring * Math.PI) / 1.15;
      const [cx, cy] = throatAt(z);
      const r = 1.42;
      o.position.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
      o.rotation.set(0, 0, a + Math.PI / 2);
      o.scale.setScalar(0.75 + 0.6 * rand(i * 3.3));
    });
  }
}
export { clamp, mix, rand, smooth };
