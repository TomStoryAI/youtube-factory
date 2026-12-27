// Film 004: a painter runs from his own painting. Flat oil paint at first, then every stroke stands in real space.
// He gets out, but the gallery is a painting too. It tears, and behind it hangs the first picture: second 0.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { bump, clamp, keys, mesh, mix, node, person, rand, smooth, TAU } from './kit.js';

export const seconds = 20;
/** The picture turns from flat to deep. */
export const OPEN = [2.35, 3.7];
export const CUT = { side: 6.5, out: 9, room: 11.5 };
export const LEAP = 10.3;
export const LAND = 12;
/** From here the gallery is seen as a picture: first it turns to paint, then it is torn into its middle. */
export const PAINTED = 13.9;
export const TORN = 16.7;

// From here the deep world and the flat canvas look exactly the same.
const EYE = new THREE.Vector3(0, 2.2, 20);
const FAR = 10; // from the eye to the canvas
const FLOOR = -3.7; // of the gallery
const TALL = Math.tan((25 * Math.PI) / 180);
const WIDE = (TALL * 9) / 16;
const HALF = [WIDE * FAR, TALL * FAR];
const HOLE = new THREE.Vector3(0.5, 20, -62);
/** Place in the world behind a point of the picture, both -1..1, at a distance from the eye. */
const behind = (x, y, far) => [x * WIDE * far, EYE.y + y * TALL * far, EYE.z - far];

/** 0: canvas, 1: world. */
export const open = (t) => smooth(OPEN[0], OPEN[1], t);
/** Behind this line the paint of the ground already flies. */
export const edge = (t) =>
  keys(
    [
      [0, -52],
      [3.5, -40],
      [6.5, -15],
      [9, -12],
      [11.5, -5],
      [12.35, 22],
    ],
    t,
  );

const NOISE = `float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }`;
// Presses the world onto the canvas along the rays of the eye. A little relief stays, or everything would lie in one plane.
const FLAT = `uniform vec3 eye; uniform float open; varying vec2 onCanvas; varying float farAway;
  vec3 press(vec3 p){ vec3 v=p-eye; float far=max(-v.z,.01); farAway=far;
    onCanvas=v.xy/far/vec2(${WIDE.toFixed(5)},${TALL.toFixed(5)});
    float flat_=${FAR.toFixed(1)}+.3*(1.-exp(-max(far-${FAR.toFixed(1)},0.)/35.))-.12*max(0.,1.-far/${FAR.toFixed(1)});
    // What lies nearer than the canvas stays paint on the canvas for ever.
    #ifdef BODY
    return eye+v*pow(flat_/far,1.-open); // only the painter may step out
    #else
    return eye+v*pow(flat_/far,far<${FAR.toFixed(1)}?1.:1.-open);
    #endif
  }`;
const CLIP = `if(max(abs(onCanvas.x),abs(onCanvas.y))>(farAway<${FAR.toFixed(1)}||open<.02?1.:1.+open*open*60.)) discard;`;

const strokeVertex = `attribute vec3 aP, aT, aC, aV; attribute vec4 aS; attribute vec2 aO;
  uniform float time, edge, way, drift; uniform vec3 hole, view; uniform float mouth;
  varying vec2 v; varying vec3 c; varying float seed, eaten, ratio; ${FLAT}
  void main(){
    vec3 p=aP, d=aT; float kind=aS.w, e=0.;
    #ifdef BODY
      p=(modelMatrix*vec4(aP,1.)).xyz; d=normalize(mat3(modelMatrix)*aT);
      vec3 n=normalize(mat3(modelMatrix)*aV);
      float light=dot(n,normalize(vec3(-.35,.6,.7)))*.5+.5, back=pow(max(0.,-n.z),1.5);
      c=aC*mix(vec3(.42,.5,.95),vec3(1.3,1.2,.95),light)+vec3(.9,.6,.15)*back*.35;
      p+=n*.012;
    #else
      c=aC;
      if(kind>.5&&kind<1.5){ // turns around the middle of its star or swirl
        float a=aO.y*time, r=length(aP.xy-aV.xy); vec2 q=aP.xy-aV.xy;
        mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a)); if(kind>1.2) q*=(mouth+(r-2.2)*(19.2-mouth)/17.)/r;
        p.xy=aV.xy+m*q; d.xy=m*d.xy;
      } else if(kind>1.5&&kind<2.5){ p.z=mod(aP.z-way+70.,92.)-70.; d.x+=.25*sin(p.z*.35+time*4.+p.x)*step(.5,d.y); }
      else if(kind>2.5) p.z-=drift;
      if(aO.x>0.) e=clamp((time-aO.x)/2.,0.,1.); else if(kind>1.5) e=clamp((edge+aS.z*5.-p.z)/24.,0.,1.);
      e*=e;
      vec3 q=p-hole; float a=2.4*pow(e,1.3);
      q.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy; vec3 to=normalize(-q+vec3(1e-4));
      p=hole+q*(1.-e); p+=(fract(aS.z*vec3(17.,31.,47.))-.5)*7.*e*(1.-e);
      d=normalize(mix(d,to,smoothstep(0.,.25,e)));
      c=mix(c,vec3(1.5,.95,.3),.55*smoothstep(.35,.95,e));
    #endif
    eaten=e; seed=aS.z; v=position.xy*2.; 
    float len=aS.x*(1.+1.6*e)*(1.-.6*e), wide=aS.y*(1.-.45*e); ratio=len/max(wide,.001);
    vec3 look=normalize(mix(eye,view,open)-p); vec3 b=normalize(cross(d,look)+vec3(1e-5));
    vec3 at=p+d*position.x*len+b*position.y*wide;
    // Long strokes are bent a little, as a wrist does it.
    at+=b*(position.x*position.x-.08)*len*.35*(fract(seed*9.7)-.5);
    #ifndef BODY
    // What has reached the eye of the swirl is gone, so the eye stays black.
    if(e>.985||(e>.3&&length(p.xy-hole.xy)<mouth*1.02)||(mouth>12.&&length((p.xy-eye.xy)/(eye.z-p.z)-(hole.xy-eye.xy)/(eye.z-hole.z))<mouth/82.)) at=vec3(0.,-999.,0.);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(press(at),1.); }`;
const strokeFragment = `uniform float open; varying float farAway; varying vec2 onCanvas, v; varying vec3 c; varying float seed, eaten, ratio; ${NOISE}
  float ridge(vec2 q){ return noise(vec2(q.x*ratio*.35+seed*91.,q.y*5.+seed*37.))*.6+noise(vec2(q.x*ratio*.6+seed*13.,q.y*12.+seed*71.))*.4; }
  void main(){ 
#ifndef BODY
${CLIP}
#endif

    float h=ridge(v), end=abs(v.x)+.34*noise(vec2(v.y*6.+seed*50.,seed*9.));
    if(end>1.05||abs(v.y)>.72+.3*noise(vec2(v.x*3.+seed*20.,seed*33.))) discard;
    if(h<.2+.3*smoothstep(.35,1.,v.x*.5+.5)&&abs(v.x)>.45) discard;
    float up=ridge(v+vec2(0.,.16))-h;
    // Two pigments that did not mix on the brush, and wet ridges that catch the light.
    vec3 k=c*(.74+.55*h); k=mix(k,k.brg*.6+k*.6,.22*noise(vec2(v.y*4.+seed*7.,seed*3.)));
    k*=(1.-up)*.62; k=max(vec3(0.),mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.28)); k+=c*.3*pow(max(0.,-up*2.4),2.);
    gl_FragColor=vec4(max(k,vec3(0.)),1.); }`;
const underVertex = `uniform vec3 color; varying vec3 c, w; ${FLAT}
  void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec3 n=normalize(mat3(modelMatrix)*normal);
    float light=dot(n,normalize(vec3(-.35,.6,.7)))*.5+.5;
    c=color*mix(vec3(.4,.48,.9),vec3(1.2,1.12,.95),light);
    gl_Position=projectionMatrix*viewMatrix*vec4(press(p.xyz),1.); }`;

/** Like keys, but glides through the keys instead of stopping at each one. */
function glide(list, t) {
  const last = list.length - 1;
  if (t <= list[0][0]) return list[0][1];
  if (t >= list[last][0]) return list[last][1];
  let i = 0;
  while (t > list[i + 1][0]) i++;
  const h = list[i + 1][0] - list[i][0];
  const k = (t - list[i][0]) / h;
  const slope = (n, c) => (list[n + 1][1][c] - list[n][1][c]) / (list[n + 1][0] - list[n][0]);
  const speed = (n, c) => {
    if (n === 0 || n === last) return 0;
    const [a, b] = [slope(n - 1, c), slope(n, c)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  return list[i][1].map(
    (v, c) =>
      (2 * k ** 3 - 3 * k * k + 1) * v +
      (k ** 3 - 2 * k * k + k) * h * speed(i, c) +
      (3 * k * k - 2 * k ** 3) * list[i + 1][1][c] +
      (k ** 3 - k * k) * h * speed(i + 1, c),
  );
}

export function film(scene, camera) {
  scene.background = new THREE.Color('#05060f');
  const shared = {
    eye: { value: EYE },
    open: { value: 0 },
    time: { value: 0 },
    edge: { value: 0 },
    way: { value: 0 },
    drift: { value: 0 },
    hole: { value: HOLE },
    view: { value: new THREE.Vector3() },
    mouth: { value: 0 },
  };
  const paint = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: strokeVertex,
    fragmentShader: strokeFragment,
    side: THREE.DoubleSide,
  });
  const bodyPaint = paint.clone();
  bodyPaint.uniforms = shared;
  bodyPaint.defines = { BODY: 1 };
  const under = (color, extra = '', clip = CLIP) =>
    new THREE.ShaderMaterial({
      uniforms: { ...shared, color: { value: new THREE.Color(color) } },
      vertexShader: underVertex,
      fragmentShader: `uniform float open, edge, time; varying float farAway; varying vec2 onCanvas; varying vec3 c, w; ${NOISE}
        void main(){ ${clip} ${extra} gl_FragColor=vec4(c,1.); }`,
      side: THREE.DoubleSide,
    });

  // ---------------------------------------------------------------- strokes
  let salt = 0;
  const dice = () => rand(++salt * 0.731 + 3);
  const hue = new THREE.Color();
  const tint = (list) => {
    const at = dice() * (list.length - 1);
    const i = Math.min(list.length - 2, Math.floor(at));
    return hue
      .set(list[i])
      .lerp(new THREE.Color(list[i + 1]), at - i)
      .multiplyScalar(0.82 + 0.36 * dice())
      .toArray();
  };
  const sheet = () => ({ aP: [], aT: [], aC: [], aV: [], aS: [], aO: [] });
  const SIZE = { aP: 3, aT: 3, aC: 3, aV: 3, aS: 4, aO: 2 };
  const world = sheet();
  const put = (
    to,
    p,
    d,
    color,
    long,
    wide,
    { kind = 0, around = [0, 0, 0], off = 0, turn = 0 } = {},
  ) => {
    to.aP.push(...p);
    to.aT.push(...d);
    to.aC.push(...color);
    to.aV.push(...around);
    to.aS.push(long, wide, dice(), kind);
    to.aO.push(off, turn);
  };
  const quad = new THREE.PlaneGeometry(1, 1, 6, 1);
  const hang = (from, material, parent) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    for (const [name, size] of Object.entries(SIZE))
      g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(from[name]), size));
    g.instanceCount = from.aS.length / 4;
    const m = new THREE.Mesh(g, material);
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };

  // Stars and moon: [x, y, distance, size]. The flow of the sky bends around them.
  const stars = [
    [-0.72, 0.5, 44, 3.4],
    [-0.2, 0.9, 62, 4.2],
    [0.72, 0.84, 56, 6.4, 'moon'],
    [-0.86, 0.86, 74, 4.4],
    [0.86, 0.3, 50, 2.5],
    [-0.5, 0.2, 66, 2.8],
    [0.3, 0.7, 40, 1.5],
    [-0.9, 0.16, 38, 1.7],
    [1.5, 0.6, 45, 3.4],
    [-1.6, 0.6, 50, 4],
    [2.3, 0.35, 60, 4],
    [-2.4, 0.3, 58, 4],
  ].map(([x, y, far, size, moon], i) => ({
    at: behind(x, y, far),
    size,
    moon,
    off: 4.3 + i * 0.42,
    far,
  }));

  const flow = (x, y) => {
    let a = [1, 0.35 * Math.sin(x * 0.11 + 1) + 0.3 * Math.sin(y * 0.2 + x * 0.05)];
    const bend = (cx, cy, r, way) => {
      const [dx, dy] = [x - cx, y - cy];
      const k = 2.6 * Math.exp(-((dx * dx + dy * dy) / (r * r)));
      const l = Math.hypot(dx, dy) + 0.01;
      a = [a[0] - (dy / l) * k * way, a[1] + (dx / l) * k * way];
    };
    bend(HOLE.x, HOLE.y, 21, 1);
    for (const s of stars) {
      const k = 118 / s.far;
      bend(s.at[0] * k, EYE.y + (s.at[1] - EYE.y) * k, s.size * 1.5 * k, 1);
    }
    const l = Math.hypot(...a);
    return [a[0] / l, a[1] / l, 0];
  };
  const BLUES = ['#0b1f66', '#123a9c', '#1c5fc4', '#3f93d8', '#143080', '#7cc4dc', '#0c2470'];
  for (let i = 0; i < 32000; i++) {
    const x = (dice() - 0.5) * 300;
    const y = -4 + dice() * 122;
    const d = flow(x, y);
    // Bands along the flow: light and dark blue lie next to each other as in brushed oil.
    const band = Math.sin(x * 0.12 * d[1] * 4 - y * 0.42 * d[0] * 1.6 + 2 * Math.sin(x * 0.07));
    const color = band > 0.8 ? tint(['#3f8fd4', '#7cc0d8', '#b8d8b8']) : tint(BLUES);
    const away = Math.hypot(x - HOLE.x, y - HOLE.y);
    put(
      world,
      [x, y, -106 + 6 * band + dice() * 5 + x * x * 0.0042],
      d,
      color,
      6.5 + dice() * 5,
      1.5 + dice() * 0.9,
      {
        off: 4 + away * 0.11 + dice() * 3,
      },
    );
  }
  // The great swirl is a funnel: flat from the front, a deep throat from the side.
  for (let i = 0; i < 12000; i++) {
    const k = dice();
    const r = 2.2 + 17 * k ** 0.62;
    const a = dice() * TAU;
    const arm = Math.sin(a * 2 - Math.log(r) * 5.2);
    const p = [
      HOLE.x + Math.cos(a) * r,
      HOLE.y + Math.sin(a) * r,
      HOLE.z - 25 * Math.exp(-(r - 2) / 3.6) + (dice() - 0.5) * 2 + r * 0.3,
    ];
    const d = [-Math.sin(a) - 0.3 * Math.cos(a), Math.cos(a) - 0.3 * Math.sin(a), 0];
    const color =
      arm > 0.5
        ? tint(r < 8 ? ['#fff3b0', '#ffd34a', '#ffb12a'] : ['#cfeadf', '#8fd0e6', '#fff0b4'])
        : tint(['#0d2a80', '#1f62c8', '#3b8fd9', '#102e86']);
    put(world, p, d, color, 2.2 + r * 0.16 + dice(), 0.55 + dice() * 0.45, {
      kind: 1.4,
      around: HOLE.toArray(),
      turn: 0.35 + 5.2 / (r + 1.5),
    });
  }
  for (const s of stars) {
    const count = Math.round(260 * s.size ** 0.9);
    for (let i = 0; i < count; i++) {
      const r = s.size * (0.06 + 0.94 * dice() ** 0.7);
      const k = r / s.size;
      const a = dice() * TAU;
      const z = (dice() - 0.5) * 2 * Math.sqrt(1 - k * k) * s.size * 0.8;
      let color =
        k < 0.3
          ? tint(['#fffbe0', '#fff0a0'])
          : k < 0.62
            ? tint(['#ffd54a', '#ffb52a', '#ffe98a'])
            : tint(['#9fd3c8', '#e8e6a0', '#4f9ad6']);
      if (k < 0.45) color = color.map((v) => v * 1.45);
      if (s.moon && k < 0.62) {
        // Crescent: a bite of dark light on one side.
        const bite = Math.hypot(Math.cos(a) * k + 0.26, Math.sin(a) * k - 0.12) < 0.47;
        color = bite
          ? tint(['#2a62b8', '#4f8fc8'])
          : tint(['#ffb01e', '#ff9414']).map((v) => v * 1.5);
      }
      put(
        world,
        [s.at[0] + Math.cos(a) * r, s.at[1] + Math.sin(a) * r, s.at[2] + z],
        [-Math.sin(a), Math.cos(a), 0],
        color,
        s.size * (0.16 + 0.22 * k),
        s.size * 0.085,
        { kind: 1, around: s.at, turn: 0.9 - 0.5 * k, off: s.off + dice() * 0.9 },
      );
    }
  }
  // Hills in three rows, each stroke follows the back of the hill.
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 2600; i++) {
      const x = (dice() - 0.5) * 110;
      const top = (q) =>
        [9, 6.4, 3.8][row] + 2.4 * Math.sin(q * 0.13 + row * 2) + 1.3 * Math.sin(q * 0.29 + row);
      const down = dice() ** 1.3 * 8;
      const slope = (top(x + 0.5) - top(x - 0.5)) * Math.exp(-down * 0.12);
      put(
        world,
        [x, top(x) - down, -54 + row * 5 + dice()],
        [1, slope, 0],
        down < 0.7
          ? tint(['#8fcbe0', '#4f8fd0'])
          : tint(
              [
                ['#1b3f94', '#2c66b8', '#173272'],
                ['#17407e', '#2f7fa8', '#143268'],
                ['#1d5a5e', '#2f8a74', '#163f58'],
              ][row],
            ),
        2.6 + dice() * 1.8,
        0.5 + dice() * 0.35,
        { off: 3.9 + (9 - row * 2.4) * 0.16 + Math.abs(x) * 0.035 + dice() * 0.8 },
      );
    }

  // Any solid body can be covered with strokes: its own skin gives the places and directions.
  const cover = (m, count, colors, long, wide, to, how = {}, local = false) => {
    const sampler = new MeshSurfaceSampler(m);
    sampler.setRandomGenerator?.(dice);
    sampler.randomFunction = dice;
    sampler.build();
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    if (!local) m.updateWorldMatrix(true, false);
    for (let i = 0; i < count; i++) {
      sampler.sample(p, n);
      if (!local) {
        p.applyMatrix4(m.matrixWorld);
        n.transformDirection(m.matrixWorld);
      }
      const d = new THREE.Vector3(
        how.lay ? 1 : 0.25 * (dice() - 0.5),
        how.lay ? 0 : 1,
        0.2 * (dice() - 0.5),
      );
      d.addScaledVector(n, -d.dot(n));
      if (d.length() < 0.2) d.set(1, 0, 0).addScaledVector(n, -n.x);
      d.normalize();
      const shade = local ? 1 : 0.72 + 0.5 * clamp(n.z * 0.7 + n.y * 0.5 - n.x * 0.3);
      put(
        to,
        p.toArray(),
        d.toArray(),
        tint(colors).map((v) => v * shade),
        long * (0.7 + 0.6 * dice()),
        wide * (0.7 + 0.6 * dice()),
        { ...how, around: local ? n.toArray() : [0, 0, 0] },
      );
    }
  };

  // ---------------------------------------------------------------- village
  const box = new THREE.BoxGeometry(1, 1, 1);
  const houses = [
    [-6.5, -16, 3.4, 2.4],
    [-10.5, -21, 4, 2.8],
    [6.2, -15, 3.6, 2.5],
    [10.5, -19, 3.8, 2.6],
    [4.6, -24, 3.4, 3],
    [-4.8, -27, 3.6, 2.6],
    [13.5, -27, 4.4, 3],
    [-14, -30, 4, 3],
    [8.5, -31, 4, 2.8],
    [-9, -34, 4.4, 3],
  ];
  const part = (geometry, p, scale) => {
    const m = new THREE.Mesh(geometry);
    m.position.set(...p);
    m.scale.set(...scale);
    return m;
  };
  const roof = new THREE.CylinderGeometry(0.62, 0.62, 1, 3, 1)
    .rotateX(Math.PI / 2)
    .rotateZ(Math.PI);
  houses.forEach(([x, z, w, low], i) => {
    const h = low * 1.75;
    const village = { kind: 3 };
    cover(
      part(box, [x, h / 2, z], [w, h, w]),
      1100,
      [
        ['#3a5fa8', '#6f8fc4', '#29468c'],
        ['#4a7a8c', '#8fb3b0', '#2f5a78'],
        ['#6a5a98', '#9a8cc0', '#40407c'],
      ][i % 3],
      0.6,
      0.17,
      world,
      { ...village, lay: true },
    );
    const top = part(roof, [x, h + w * 0.17, z], [w * 1.08, w * 0.62, w * 1.1]);
    cover(
      top,
      800,
      [
        ['#c4532e', '#e8863a', '#8c3440'],
        ['#4a5a9c', '#7a8cc8', '#2c3a74'],
        ['#b8842c', '#e0b04a', '#7a5a2c'],
      ][i % 3],
      0.62,
      0.17,
      world,
      village,
    );
    // Warm windows, thick and bright.
    for (const wx of [-0.24, 0.24])
      for (let k = 0; k < 12; k++)
        put(
          world,
          [x + wx * w + (dice() - 0.5) * 0.4, h * 0.66 + (dice() - 0.5) * 0.4, z + w / 2 + 0.32],
          [0.1, 1, 0],
          tint(['#ffcf3a', '#fff0a0', '#ffa92a']).map((v) => v * 2.3),
          0.6,
          0.22,
          village,
        );
  });
  const church = [7.4, -36];
  cover(
    part(box, [church[0], 3, church[1]], [3, 6, 3]),
    1500,
    ['#5f86c0', '#9ab8d8', '#38589c'],
    0.7,
    0.19,
    world,
    { kind: 3 },
  );
  cover(
    part(new THREE.ConeGeometry(0.75, 1, 4), [church[0], 10, church[1]], [2.6, 8, 2.6]),
    1300,
    ['#27407e', '#4f78b8', '#1b2c60'],
    0.9,
    0.18,
    world,
    { kind: 3 },
  );

  // ---------------------------------------------------------------- cypress: a dark flame
  for (let i = 0; i < 4200; i++) {
    const k = dice();
    const y = k * 10.4;
    const a = dice() * TAU;
    const wide =
      1.15 *
      Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.14)) ** 0.8 *
      (1 + 0.25 * Math.sin(y * 2.1 + a * 2));
    const sway = 0.28 * Math.sin(y * 0.8);
    put(
      world,
      [-3.7 + sway + Math.cos(a) * wide, y - 0.1, 0.5 + Math.sin(a) * wide],
      [0.42 * Math.cos(y * 1.3 + a), 1, 0.2 * Math.sin(a * 2)],
      Math.sin(a * 3 + y * 1.2) > 0.62
        ? tint(['#5f8c3a', '#b08a34', '#3f7a4a'])
        : tint(['#0d2a2c', '#1c4a38', '#12303f', '#2a5a34']),
      0.95 + dice() * 0.7,
      0.17 + dice() * 0.1,
      { off: 6.6 + (1 - k) * 1.1 + dice() * 0.5 },
    );
  }

  // ---------------------------------------------------------------- wheat and path, running past
  for (let i = 0; i < 30000; i++) {
    const s = dice() < 0.5 ? -1 : 1;
    const x = s * (1.35 + 21 * dice() ** 1.7);
    const z = dice() * 92 - 70;
    const row = Math.sin(x * 2.2 + 0.5 * Math.sin(z * 0.3));
    const h = 0.25 + dice() * (0.75 + 0.25 * row);
    put(
      world,
      [x, h, z],
      [0.35 * Math.sin(z * 0.4 + x) + 0.3 * (dice() - 0.5), 1, 0.25 * (dice() - 0.5)],
      h > 0.7
        ? tint(['#ffd34a', '#ffe99a', '#f2a51f'])
        : tint(['#b8761c', '#e09a24', '#7a5a24', '#4a6a3a']),
      0.8 + dice() * 0.5,
      0.1 + dice() * 0.09,
      { kind: 2 },
    );
  }
  for (let i = 0; i < 6500; i++) {
    const x = (dice() - 0.5) * 3.4;
    put(
      world,
      [x, 0.03 + dice() * 0.04, dice() * 92 - 70],
      [0.25 * (dice() - 0.5), 0, 1],
      Math.abs(x) > 1.2
        ? tint(['#5f8a4a', '#8c7a3a'])
        : tint(['#a87c9c', '#d8a88c', '#7c6aa8', '#e8c49a']),
      1 + dice() * 0.8,
      0.24 + dice() * 0.14,
      { kind: 2 },
    );
  }
  hang(world, paint, scene);

  // Underpainting, so that no hole shows between the strokes.
  const ground = mesh(
    new THREE.PlaneGeometry(60, 100, 60, 200),
    under('#5a3f2a', 'if(w.z<edge+1.5*noise(w.xz)) discard;'),
    scene,
    [0, -0.05, -28],
  );
  ground.rotation.x = -Math.PI / 2;
  const back = mesh(
    new THREE.PlaneGeometry(640, 300, 40, 40),
    under('#0a1748'),
    scene,
    [0, 30, -135],
  );
  for (const m of [ground, back]) m.frustumCulled = false;
  const throat = mesh(new THREE.CircleGeometry(1, 64), under('#02030a'), scene);
  throat.frustumCulled = false;

  // ---------------------------------------------------------------- the painter
  const hero = person(scene, {
    skin: '#e8b08a',
    top: '#2f6fc0',
    bottom: '#5a4a78',
    hair: '#c8551e',
    shoes: '#6a3420',
    size: 1.12,
  });
  const straw = '#ffd23f';
  mesh(
    new THREE.CylinderGeometry(0.52, 0.54, 0.045, 36),
    straw,
    hero.head,
    [0, 0.2, -0.02],
  ).rotation.x = -0.12;
  mesh(
    new THREE.CylinderGeometry(0.24, 0.31, 0.26, 28),
    straw,
    hero.head,
    [0, 0.33, -0.05],
  ).rotation.x = -0.12;
  mesh(
    new THREE.SphereGeometry(1, 24, 16),
    '#d8601c',
    hero.head,
    [0, -0.2, 0.1],
    [0.23, 0.17, 0.2],
  );
  hero.root.updateMatrixWorld(true);
  const parts = [];
  hero.root.traverse((o) => {
    if (o.isMesh) parts.push(o);
  });
  for (const m of parts) {
    m.geometry.computeBoundingSphere();
    const size =
      m.geometry.boundingSphere.radius * Math.cbrt(Math.abs(m.scale.x * m.scale.y * m.scale.z));
    const color = m.material.color;
    m.material = under(color, '', '');
    m.material.defines = { BODY: 1 };
    m.frustumCulled = false;
    if (size < 0.13) continue; // eyes, nose and mouth stay clear
    const one = sheet();
    const k = Math.cbrt(Math.abs(m.scale.x * m.scale.y * m.scale.z));
    const near = [
      color.clone().multiplyScalar(0.75),
      color,
      color.clone().lerp(new THREE.Color('#fff0c0'), 0.3),
    ];
    const shape = new THREE.Mesh(m.geometry);
    cover(shape, Math.round(3600 * size * size + 110), near, 0.17, 0.046, one, {}, true);
    // Strokes are measured in the world, only their places belong to the body part.
    hang(one, bodyPaint, m).userData.k = k;
  }

  // ---------------------------------------------------------------- gallery: a wall with a window, and a golden frame
  const wallShape = new THREE.Shape()
    .moveTo(-40, -5.2)
    .lineTo(40, -5.2)
    .lineTo(40, 26)
    .lineTo(-40, 26);
  const [hw, hh] = HALF;
  wallShape.holes.push(
    new THREE.Path()
      .moveTo(-hw, EYE.y - hh)
      .lineTo(-hw, EYE.y + hh)
      .lineTo(hw, EYE.y + hh)
      .lineTo(hw, EYE.y - hh),
  );
  const gallery = node(scene);
  const plaster = new THREE.ShaderMaterial({
    vertexShader:
      'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 w; ${NOISE} void main(){ vec2 q=(w.xy-vec2(0.,3.4))/vec2(7.5,9.);
      float lamp=exp(-dot(q,q)*1.1); vec3 c=mix(vec3(.018,.012,.03),vec3(.30,.075,.06),lamp);
      gl_FragColor=vec4(c*(.93+.1*noise(w.xy*9.)),1.); }`,
  });
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape), plaster);
  wall.position.z = EYE.z - FAR;
  gallery.add(wall);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 60),
    new THREE.ShaderMaterial({
      vertexShader:
        'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 w; uniform float shade; uniform vec3 feet; ${NOISE} void main(){
        // Herringbone boards, polished, with the lamp and his shadow on them.
        vec2 q=w.xz*1.25; float side=step(1.,mod(q.x,2.)); vec2 b=side>.5?vec2(q.x+q.y,q.y-q.x):vec2(q.y-q.x,q.x+q.y);
        float board=floor(b.y*1.5), line=smoothstep(0.,.07,fract(b.y*1.5))*smoothstep(0.,.04,mod(q.x,1.));
        float grain=noise(vec2(b.x*1.5+board*7.,b.y*22.));
        vec3 c=mix(vec3(.10,.035,.014),vec3(.25,.10,.035),.5*grain+.5*hash(vec2(board,side)))*(.45+.55*line);
        vec2 l=(w.xz-vec2(0.,16.))/vec2(6.5,8.); c*=.18+1.25*exp(-dot(l,l));
        c+=vec3(.5,.26,.08)*.35*exp(-pow((w.x)/3.4,2.)-pow((w.z-12.5)/2.6,2.))*(.7+.3*grain);
        c*=1.-.65*shade*exp(-dot((w.xz-feet.xz)/vec2(.75,.55),(w.xz-feet.xz)/vec2(.75,.55)));
        gl_FragColor=vec4(c,1.); }`,
      uniforms: { shade: { value: 0 }, feet: { value: new THREE.Vector3() } },
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR, EYE.z - FAR + 30);
  gallery.add(floor);
  const gold = new THREE.MeshStandardMaterial({
    color: '#d99a2b',
    metalness: 0.55,
    roughness: 0.34,
  });
  const profile = new THREE.Shape()
    .moveTo(0, 0)
    .lineTo(0, 0.16)
    .lineTo(0.1, 0.2)
    .lineTo(0.16, 0.34)
    .quadraticCurveTo(0.32, 0.2, 0.46, 0.42)
    .lineTo(0.6, 0.55)
    .lineTo(0.74, 0.5)
    .lineTo(0.8, 0);
  const rail = (long, at, angle) => {
    const g = new THREE.ExtrudeGeometry(profile, {
      depth: long + 1.6,
      bevelEnabled: false,
      curveSegments: 10,
      steps: 1,
    });
    g.translate(0, 0, -(long + 1.6) / 2);
    // Mitred corners.
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sign(p.getZ(i)) * (long / 2 + p.getX(i)));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, gold);
    const holder = node(gallery, at[0], at[1], EYE.z - FAR);
    holder.rotation.z = angle;
    m.rotation.set(Math.PI / 2, 0, 0);
    // profile x: outwards, profile y: towards the room
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, -1, 0),
    );
    holder.add(m);
  };
  rail(hh * 2, [hw, EYE.y], 0);
  rail(hh * 2, [-hw, EYE.y], Math.PI);
  rail(hw * 2, [0, EYE.y + hh], Math.PI / 2);
  rail(hw * 2, [0, EYE.y - hh], -Math.PI / 2);
  scene.add(new THREE.HemisphereLight('#ffdca8', '#402038', 1.3));
  for (const [x, y, z, color, power] of [
    [-3, 14, 19, '#ffe2b0', 4.2],
    [9, 4, 17, '#ffb870', 1.8],
  ]) {
    const lamp = new THREE.DirectionalLight(color, power);
    lamp.position.set(x, y, z);
    lamp.target.position.set(0, 2, 10);
    scene.add(lamp, lamp.target);
  }

  // ---------------------------------------------------------------- question
  const letters = [];
  ['CAN HE ESCAPE', 'HIS PAINTING?'].forEach((text, row) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 230;
    const ink = canvas.getContext('2d');
    ink.font = `900 150px "Arial Black", Arial`;
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    ink.lineJoin = 'round';
    ink.lineWidth = 34;
    ink.strokeStyle = '#0a0f2c';
    ink.strokeText(text, 700, 120);
    ink.fillStyle = row === 1 ? '#ffd23f' : '#fffaf0';
    ink.fillText(text, 700, 120);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 230 / 1400),
      new THREE.MeshBasicMaterial({
        map,
        color: new THREE.Color(1.3, 1.3, 1.3),
        transparent: true,
        depthTest: false,
      }),
    );
    m.renderOrder = 10;
    scene.add(m);
    letters.push(m);
  });

  // ---------------------------------------------------------------- the gallery as a picture
  // One more camera films the room; what it sees is painted, stroke by stroke, on a second canvas in front of the first.
  const NEAR = 9.75;
  const room = new THREE.WebGLRenderTarget(1080, 1920, { type: THREE.HalfFloatType, samples: 4 });
  const spy = new THREE.PerspectiveCamera(50, 9 / 16, 0.1, 600);
  const torn = {
    room: { value: room.texture },
    paint: { value: 0 },
    tear: { value: 0 },
    time: { value: 0 },
    open: { value: 1 },
  };
  const second = node(scene, 0, EYE.y, EYE.z - NEAR);
  const half = [WIDE * NEAR, TALL * NEAR];
  const bare = new THREE.Mesh(
    new THREE.PlaneGeometry(half[0] * 2, half[1] * 2),
    new THREE.ShaderMaterial({
      uniforms: torn,
      vertexShader:
        'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D room; uniform float tear, time; ${NOISE}
        void main(){ vec2 q=(v-vec2(.5,.62))*vec2(.5625,1.); float a=atan(q.y,q.x);
          float hole=tear*1.15-.10*noise(vec2(cos(a),sin(a))*5.)-.05*noise(vec2(cos(a),sin(a))*17.);
          if(length(q)<hole) discard;
          gl_FragColor=vec4(texture2D(room,v).rgb,1.); }`,
    }),
  );
  second.add(bare);
  const DABS = 32000; // the last 11,000 are fine ones where he stands
  const dab = new THREE.InstancedBufferGeometry();
  dab.index = quad.index;
  dab.setAttribute('position', quad.attributes.position);
  const spots2 = new Float32Array(DABS * 4);
  for (let i = 0; i < DABS; i++)
    spots2.set(
      i < 21000
        ? [dice(), dice(), dice(), dice()]
        : [0.32 + 0.36 * dice(), 0.06 + 0.56 * dice(), dice(), 2 + dice()],
      i * 4,
    );
  dab.setAttribute('aD', new THREE.InstancedBufferAttribute(spots2, 4));
  dab.instanceCount = DABS;
  const dabs = new THREE.Mesh(
    dab,
    new THREE.ShaderMaterial({
      uniforms: torn,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aD; uniform sampler2D room; uniform float paint, tear, time;
        varying vec2 v, onCanvas; varying vec3 c; varying float seed, eaten, ratio, farAway; ${NOISE}
        void main(){ float fine=step(1.5,aD.w), w=aD.w-2.*fine;
          vec2 size=vec2(${half[0].toFixed(4)},${half[1].toFixed(4)});
          vec2 q=(aD.xy-vec2(.5,.62))*vec2(.5625,1.); float r=length(q);
          c=texture2D(room,aD.xy).rgb*1.62; seed=aD.z; eaten=0.; onCanvas=vec2(0.); farAway=99.; v=position.xy*2.;
          // Paint creeps in from the edges and reaches him last.
          float from=.62-r*.75+.16*noise(aD.xy*9.); float on=smoothstep(from,from+.16,paint*.95);
          float a=6.2832*noise(aD.xy*vec2(2.2,3.6))+.5*sin(aD.x*9.); a=mix(a,atan(q.y,q.x)+1.45,.55);
          float e=clamp((tear*1.45-r-.12*w)/.42,0.,1.); e*=e;
          float turn=3.4*e; vec2 p=(aD.xy-.5)*2.*size, mid=vec2(0.,.24)*size;
          vec2 d=p-mid; d=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*d*(1.-e); p=mid+d; a+=turn+1.2*e;
          float len=(.24+.2*w)*(1.-.62*fine)*on*(1.+1.2*e)*(1.-.5*e), wide=(.062+.04*aD.z)*(1.-.5*fine)*on*(1.-.4*e); ratio=len/max(wide,.001);
          vec2 t2=vec2(cos(a),sin(a)); vec2 at=p+t2*position.x*len+vec2(-t2.y,t2.x)*(position.y*wide+(position.x*position.x-.08)*len*.4*(w-.5));
          float lift=.03+.05*aD.z+.05*fine+2.6*sin(3.1416*e)*(.35+w);
          if(e>.97||on<.02) lift=-9999.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(at,lift,1.); }`,
      fragmentShader: strokeFragment,
    }),
  );
  dabs.frustumCulled = false;
  second.add(dabs);

  const at = new THREE.Vector3();
  /** World and painter at a moment; also before second 0, for the picture that waits behind the gallery. */
  function state(t) {
    const o = open(t);
    shared.open.value = o;
    shared.time.value = t;
    shared.edge.value = edge(t);
    shared.way.value = 7.5 * t;
    shared.drift.value = 1.1 * t;
    const mouth = keys(
      [
        [0, 2.6],
        [3, 3.6],
        [7, 7.5],
        [11.5, 11],
        [13, 78],
      ],
      t,
    );
    shared.mouth.value = mouth;
    throat.position.set(HOLE.x, HOLE.y, HOLE.z - 27);
    throat.scale.setScalar(mouth * 1.45);

    // ------------------------------------------------ painter
    const last = t >= CUT.out;
    const jump = clamp((t - LEAP) / (LAND - LEAP));
    const fell = jump * (LAND - LEAP);
    const free = smooth(12.5, 12.9, t) * (1 - smooth(14, 14.4, t));
    const trapped = smooth(14.9, 15.5, t);
    const hop = free * Math.abs(Math.sin((t - 12.5) * 7.5)) * 0.55;
    const z = last
      ? mix(-7, 8.4, clamp((t - CUT.out) / (LEAP - CUT.out))) + 10.4 * jump + 1.8 * trapped
      : keys(
          [
            [0, 7.6],
            [2.4, 7.2],
            [4.2, 2],
            [9, 0.5],
          ],
          t,
        );
    hero.root.position.set(
      last ? 0.1 : 0.15 + 0.3 * Math.sin(t * 1.7),
      jump > 0 ? Math.max(FLOOR, 6.66 * fell - 5.2 * fell * fell) + hop : 0,
      z,
    );
    hero.root.rotation.set(0.3 * jump * (1 - smooth(LAND, LAND + 0.25, t)), 0, 0);
    const squash = 1 - 0.28 * bump(t, LAND + 0.08, 0.08, 0.35);
    hero.root.scale.set(1.12 / squash ** 0.5, 1.12 * squash, 1.12 / squash ** 0.5);
    const pound = trapped * (0.5 + 0.5 * Math.sin(t * 21));
    hero.pose(t * 14, 1 - 0.94 * smooth(LAND, LAND + 0.4, t) + 0.35 * trapped, {
      fear: mix(0.9, 0.35, free) * (1 - 0.4 * smooth(14, 14.4, t) * (1 - trapped)),
      lean: 0.24,
      raise: Math.max(
        smooth(0, 0.35, jump) * (1 - smooth(LAND, LAND + 0.3, t)) * 0.75,
        free,
        trapped * (0.62 + 0.25 * pound),
      ),
      bend: 0.5 * bump(t, LAND + 0.1, 0.1, 0.4),
      stride: 1 + 0.25 * jump * (1 - smooth(LAND, LAND + 0.3, t)),
      back:
        2.2 * bump(t, 5.2, 0.3, 0.7) +
        1.2 * bump(t, 7.6, 0.3, 0.7) +
        1.1 * bump(t, 14.35, 0.2, 0.25) -
        1.1 * bump(t, 14.75, 0.2, 0.2),
    });
    floor.material.uniforms.shade.value = smooth(LEAP + 0.7, LAND, t) * (1 - hop);
    floor.material.uniforms.feet.value.copy(hero.root.position);
  }

  const shots = {};
  shots.room = (cam, t) => {
    cam.fov = 50;
    const near = smooth(14.7, 15.6, t);
    cam.position.set(0, mix(-0.9, -1.3, near), 27.5);
    cam.lookAt(0, mix(0.5, 0.15, near), 10);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  };
  // Drawn before everything else: the room of this moment, for the canvas in front.
  const first = new THREE.Mesh(
    new THREE.PlaneGeometry(0.001, 0.001),
    new THREE.MeshBasicMaterial({ depthWrite: false }),
  );
  first.frustumCulled = false;
  first.renderOrder = -999;
  scene.add(first);
  let now = 0;
  first.onBeforeRender = (renderer) => {
    const target = renderer.getRenderTarget();
    const words = letters.map((m) => m.visible);
    second.visible = first.visible = false;
    for (const m of letters) m.visible = false;
    state(now);
    shots.room(spy, now);
    shared.view.value.copy(spy.position);
    renderer.setRenderTarget(room);
    renderer.clear();
    renderer.render(scene, spy);
    renderer.setRenderTarget(target);
    second.visible = first.visible = true;
    letters.forEach((m, i) => {
      m.visible = words[i];
    });
    state(now - seconds);
    scene.updateMatrixWorld(true);
    shared.view.value.copy(camera.position);
  };

  return function pose(t) {
    now = t;
    const picture = t >= PAINTED;
    second.visible = first.visible = picture;
    state(picture ? t - seconds : t);
    const o = shared.open.value;
    torn.paint.value = smooth(PAINTED, 15.2, t);
    torn.tear.value = clamp((t - TORN) / 1.7) ** 1.35;
    torn.time.value = t;

    // ------------------------------------------------ camera
    let pos;
    let aim;
    let fov = 50;
    if (t < CUT.side) {
      pos = glide(
        [
          [0, [0, 2.2, 19.6]],
          [1.15, [0, 2.2, 19.4]],
          [2.35, [9.6, 3.6, 21.5]],
          [2.95, [3.4, 3.0, 17.5]],
          [3.4, [0.7, 2.5, 12.6]],
          [4.3, [-0.7, 1.5, 7.8]],
          [6.5, [0.9, 1.0, 5.2]],
        ],
        t,
      );
      aim = glide(
        [
          [0, [0, 2.2, 0]],
          [1.15, [0, 2.2, 0]],
          [2.35, [0.4, 2.3, 9]],
          [3.35, [0, 3.6, 0]],
          [4.3, [0, 3.5, -4]],
          [6.5, [0, 3.9, -6]],
        ],
        t,
      );
      fov = keys(
        [
          [0, 50],
          [2.4, 50],
          [4.2, 62],
          [6.5, 64],
        ],
        t,
      );
    } else if (t < CUT.out) {
      pos = glide(
        [
          [6.5, [6.4, 3.4, 8.8]],
          [9, [4.2, 5.0, 9.2]],
        ],
        t,
      );
      aim = glide(
        [
          [6.5, [-1.2, 3.8, -4]],
          [9, [-0.4, 4.8, -8]],
        ],
        t,
      );
      fov = 58;
    } else if (t < CUT.room) {
      pos = glide(
        [
          [9, [-1.5, 2.0, 19.6]],
          [11.5, [-2.0, 2.2, 23.6]],
        ],
        t,
      );
      aim = glide(
        [
          [9, [0, 2.3, 8]],
          [11.5, [0, 2.4, 9]],
        ],
        t,
      );
    } else if (picture) {
      // From the eye the painted room fills the screen exactly. Then we step back and see the frame.
      pos = glide(
        [
          [PAINTED, EYE.toArray()],
          [15.1, EYE.toArray()],
          [16.7, [-6.2, 3.1, 24.2]],
          [18, [-3.2, 2.7, 23.6]],
          [seconds, [0, 2.2, 19.6]],
        ],
        t,
      );
      aim = glide(
        [
          [PAINTED, [0, 2.2, 10]],
          [15.1, [0, 2.2, 10]],
          [16.7, [0, 2.1, 10]],
          [seconds, [0, 2.2, 10]],
        ],
        t,
      );
    }
    camera.fov = fov;
    if (pos) {
      camera.position.set(...pos);
      camera.lookAt(...aim);
      camera.rotateZ(0.012 * Math.sin(t * 2.1) * o);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    if (!pos) shots.room(camera, t);
    shared.view.value.copy(camera.position);

    // Before the swing the words belong to the picture, then they fly into the swirl.
    const goal = EYE.clone().add(
      HOLE.clone()
        .sub(EYE)
        .multiplyScalar(FAR / (EYE.z - HOLE.z)),
    );
    letters.forEach((m, row) => {
      const e = clamp((t - 1.05 - row * 0.12) / 0.75) ** 2;
      // At the end the words come back for the next round.
      const again = smooth(19.1 + row * 0.12, 19.5 + row * 0.12, t);
      m.visible = e < 1 || again > 0;
      if (again > 0) {
        m.position.set(0, EYE.y + hh * (0.83 - row * 0.125), EYE.z - FAR + 0.4);
        m.rotation.z = 0;
        m.scale.setScalar(hw * 1.74 * again * (1 + 0.12 * Math.sin(Math.PI * again)));
        return;
      }
      at.set(0, EYE.y + hh * (0.83 - row * 0.125), EYE.z - FAR + 0.4);
      m.position.lerpVectors(at, goal, e);
      m.rotation.z = e * 3;
      m.scale.setScalar(hw * 1.74 * (1 - e));
    });

    const body = [
      [0, 0.5, 0, 0.3],
      [0, 1.2, 0, 0.32],
      [0, 1.9, 0, 0.32],
    ].map(([x, y, q, r]) => {
      const p = hero.root.localToWorld(new THREE.Vector3(x, y, q));
      return [p.x, p.y, p.z, r];
    });
    const away = Math.max(0, t - 6.6);
    return {
      painter: body,
      cypress: away
        ? []
        : [
            [-3.7, 1, 0.5, 1.3],
            [-3.7, 4, 0.5, 1.3],
          ],
    };
  };
}
