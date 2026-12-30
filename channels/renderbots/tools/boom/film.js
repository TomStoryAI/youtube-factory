import * as THREE from 'three';
import { church, empire, house, NIGHT } from '/domino/city.js';
import { lens, stage } from '/last/lens.js';
import { recorder } from '/race/encode.js';
import { block, DOZEN, TINT } from '/snow/props.js';
import { sittingCat } from '/table/cat.js';
import { earthMap } from '/table/earth.js';
import { festival, firework, rocket, sparkler } from './fire.js';
import { gear } from './gear.js';
import {
  air,
  BURSTS,
  bigger,
  CABINS,
  CAT,
  CLIMB,
  clamp,
  clock,
  crowd,
  EARTH,
  END,
  flash,
  LEAVE,
  LENGTH,
  label,
  lerp,
  look,
  MOON,
  POP,
  popped,
  real,
  SECONDS,
  STICK,
  SUN,
  smooth,
  stick,
  TOWER,
  town,
  trees,
  width,
} from './model.mjs';

const [W, H] = [1080, 1920];
/** The picture is always so wide in the units of the scene; the world shrinks instead of the camera flying. */
const VIEW = 10;
const TAU = Math.PI * 2;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const during = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
const renderer = stage(W, H);
/** `opening` of show.json: 'rockets', 'wordless' or 'sparkler', for the blind jury. */
const { opening = 'rockets' } = await (await fetch('/show.json')).json();
const rockets = opening !== 'sparkler';
const scene = new THREE.Scene();
NIGHT.value = 1;

const SKY = `
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }`;
const uniforms = {
  air: { value: 1 },
  dusk: { value: 1 },
  still: { value: new THREE.Matrix4() },
  lit: { value: new THREE.Color(0, 0, 0) },
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(300, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms,
    vertexShader:
      'varying vec3 d; uniform mat4 still; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(still)*position,1.); }',
    fragmentShader: `varying vec3 d; uniform float air, dusk; uniform vec3 lit; ${SKY}
      void main(){ vec3 e=normalize(d); vec2 p=e.xy/max(.2,abs(e.z));
        vec3 ground=mix(vec3(.105,.085,.20),vec3(.012,.022,.085),smoothstep(-.06,.42,e.y))+dusk*vec3(.30,.13,.20)*exp(-max(0.,e.y+.05)*4.)+lit*(.022+.07*exp(-max(0.,e.y)*5.));
        float band=exp(-pow((p.y*.8+p.x*.9-.1)*2.2,2.));
        vec3 space=vec3(.004,.007,.024)+band*.32*(vec3(.30,.10,.42)*pow(fbm(p*3.+4.),2.)*1.5+vec3(.05,.22,.42)*pow(fbm(p*2.+19.),2.)*1.3);
        vec3 c=mix(space,ground,air);
        for(int k=0;k<3;k++){ float z=26.+float(k)*24.; vec2 q=p*z, i=floor(q); float r=h(i+float(k)*31.); vec2 o=vec2(h(i+3.),h(i+9.))*.7+.15;
          c+=smoothstep(.88,1.,r)*exp(-dot(fract(q)-o,fract(q)-o)*(200.+600.*h(i+5.)))*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h(i+13.))*2.*mix(1.,.55*smoothstep(-.02,.2,e.y),air); }
        gl_FragColor=vec4(min(c,vec3(.68)),1.); }`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -10;
scene.add(sky);
{
  const s = new THREE.Scene();
  s.background = new THREE.Color('#2c3560');
  for (const [x, y, z, w, h, c, k] of [
    [-6, 6, 4, 5, 4, '#ffd9a8', 5],
    [7, 3, 3, 2, 6, '#9fc0ff', 4],
    [0, 8, -5, 9, 3, '#c08bff', 2],
  ]) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, 0.02).texture;
  scene.environmentIntensity = 0.42;
}
const moon = new THREE.DirectionalLight('#a9c0ff', 0.75);
const burst = new THREE.DirectionalLight('#ffffff', 0);
const spark = new THREE.PointLight('#ffb765', 0, 0, 2);
/** Warm light from the front while we are close to her: fur and eyes must be readable at once. */
const lamp = new THREE.DirectionalLight('#ffcf9a', 0);
for (const light of [moon, burst, lamp]) {
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = -0.0008;
  light.shadow.normalBias = 0.05;
}
const middle = v(0, -3, -3);
const from = v(0.1, 1, 0.45);
const lights = [
  { light: moon, dir: v(-0.6, 0.7, 0.5), wide: 0.12, centre: middle, reach: 18 },
  { light: burst, dir: from, wide: 0.2, centre: middle, reach: 18 },
  { light: lamp, dir: v(0.55, 0.5, 1), wide: 0.25, centre: middle, reach: 18 },
];
scene.add(spark);

// ---- The ground: snow, then streets, then the lights of a continent, then the ball it all lies on.
const earthPicture = earthMap();
const FINE = [110, 128];
function ground(big) {
  const [rings, parts] = FINE;
  const count = (rings + 1) * (parts + 1);
  const g = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const normal = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const flat = new THREE.BufferAttribute(new Float32Array(count * 2), 2);
  g.setAttribute('position', at);
  g.setAttribute('normal', normal);
  g.setAttribute('flat2', flat);
  const index = [];
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < parts; j++) {
      const q = i * (parts + 1) + j;
      index.push(q, q + parts + 1, q + 1, q + 1, q + parts + 1, q + parts + 2);
    }
  g.setIndex(index);
  const own = { size: { value: 1 }, air: uniforms.air, map2: { value: earthPicture.map } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, transparent: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 flat2; varying vec2 vF; varying vec3 vN3;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=flat2; vN3=normal;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vF; varying vec3 vN3; uniform float size, air; uniform sampler2D map2; vec3 lamps; ${SKY}
        /** Lamps on a grid as wide as m metres; far away they run together. */
        float lamp(vec2 p, float m, float few){ vec2 q=p/m, i=floor(q), f=fract(q); float w=max(fwidth(q.x),fwidth(q.y));
          vec2 o=.25+.5*vec2(h(i),h(i+7.)); float on=step(few,h(i+13.)); float r=max(.09,w*.8);
          return mix(on*exp(-dot(f-o,f-o)/(r*r))*min(1.,.0081/(r*r)*3.), (1.-few)*.05, smoothstep(.5,1.2,w)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { vec2 p=vF*size; float s=log(size)/2.302585; float d=length(vF);
          // The same snow at every size.
          float a=floor(s), u=fract(s); vec2 e=vF*pow(10.,u);
          float grain=mix(fbm(e*5.),fbm(e*.5),u);
          vec3 snow=vec3(.72,.79,.93)*(.72+.42*grain);
          float city=smoothstep(2.3,3.1,s);
          float land=1.; vec3 far=vec3(.2);
          { vec3 N=normalize(vN3); vec3 up=vec3(${geo().up}), no=vec3(${geo().north}), ea=vec3(${geo().east});
            vec3 q=up*N.y-no*N.z+ea*N.x; vec2 ll=vec2(atan(q.z,q.x)/6.2831853+.5,asin(clamp(q.y,-1.,1.))/3.14159265+.5);
            far=texture2D(map2,ll).rgb; land=smoothstep(.0,.05,far.r-far.b*.62+.02); }
          float wide=smoothstep(5.2,6.2,s);
          vec3 town=mix(vec3(.05,.07,.15),vec3(.22,.27,.42),mix(smoothstep(.45,.62,fbm(p/900.)),.4,smoothstep(4.,4.6,s)));
          diffuseColor.rgb=mix(mix(snow,town,city),far*.5,wide);
          land=mix(1.,land,wide);
          // Lamps: streets, then towns, then whole countries.
          float close=smoothstep(2.4,3.,s)*(1.-smoothstep(4.4,5.2,s));
          float crowd=smoothstep(.38,.7,fbm(p/7000.+3.));
          float street=0.; { vec2 q=(p+vec2(fbm(p/1700.),fbm(p/1700.+40.))*1500.*smoothstep(2.9,3.5,s))/vec2(270.,80.); vec2 f=abs(fract(q)-.5); vec2 w=fwidth(q); vec2 l=smoothstep(.5-.03-w,vec2(.5),f); street=max(l.x*min(1.,.05/w.x),l.y*min(1.,.05/w.y)); }
          lamps=vec3(1.,.62,.26)*close*(street*.22*(1.-smoothstep(3.7,4.3,s))+lamp(p,60.,.3)*1.2)*mix(1.,crowd,smoothstep(3.6,4.4,s));
          float mid=smoothstep(3.6,4.3,s)*(1.-smoothstep(5.6,6.4,s));
          float many=pow(smoothstep(.36,.78,fbm(p/60000.+9.)),1.5);
          lamps+=vec3(1.,.66,.3)*mid*(lamp(p,900.,.55)*2.2+lamp(p,350.,.6)*.8)*(.06+many);
          float all=smoothstep(4.9,5.6,s); float coast=pow(smoothstep(.42,.75,fbm(vN3.xz*26.+vN3.y*9.)),1.6);
          lamps+=vec3(1.,.7,.34)*all*land*(lamp(p,14000.,.6)*2.4+lamp(p,45000.,.55)*2.4)*(.05+coast)*smoothstep(.0,.25,vN3.y+.3);
          diffuseColor.a=${big ? 'air*air*exp(-pow(d/9.,2.))' : 'mix(1.,exp(-pow(d/15.,2.)),air)'}; }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance+=lamps*${big ? '0.' : '1.'};
        { float rim=pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),3.); totalEmissiveRadiance+=vec3(.16,.42,1.)*rim*(1.-air)*.9; }`,
      );
  };
  // Two grounds, two programs: without a name of its own the second one would get the first one's.
  m.customProgramCacheKey = () => `ground ${big}`;
  const o = new THREE.Mesh(g, m);
  o.receiveShadow = true;
  o.frustumCulled = false;
  o.renderOrder = -5;
  scene.add(o);
  let before = 0;
  return {
    mesh: o,
    lay(w, eye) {
      o.position.set((-eye[0] / w) * VIEW, (-eye[1] / w) * VIEW, (-eye[2] / w) * VIEW);
      if (w === before) return;
      before = w;
      own.size.value = w;
      const round = EARTH / w;
      const [near, far] = [0.01, Math.min(60, Math.PI * round)];
      for (let i = 0; i <= rings; i++) {
        const r = i ? near * (far / near) ** ((i - 1) / (rings - 1)) : 0;
        const q = r / round;
        // For small angles the difference of two big numbers would be noise.
        const down = -2 * round * Math.sin(q / 2) ** 2;
        const out = round * Math.sin(q);
        for (let j = 0; j <= parts; j++) {
          const a = (j / parts) * TAU;
          const [x, z] = [Math.sin(a), Math.cos(a)];
          const k = i * (parts + 1) + j;
          at.setXYZ(k, out * x * VIEW, down * VIEW, out * z * VIEW);
          normal.setXYZ(k, Math.sin(q) * x, Math.cos(q), Math.sin(q) * z);
          flat.setXY(k, r * x, r * z);
        }
      }
      at.needsUpdate = normal.needsUpdate = flat.needsUpdate = true;
    },
  };
}
/** The cat sits in New York. */
function geo() {
  const [la, lo] = [(40.7 * Math.PI) / 180, (-74 * Math.PI) / 180];
  const f = (l) => l.map((x) => x.toFixed(6)).join(',');
  return {
    up: f([Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]),
    north: f([-Math.sin(la) * Math.cos(lo), Math.cos(la), -Math.sin(la) * Math.sin(lo)]),
    east: f([-Math.sin(lo), 0, Math.cos(lo)]),
  };
}
const here = ground(false);
const there = ground(true);
// The thin blue air around the ball.
const halo = new THREE.Mesh(
  new THREE.PlaneGeometry(2.6, 2.6),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader:
      'varying vec2 v; void main(){ v=position.xy; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader:
      'varying vec2 v; uniform float air; void main(){ float r=length(v); gl_FragColor=vec4(vec3(.18,.45,1.)*exp(-max(0.,r-1.)*26.)*step(.96,r)*.75*(1.-air),1.); }',
  }),
);
halo.renderOrder = -6;
scene.add(halo);

// ---- What stands on it, in metres.
const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...more });
const village = new THREE.Group();
const towers = new THREE.Group();
const night = (o) => {
  // Somebody is at home.
  o.traverse((x) => {
    if (x.material?.metalness === 0.4 && x.material.color.getHexString() === '26384a') {
      x.material.emissive = new THREE.Color('#ffb454');
      x.material.emissiveIntensity = 1.1;
    }
  });
  return o;
};
CABINS.forEach(([x, z, turn], i) => {
  const o = night(house(['#c8574a', '#e8d6b0', '#6f93b8', '#d9a55a', '#b9c4cf'][i]));
  o.position.set(x, 0, z);
  o.rotation.y = turn;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 6.75, 3.5, 4, 1)
      .rotateY(Math.PI / 4)
      .scale(1.05, 1, 0.9)
      .translate(0, 7.55, 0),
    std('#eef4ff', { flatShading: true }),
  );
  cap.castShadow = cap.receiveShadow = true;
  o.add(cap);
  village.add(o);
});
{
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  const put = (o) => {
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    return o;
  };
  const list = trees();
  const pine = DOZEN.pine;
  pine.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(pine);
  const tall = size.max.y - size.min.y;
  pine.traverse((part) => {
    if (!part.isMesh) return;
    const o = put(new THREE.InstancedMesh(part.geometry, part.material, list.length));
    list.forEach(([x, z, h], i) => {
      m.compose(v(x, 0, z), q, v(1, 1, 1).multiplyScalar(h / tall)).multiply(part.matrixWorld);
      o.setMatrixAt(i, m);
    });
    village.add(o);
  });
  const blocks = town();
  const walls = block();
  const o = put(new THREE.InstancedMesh(walls.geometry, walls.material, blocks.length));
  blocks.forEach(([x, z, w, d, h, tint], i) => {
    o.setMatrixAt(i, m.compose(v(x, 0, z), q, v(w, h, d)));
    o.setColorAt(i, c.set(TINT[tint]).multiplyScalar(0.5));
  });
  towers.add(o);
  const high = empire();
  high.position.set(TOWER[0], 0, TOWER[1]);
  high.rotation.y = 0.35;
  towers.add(high);
  const tower = night(church());
  tower.position.set(64, 0, -78);
  tower.rotation.y = -0.6;
  village.add(tower);
}
scene.add(village, towers);

// ---- The cat with its sparkler, in its own units.
const cat = sittingCat(LENGTH);
const ears = cat.eyes[0].parent.children
  .filter((o) => Math.abs(Math.abs(o.position.x) - 0.0265) < 1e-6)
  .map((o) => ({ o, side: Math.sign(o.position.x), up: o.rotation.clone() }));
const her = new THREE.Group();
her.add(cat.holder);
const steel = std('#8d939c', { metalness: 1, roughness: 0.35 });
const burnt = std('#6a625a', { roughness: 0.95 });
// Burnt powder is full of lumps, and it glows only where it still burns.
const crust = (m) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vC;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=position*90.;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vC; float lump; ${SKY}`)
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nlump=fbm(vC.xy+vC.z*.7)*.6+fbm(vC.zy*2.3+5.)*.4; diffuseColor.rgb*=.35+1.3*lump;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance*=pow(smoothstep(.25,.75,lump),1.5)*vec3(1.,.55+.6*lump,1.);',
      );
  };
  return m;
};
const ember = std('#2a1208', { roughness: 1, emissive: '#ff5a14', emissiveIntensity: 1 });
/** The stick points along its own y; stick() of the model says where the paw holds it. */
const wand = new THREE.Group();
her.add(wand);
{
  crust(burnt);
  crust(ember);
  const long = STICK;
  const rod = (r, from2, to, m) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, to - from2, 20), m);
    o.position.y = (from2 + to) / 2;
    o.castShadow = o.receiveShadow = true;
    wand.add(o);
  };
  rod(0.011, -0.3, long * 0.45, steel);
  rod(0.019, long * 0.42, long - 0.09, burnt);
  rod(0.019, long - 0.09, long - 0.04, ember);
  const end = new THREE.Mesh(new THREE.SphereGeometry(0.019, 32, 20), ember);
  end.position.y = long - 0.04;
  wand.add(end);
}
const fizz = sparkler();
const things = gear();
if (rockets) her.add(things.group);
scene.add(her, fizz.group);

// ---- What lies out there: the moon whizzes past, the sun has been burning all the time, the planets run round it.
const crater = std('#c9ccd6', { roughness: 0.95 });
crater.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vC;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=position;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vC; ${SKY}`)
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      { vec2 p=vC.xy*2.6+vC.z*1.7; float sea=smoothstep(.42,.62,fbm(p*.8+3.)); float rim=0.;
        for(int k=0;k<3;k++){ vec2 q=p*(1.3+1.7*float(k)), i=floor(q), o=.3+.4*vec2(h(i),h(i+5.)); float d=length(fract(q)-o)/(.12+.16*h(i+9.));
          rim+=(smoothstep(.75,1.,d)*(1.-smoothstep(1.,1.3,d))*.35-(1.-smoothstep(.7,.95,d))*.22); }
        diffuseColor.rgb*=mix(1.,.55,sea)+rim; }`,
    )
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.42;');
};
const lune = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), crater);
const glare = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader:
      'varying vec2 v; void main(){ v=position.xy; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader:
      'varying vec2 v; void main(){ float r=length(v), a=atan(v.y,v.x); float ray=.6+.4*sin(a*6.)*sin(a*10.+1.); float e=max(0.,1.-r); vec3 c=vec3(1.,.95,.8)*pow(max(0.,1.-r*4.2),1.2)*4.+vec3(1.,.62,.2)*(pow(e,4.)*.9+pow(e,2.2)*.22*ray); gl_FragColor=vec4(c,1.); }',
  }),
);
scene.add(lune, glare);
const AU = 1.496e11;
const planets = [
  [0.39, 0.6, '#b9a48c', 0.05],
  [0.72, 2.4, '#ffd9a0', 0.075],
  [1, 4.62, '#5aa8ff', 0.08],
  [1.52, 3.5, '#ff6a3c', 0.065],
  [5.2, 0.85, '#e8b487', 0.17],
  [9.58, 2.75, '#f4d79a', 0.15],
].map(([far, turn, colour, size]) => {
  const o = new THREE.Mesh(
    new THREE.SphereGeometry(1, 40, 28),
    std(colour, { emissive: colour, emissiveIntensity: 0.35, roughness: 0.7 }),
  );
  if (far > 9)
    o.add(
      new THREE.Mesh(
        new THREE.RingGeometry(1.35, 2.1, 60).rotateX(-1.15).rotateY(0.3),
        std('#e9cf9d', { side: THREE.DoubleSide, emissive: '#e9cf9d', emissiveIntensity: 0.3 }),
      ),
    );
  const path = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 240 }, (_, i) =>
        v(Math.cos((i / 240) * TAU), 0, Math.sin((i / 240) * TAU)),
      ),
    ),
    new THREE.LineBasicMaterial({ color: '#a9c4ff', transparent: true, opacity: 0.55 }),
  );
  scene.add(o, path);
  return { far, turn, size, o, path };
});
/** The paths of the planets lie in one plane, seen from above at an angle. */
const LEAN = 0.95;

const party = festival(crowd());
scene.add(party);
const shells = BURSTS.slice(1, -1).map((b) => {
  const f = firework(b.k);
  const r = rocket();
  scene.add(f.group, r);
  return { ...b, ...f, rocket: r };
});

const SAMPLES = 24;
let turn = 0;
/** t: the flight; time: seconds of the film. */
function place(t, time) {
  const w = width(t);
  const eye = look(t);
  const big = bigger(t);
  const late = t > SECONDS / 2;
  const k = VIEW / w;
  const put = (o, [x, y, z], scale) => {
    o.position.set((x - eye[0]) * k, (y - eye[1]) * k, (z - eye[2]) * k);
    o.scale.setScalar(scale * k);
  };
  uniforms.air.value = clamp(air(t));
  here.lay(w, eye);
  here.mesh.visible = w < 6e9;
  there.mesh.visible = t > SECONDS - 2.2;
  if (there.mesh.visible) there.lay(big.w, big.look);
  put(halo, [0, -EARTH, 0], EARTH);
  halo.visible = w > 2e5 && w < 2e10;
  {
    // Too far away for the numbers of the graphics card: nearer and smaller looks the same.
    const far = (o, p, size, least = 0) => {
      put(o, p, size);
      const long = o.position.length();
      const s = Math.min(1, 4000 / long);
      o.position.multiplyScalar(s);
      o.scale.setScalar(Math.max(size * k * s, least * s));
    };
    const out = smooth(9.3, 10.6, t) * (1 - smooth(END - 1.6, END - 0.7, t));
    far(glare, SUN, 6.96e8 * 4);
    const long = glare.position.length();
    // As big as a star that hurts the eyes, whatever the distance.
    glare.scale.setScalar((0.045 * Math.hypot(long, 23.5) + 0.6) * out + 1e-6);
    glare.visible = out > 0;
    // Twice as big as it is, or nobody would see it.
    far(lune, MOON, 2 * 1.737e6);
    lune.rotation.y = t * 0.8;
    lune.visible = w > 1.5e8 && w < 3e9;
    const seen = smooth(15.9, 16.8, t) * (1 - smooth(END - 1.7, END - 1, t));
    for (const { far: r, turn: a0, size, o, path } of planets) {
      o.visible = path.visible = seen > 0.01 && (r > 4 ? t > 17 : t < 19.6);
      if (!o.visible) continue;
      const a = a0 + t * (0.5 / Math.sqrt(r));
      const [x, z] = [Math.cos(a) * r * AU, Math.sin(a) * r * AU];
      put(o, [SUN[0] + x, SUN[1] - z * Math.sin(LEAN), SUN[2] + z * Math.cos(LEAN)], 1);
      o.scale.setScalar(1.35 * size * seen);
      put(path, SUN, r * AU);
      path.rotation.x = LEAN;
      path.material.opacity = 0.95 * seen;
    }
  }
  // The cat: small in our world, and as big as the universe in the other one.
  const mine = late ? big : { w, look: eye };
  const own = VIEW / mine.w;
  const T = late ? time - LENGTH : time;
  const close = late ? smooth(END - 1.1, END - 0.3, t) : 1 - smooth(2.1, 2.9, time);
  uniforms.dusk.value = close;
  // The bigger world has the same trees and houses. They fade in: every picture is made of many, and they are in some of them.
  turn = (turn + 11) % SAMPLES;
  for (const o of [village, towers]) {
    const seen = late
      ? smooth(END - 1.1, END - 0.3, t) ** 2
      : 1 - (o === village ? smooth(900, 2500, w) : smooth(3500, 9000, w));
    o.position.set(-mine.look[0] * own, -mine.look[1] * own, -mine.look[2] * own);
    o.scale.setScalar(own);
    o.visible = (turn + 0.5) / SAMPLES < seen;
  }
  her.visible = late ? t > SECONDS - 3 : w < 400;
  // In space nothing gives the end away: the rockets come with the snow and the houses.
  things.group.visible = !late || (turn + 0.5) / SAMPLES < smooth(END - 1.1, END - 0.3, t) ** 2;
  her.scale.setScalar(CAT * own);
  her.position.set(-mine.look[0] * own, -mine.look[1] * own, -mine.look[2] * own);
  const hold = stick(T);
  wand.position.set(...hold.hand);
  wand.quaternion.setFromUnitVectors(v(0, 1, 0), v(...hold.dir));
  fizz.group.position.set(...hold.tip.map((x, i) => (x * CAT - mine.look[i]) * own));
  fizz.group.scale.setScalar(own);
  const power = late
    ? smooth(BURSTS.at(-1).at - 0.12, BURSTS.at(-1).at + 0.3, t)
    : 1 - smooth(3, 3.6, t);
  const core = late ? smooth(END - 1, END - 0.35, t) : power;
  fizz.show(time, power, core);
  ember.emissiveIntensity = 1.6 + 0.5 * Math.sin((time * TAU * 95) / LENGTH);
  const flicker =
    0.85 + 0.15 * Math.sin((time * TAU * 249) / LENGTH) * Math.sin((time * TAU * 151) / LENGTH);
  spark.position.copy(fizz.group.position);
  spark.intensity = 0.9 * flicker * (late ? core : power) * (CAT * own) ** 2 * 1.1;

  let hot = { fire: 0, cord: 0, puff: 0 };
  if (rockets) {
    hot = things.show(T);
    const lights2 = 0.5 * hot.cord * flicker + 5 * hot.fire * flicker;
    hot.heat.intensity = lights2 * (CAT * own) ** 2;
  }

  // What she sees: the fuse, the small rocket, then the giant one. At the bang she ducks and lays her ears back.
  const giant = during(T, 0.5, 0.72, 1.06, 1.16) + smooth(LEAVE - 0.3, LEAVE, T);
  const small = during(T, 1.0, 1.12, LEAVE - 0.3, LEAVE);
  const fright = during(T, POP - 0.02, POP + 0.07, 3.2, 3.8);
  ears.forEach(({ o, side, up }) => {
    o.rotation.set(up.x - 0.35 * fright, up.y - side * 0.5 * fright, up.z - side * 0.62 * fright);
  });
  cat.pose({
    at: [hold.hand[0], hold.hand[1], hold.hand[2] - 0.02],
    press: 0.35,
    look: [0.52 - 0.02 * giant, 0.02 + 0.4 * giant + 0.3 * small],
    tilt: 0.05 + 0.04 * Math.sin((time / LENGTH) * TAU * 5) - 0.06 * giant,
    lid: lerp(0.14, 0, Math.min(1, giant + small + fright)),
    bob: -0.09 * during(T, POP - 0.02, POP + 0.06, POP + 0.2, POP + 0.6),
    t: time,
  });

  put(party, [0, 0, 0], 1);
  party.show(t);
  party.visible = t > 2 && t < 19.8;

  // Fireworks.
  let strong = 0;
  burst.color.set(0, 0, 0);
  for (const s of shells) {
    const a = t - s.at;
    put(s.group, s.mid, s.size / 2);
    s.show(a);
    const f = flash(a);
    burst.color.add(s.tint.clone().lerp(new THREE.Color('#fff'), 0.35).multiplyScalar(f));
    strong = Math.max(strong, f);
    put(s.rocket, [0.04 * s.size, 0, -0.1 * s.size], s.high);
    // One from the left, one from the right.
    if (s.k % 2) s.rocket.scale.x *= -1;
    // The first one is no streak: it is the big rocket itself.
    s.rocket.show(s.k >= 8 || (rockets && s.k === 1) ? 0 : 1 + a / CLIMB);
  }
  burst.color.add(new THREE.Color('#ffcf8a').multiplyScalar(0.55 * hot.puff + 0.2 * hot.fire));
  burst.intensity = lerp(2.6, 1.3, smooth(1500, 12000, w));
  uniforms.lit.value.copy(burst.color);
  // The bigger the place, the darker its night: then the lamps can be seen.
  const dim = 1 - 0.6 * during(t, 3.9, 4.9, 9, 10);
  moon.intensity = (lerp(0.75, 1.1, 1 - uniforms.air.value) + 0.35 * close) * dim;
  lamp.intensity = 1.5 * close;
  scene.environmentIntensity = (0.42 + 0.3 * close) * dim;

  const away = VIEW * 2.35;
  const c = v(0, -0.12 * VIEW, away);
  uniforms.still.value.lookAt(c, v(), v(0, 1, 0)).invert();
  // A small shake with every bang.
  const shake = strong ** 3 * 0.05 + 0.03 * hot.puff + 0.02 * hot.fire;
  const target = v(Math.sin(t * 91 + time * 80) * shake, Math.cos(t * 83 + time * 71) * shake, 0);
  return {
    from: c,
    look: target,
    focus: v(0, 0, 0.3),
    fov: (2 * Math.atan(H / W / 2 / 2.35) * 180) / Math.PI,
    open: 0.05 * (1 - smooth(1.5, 4, t) + smooth(END - 1, END - 0.2, t)),
  };
}
const drawAll = lens({
  renderer,
  scene,
  W,
  H,
  SECONDS: LENGTH,
  SAMPLES,
  lights,
  place: (time) => place(clock(time), time),
  near: 0.5,
  far: 200000,
  soft: 0.5,
});
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const g = canvas.getContext('2d');
function text(words, x, y, size, fill, pop = 0) {
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `900 ${size}px "Arial Black", Arial`;
  g.translate(x, y);
  const fit = Math.min(1 + pop, 1010 / g.measureText(words).width);
  g.scale(fit, fit);
  g.lineWidth = size * 0.17;
  g.strokeStyle = '#0d1330';
  g.strokeText(words, 0, 0);
  g.fillStyle = fill;
  g.fillText(words, 0, 0);
  g.restore();
}
function picture(time) {
  drawAll(time);
  const t = clock(time);
  g.drawImage(renderer.domElement, 0, 0);
  const words = label(t).split('|');
  if (opening === 'wordless' && words.length > 1) return;
  if (!rockets && words.length > 1) words.splice(0, 2, BURSTS[0].name);
  words.forEach((word, i) => {
    text(
      word,
      W / 2,
      215 + 150 * i,
      words.length > 1 ? 118 : 150,
      i ? '#ffffff' : '#ffd23c',
      popped(t),
    );
  });
}

window.seconds = LENGTH;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(real(BURSTS[4].at + 0.3));
recorder(canvas, picture);
window.ready = true;
