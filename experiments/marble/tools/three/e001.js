import * as THREE from 'three'

// One glass marble, one ramp cut from laminated plywood.
// The marble climbs up from behind the crest, almost stops there, tips over, speeds up as
// gravity says and rolls out under the camera; by then it is on its way up behind the crest again.

export const seconds = 6

// ---------- the ramp and the roll, in numbers ----------
const R = 0.62 // marble radius
const HI = 9.7 // height of the crest, before its rounding
const SLOPE = 0.82
const A = -5.2 // where the crest breaks into the slope
const B = 4.4 // where the slope runs out
const BACK = 0.55 // the climb behind the crest
const C = -5.9 // where that climb ends
const K = 0.75 // how round both bends are
const W = 1.5 // half width of the ramp
const Z0 = -16
const Z1 = 16

const G = 5.2 // gravity
const V0 = 1.05 // speed at the highest point
const START = -8.2 // out of sight behind the crest
const PHASE = 1.25 // seconds between that start and t = 0

const soft = (x) => K * Math.log(1 + Math.exp(x / K))
const sig = (x) => 1 / (1 + Math.exp(-x / K))
const height = (z) => HI - SLOPE * (soft(z - A) - soft(z - B)) - BACK * soft(C - z)
const slope = (z) => -SLOPE * (sig(z - A) - sig(z - B)) + BACK * sig(C - z)

// centre of the marble when it touches the groove at z
function centre(z) {
  const d = slope(z)
  const l = Math.hypot(1, d)
  return { y: height(z) + R / l, z: z - (d / l) * R }
}

// Rolling without slipping: v^2 = v0^2 + (10/7) g * drop. Tabulated once.
function rollTable() {
  const dz = 0.004
  const rows = []
  let p = centre(START)
  let top = p.y
  for (let z = START; z < B; z += dz) top = Math.max(top, centre(z).y)
  let time = 0
  let dist = 0
  for (let z = START; z < 40; z += dz) {
    const q = centre(z)
    const ds = Math.hypot(q.y - p.y, q.z - p.z)
    const v = Math.sqrt(V0 * V0 + (10 / 7) * G * Math.max(0, top - q.y))
    time += ds / v
    dist += ds
    rows.push([time, q.y, q.z, dist])
    p = q
    if (time > seconds + 0.1) break
  }
  return rows
}

function sample(rows, time) {
  let a = 0
  let b = rows.length - 1
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (rows[m][0] <= time) a = m
    else b = m
  }
  const k = Math.min(1, Math.max(0, (time - rows[a][0]) / (rows[b][0] - rows[a][0])))
  const mix = (i) => rows[a][i] + (rows[b][i] - rows[a][i]) * k
  return { y: mix(1), z: mix(2), dist: mix(3) }
}

// ---------- the world, shared by every surface (so the glass can see it too) ----------
const f = (x) => Number(x).toFixed(5)
const WORLD = /* glsl */ `
uniform vec3 uM;
uniform mat3 uQ;
const float R = ${f(R)};
const float W = ${f(W)};
const vec3 L = normalize(vec3(-0.62, 0.90, -0.30));
const vec3 KEY = vec3(2.55, 2.08, 1.50);

float h13(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){
  vec3 i = floor(p), u = fract(p); u = u*u*(3.-2.*u);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),u.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),u.x),u.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),u.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),u.x),u.y),u.z);
}
float sp(float x){ return ${f(K)} * log(1. + exp(x / ${f(K)})); }
float bed(float z){ return ${f(HI)} - ${f(SLOPE)} * (sp(z - ${f(A)}) - sp(z - ${f(B)})) - ${f(BACK)} * sp(${f(C)} - z); }
float across(float x){
  float gr = 1.02, d = .36, k = .07;
  float a = gr - sqrt(max(gr*gr - x*x, 0.));
  float h = clamp(.5 + .5*(d - a)/k, 0., 1.);
  float y = mix(d, a, h) - k*h*(1.-h);
  float e = max(0., abs(x) - (W - .10));
  return y - (.10 - sqrt(max(.01 - e*e, 0.)));
}
float topY(vec2 q){ return bed(q.y) + across(q.x); }
vec3 topN(vec2 q){
  float e = .004;
  float x = clamp(q.x, -W + .012, W - .012);
  return normalize(vec3(across(x-e) - across(x+e), 2.*e, bed(q.y-e) - bed(q.y+e)));
}

vec3 sky(vec3 d){
  d = normalize(vec3(d.x, max(d.y, 0.), d.z));
  vec3 lo = vec3(.008, .050, .060), hi = vec3(.002, .012, .021);
  vec3 c = mix(lo, hi, smoothstep(-.02, .65, d.y));
  vec3 g = normalize(vec3(-.20, .16, -1.));
  float a = acos(clamp(dot(d, g), -1., 1.));
  c += vec3(.045, .150, .150) * exp(-a*a*7.) + vec3(.10, .15, .11) * exp(-a*a*34.);
  return c;
}
// the lamp, only ever seen as a reflection
vec3 lamp(vec3 d){
  vec3 u = normalize(cross(L, vec3(0,1,0))), v = cross(u, L);
  float k = dot(d, L); k = max(k, .001);
  vec2 q = vec2(dot(d,u), dot(d,v)) / k;
  float b = step(.002, k) * smoothstep(.30,.25,abs(q.x)) * smoothstep(.42,.37,abs(q.y));
  
  // and a tall window in front, to the left
  vec3 w = normalize(vec3(-.62, .66, .55)), s = normalize(cross(w, vec3(0,1,0))), r = cross(s, w);
  float j = dot(d, w);
  vec2 e = vec2(dot(d,s), dot(d,r)) / max(j, .001);
  float g = j > 0. ? smoothstep(.24,.21,abs(e.x)) * smoothstep(.40,.37,abs(e.y)) * smoothstep(.012,.022,abs(e.x)) * smoothstep(.012,.022,abs(e.y-.06)) : 0.;
  return KEY * 6. * b + vec3(16.,17.,17.5) * g;
}

// key light that gets past the marble: a soft shadow with the focused spot inside it
vec3 pastMarble(vec3 p){
  vec3 v = uM - p; float l = dot(v, L);
  if (l < 0.) return vec3(1);
  float q = length(v - l*L) / R, k = l / R;
  float pen = .04 + .055*k;
  float open = smoothstep(1. - pen, 1. + pen, q);
  float w = .24 + .22*abs(k - 1.45);
  float spot = min(.55/(w*w), 7.) * exp(-q*q/(w*w));
  float ring = .35 * smoothstep(.55,.85,q) * smoothstep(1.,.88,q);
  return vec3(open) + (1.-open) * (vec3(.07,.06,.05) + vec3(1.,.66,.36)*spot + vec3(1.,.55,.3)*ring);
}
float marbleAO(vec3 p, vec3 n){
  vec3 v = uM - p; float d = length(v);
  return 1. - .85 * clamp(dot(n, v/d), 0., 1.) * min(1., R*R/(d*d));
}

vec3 wood(vec3 p, vec3 n, vec3 v, float dist){
  float y = p.y + .03*noise(vec3(p.x*.7, 3., p.z*.35));
  float t = .20, id = floor(y/t), u = fract(y/t);
  float cross_ = mod(id, 2.);
  float fine = 1. / (1. + dist*dist*.012);
  float tone = h13(vec3(id, 7., 2.));
  // sheets laid along the ramp, and sheets laid across it that show end grain
  float grainA = noise(vec3(p.x*26., id*5., p.z*.9)) * .6 + noise(vec3(p.x*70., id*3., p.z*2.)) * .4;
  float grainB = noise(vec3(p.x*1.1, id*9., p.z*30.)) * .5 + noise(vec3(p.x*46., y*46., p.z*46.)) * .5;
  vec3 a = mix(vec3(.56,.35,.17), vec3(.70,.47,.25), tone) * (1. + (grainA-.5)*.42*mix(.5,1.,fine));
  vec3 b = mix(vec3(.36,.190,.082), vec3(.50,.29,.14), tone) * (1. + (grainB-.5)*.55*fine);
  float aa = clamp(dist*.0035, .02, .12);
  vec3 c = mix(a, b, cross_ * smoothstep(0., aa, u) * smoothstep(1., 1.-aa, u));
  float glue = smoothstep(.055, .02, min(u, 1.-u));
  c *= 1. - .45*glue*mix(.4,1.,fine);

  float nl = max(dot(n, L), 0.);
  vec3 key = KEY * nl * pastMarble(p + n*.002);
  float ao = marbleAO(p, n) * mix(.55, 1., smoothstep(0., 1.6, p.y + max(n.y,0.)*2.));
  vec3 amb = mix(vec3(.05,.10,.10), vec3(.17,.24,.25), n.y*.5+.5) + vec3(.20,.13,.07)*max(n.x,0.)*.55;
  vec3 hv = normalize(L + v);
  float s = pow(max(dot(n,hv),0.), 48.) * .22;
  float fr = .03 + .25*pow(1. - max(dot(n,v),0.), 5.);
  return c * (key + amb*ao) + key*s + fr*ao*sky(reflect(-v,n))*.8;
}

float rampShade(vec3 p){
  float res = 1.;
  for (int i = 1; i <= 40; i++){
    float t = float(i) * .27;
    vec3 q = p + L*t;
    float d = max(abs(q.x) - W, (q.y - topY(vec2(clamp(q.x,-W,W), q.z))) * .75);
    res = min(res, .5 + 9.*d/t);
  }
  return smoothstep(0., 1., res);
}
vec3 ground(vec3 p, vec3 rd, float dist){
  vec3 c = vec3(.012,.062,.070) * (.94 + .12*noise(vec3(p.xz*.5, 1.)));
  float side = max(abs(p.x) - W, 0.);
  float ao = 1. - .75*exp(-side*.8);
  vec3 col = c * (KEY*.62*rampShade(p + vec3(0,.01,0)) + vec3(.26,.34,.35)*ao);
  col += vec3(.05,.024,.008) * exp(-side*1.1);
  vec3 far = sky(normalize(vec3(rd.x, 0., rd.z)));
  return mix(col, far, smoothstep(10., 34., dist));
}

// what a ray leaving the marble meets
vec3 world(vec3 ro, vec3 rd){
  float t = .01, pt = 0.; bool hit = false;
  for (int i = 0; i < 48; i++){
    vec3 q = ro + rd*t;
    float o = abs(q.x) - W;
    float dy = q.y - topY(vec2(clamp(q.x,-W,W), q.z));
    if (o < 0. && dy < 0.) { hit = true; break; }
    if (t > 26. || (rd.y < 0. && q.y < 0.)) break;
    pt = t;
    t += max(.02 + t*.02, max(dy*.55, o*.9));
  }
  if (hit){
    for (int i = 0; i < 7; i++){
      float m = .5*(pt+t); vec3 q = ro + rd*m;
      if (abs(q.x) < W && q.y < topY(vec2(q.x,q.z))) t = m; else pt = m;
    }
    vec3 q = ro + rd*t;
    float under = topY(vec2(clamp(q.x,-W,W), q.z)) - q.y;
    vec3 n = under > .06 && abs(q.x) > W - .08 ? vec3(sign(q.x),0,0) : topN(q.xz);
    return wood(q, n, -rd, 4.);
  }
  if (rd.y < -.001){ float g = -ro.y/rd.y; return ground(ro + rd*g, rd, g); }
  return sky(rd);
}
`

const VERT = /* glsl */ `
varying vec3 vP; varying vec3 vN;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const OUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

const GLASS = /* glsl */ `
varying vec3 vP; varying vec3 vN;
${WORLD}
// inside of the marble, in its own turning space, radius 1: rgb and density
vec4 inside(vec3 q){
  float rho = length(q.yz), len = length(q);
  float ang = atan(q.z, q.y) + 2.5*q.x;
  vec4 o = vec4(0);
  // three twisted ribbons
  float env = .50 * sqrt(max(0., 1. - q.x*q.x/.72));
  if (rho < env){
    float s = ang / 6.2831853 * 3., id = mod(floor(s), 3.), a = (fract(s) - .5) * 2.0943951;
    float d = rho * sin(abs(a));
    float den = smoothstep(.045, .016, d) * smoothstep(env, env - .03, rho);
    vec3 c = id < .5 ? vec3(.90,.055,.02) : id < 1.5 ? vec3(.02,.10,.62) : vec3(.93,.88,.76);
    vec3 e = id < .5 ? vec3(1.,.55,.06) : id < 1.5 ? vec3(.90,.88,.80) : vec3(.90,.10,.03);
    c = mix(c, e, smoothstep(env - .15, env - .12, rho));
    o = vec4(c, den);
  }
  // fine white threads close under the surface, in two bands
  float s2 = (atan(q.z, q.y) + 1.5*q.x) / 6.2831853 * 22.;
  float k = mod(floor(s2), 11.);
  if (k < 3.){
    float d = abs(fract(s2) - .5) / 22. * 6.2831853 * rho;
    float den = smoothstep(.030, .012, d) * smoothstep(.045, .02, abs(len - .74)) * smoothstep(.66,.58,abs(q.x));
    o = den > o.a ? vec4(.95,.93,.86, den) : o;
  }
  return o;
}
void main(){
  vec3 ro = cameraPosition, rd = normalize(vP - ro);
  vec3 oc = ro - uM; float b = dot(oc, rd);
  float disc = max(b*b - dot(oc,oc) + R*R, 0.);
  vec3 p = ro + rd*(-b - sqrt(disc));
  vec3 n = normalize(p - uM);
  float c = max(dot(-rd, n), 0.);
  float F = .04 + .96*pow(1. - c, 5.);

  vec3 t = refract(rd, n, 1./1.5);
  float chord = 2.*R*max(dot(-n, t), 0.);
  vec3 acc = vec3(0); float tr = 1.;
  const int N = 80;
  float st = chord / float(N);
  vec3 lq = uQ * L;
  for (int i = 0; i < N; i++){
    vec3 q = uQ * (p + t*st*(float(i)+.5) - uM) / R;
    vec4 m = inside(q);
    if (m.a > .001){
      float al = 1. - exp(-m.a * st/R * 34.);
      float li = (.30 + 1.25*smoothstep(-.6, .7, dot(q, lq))) * mix(.45, 1., smoothstep(0., .34, length(q.yz)));
      acc += tr*al * m.rgb * li * vec3(1.12,1.,.86);
      tr *= 1. - al;
      if (tr < .01) break;
    }
  }
  vec3 p2 = p + t*chord, n2 = normalize(uM - p2);
  vec3 outd = refract(t, n2, 1.5);
  vec3 through = dot(outd,outd) > .1 ? world(p2, outd) + lamp(outd)*.35 : vec3(0);
  through *= exp(-chord * vec3(.16,.07,.10));
  vec3 body = acc + tr*through;
  // the lamp mirrored once on the far inside wall
  vec3 back = reflect(t, n2);
  vec3 bo = refract(back, normalize(uM - (p2 + back*chord)), 1.5);
  body += tr * .05 * lamp(bo);
  vec3 r = reflect(rd, n);
  vec3 col = mix(body, world(p + n*.004, r) , F) + F*lamp(r);
  gl_FragColor = vec4(col, 1.);
  ${OUT}
}`

const RAMP = /* glsl */ `
varying vec3 vP; varying vec3 vN;
uniform float uSide;
${WORLD}
void main(){
  vec3 v = normalize(cameraPosition - vP);
  vec3 n = uSide > .5 ? normalize(vN) : topN(vP.xz);
  gl_FragColor = vec4(wood(vP, n, v, distance(cameraPosition, vP)), 1.);
  ${OUT}
}`

const FLOOR = /* glsl */ `
varying vec3 vP; varying vec3 vN;
${WORLD}
void main(){
  vec3 d = vP - cameraPosition;
  gl_FragColor = vec4(ground(vP, normalize(d), length(d)), 1.);
  ${OUT}
}`

const DOME = /* glsl */ `
varying vec3 vP; varying vec3 vN;
${WORLD}
void main(){
  vec3 c = sky(normalize(vP - cameraPosition));
  c += (h13(vec3(gl_FragCoord.xy, 1.)) - .5) * .0025;
  gl_FragColor = vec4(c, 1.);
  ${OUT}
}`

// ---------- meshes ----------
function across(x) {
  const gr = 1.02
  const d = 0.36
  const k = 0.07
  const a = gr - Math.sqrt(Math.max(gr * gr - x * x, 0))
  const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (d - a)) / k))
  const e = Math.max(0, Math.abs(x) - (W - 0.1))
  return d + (a - d) * h - k * h * (1 - h) - (0.1 - Math.sqrt(Math.max(0.01 - e * e, 0)))
}

function grid(nu, nv, at) {
  const pos = []
  const index = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...at(i / nu, j / nv))
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i
      index.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function film(scene, camera, { seconds: length = seconds } = {}) {
  const shared = { uM: { value: new THREE.Vector3() }, uQ: { value: new THREE.Matrix3() } }
  const material = (fragmentShader, extra = {}, side = THREE.DoubleSide) =>
    new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: { ...shared, ...extra }, side })
  const add = (geometry, mat) => {
    const m = new THREE.Mesh(geometry, mat)
    m.frustumCulled = false
    scene.add(m)
    return m
  }

  const zAt = (v) => Z0 + (Z1 - Z0) * v
  add(
    grid(120, 640, (u, v) => {
      const x = -W + 2 * W * u
      return [x, height(zAt(v)) + across(x), zAt(v)]
    }),
    material(RAMP, { uSide: { value: 0 } }),
  )
  for (const s of [-1, 1]) {
    const g = grid(1, 640, (u, v) => [s * W, u * (height(zAt(v)) + across(W)), zAt(v)])
    const n = g.attributes.normal
    for (let i = 0; i < n.count; i++) n.setXYZ(i, s, 0, 0)
    add(g, material(RAMP, { uSide: { value: 1 } }))
  }

  const floor = add(new THREE.CircleGeometry(60, 96), material(FLOOR))
  floor.rotation.x = -Math.PI / 2
  add(new THREE.SphereGeometry(80, 48, 32), material(DOME, {}, THREE.BackSide))
  const marble = add(new THREE.SphereGeometry(R, 160, 120), material(GLASS, {}, THREE.FrontSide))

  const rows = rollTable()
  const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.5, 0.35, 0.95))
  const spin = new THREE.Matrix4()
  const look = new THREE.Vector3()

  camera.fov = 41
  camera.near = 0.1
  camera.far = 200

  return (t) => {
    const u = (((t % length) + length) % length) / length
    const time = (u * seconds + PHASE) % seconds
    const at = sample(rows, time)

    marble.position.set(0, at.y, at.z)
    spin.makeRotationX(at.dist / R).multiply(tilt)
    shared.uM.value.copy(marble.position)
    shared.uQ.value.setFromMatrix4(spin).transpose()

    // the camera only breathes: a slow nod down with the marble and back up
    const w = Math.PI * 2 * u
    const nod = Math.cos(w - 0.35)
    camera.position.set(2.7 - 0.18 * Math.sin(w), 5.9 + 0.2 * nod, 13.4 - 0.25 * nod)
    look.set(-0.22, 4.55 + 0.35 * nod, 0)
    camera.up.set(0, 1, 0)
    camera.lookAt(look)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
}
