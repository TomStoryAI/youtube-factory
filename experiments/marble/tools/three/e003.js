import * as THREE from 'three'

// One glass marble, one ramp: now the ramp only exists where the marble needs it.
// Blocks of plywood sail up out of the deep and dock to the mast a moment before the marble gets
// there; once it has passed they let go and tumble away. There are blocks missing, so it has to jump.
// One turn of the mast is one film and everything repeats storey by storey, so there is no cut.

export const seconds = 6

const TAU = Math.PI * 2
const RAD = Math.PI / 180

// ---------- the ramp in numbers ----------
const R = 0.59 // marble radius
const P = 5.2 // height of one storey
const SHEETS = 26 // plywood sheets per storey (even, so the pattern repeats)
const W = 1.22 // half width of the ramp
const GR = 0.98 // radius of the groove
const DEEP = 0.5 // depth of the groove
const COL = 1.05 // radius of the column
const RHO0 = 2.95 // the tower is round with one straight side: distance of that side ...
const RHO1 = 3.5 // ... and radius of the round
const SLOTS = 64 // blocks per turn
const MISS0 = 30 // the first and
const MISS1 = 35 // the last block that is missing
const GAP0 = (MISS0 / SLOTS) * TAU
const GAP1 = ((MISS1 + 1) / SLOTS) * TAU
const N = 4096

// steepness of the ramp around the turn: degrees, slope
const STEEP = [
  [0, 0.02], [35, 0.06], [68, -0.1], [105, -0.6], [132, -0.52], [152, 0.0], [168, 0.36],
  [180, -0.34], [194, -0.5], [215, -0.4], [250, -0.24], [300, -0.12], [360, 0.02],
]
function steep(theta) {
  const d = (((theta / RAD) % 360) + 360) % 360
  let i = 0
  while (i < STEEP.length - 2 && STEEP[i + 1][0] <= d) i++
  const k = (d - STEEP[i][0]) / (STEEP[i + 1][0] - STEEP[i][0])
  return STEEP[i][1] + (STEEP[i + 1][1] - STEEP[i][1]) * k * k * (3 - 2 * k)
}
function planRadius(theta) {
  const d = Math.abs(Math.atan2(Math.sin(theta - Math.PI), Math.cos(theta - Math.PI)))
  const line = d < 1.2 ? RHO0 / Math.cos(d) : 99
  const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (RHO1 - line)) / 0.16))
  return RHO1 + (Math.min(line, 9) - RHO1) * h - 0.16 * h * (1 - h)
}

// table around the turn: height above the even spiral, dY/dtheta, radius, dr/dtheta, curvature
function bake() {
  const dth = TAU / N
  const rc = Array.from({ length: N }, (_, i) => planRadius(i * dth))
  const at = (a, i) => a[((i % N) + N) % N]
  const drc = rc.map((_, i) => (at(rc, i + 1) - at(rc, i - 1)) / (2 * dth))
  const ddrc = rc.map((_, i) => (at(rc, i + 8) - 2 * rc[i] + at(rc, i - 8)) / (64 * dth * dth))
  const len = rc.map((r, i) => Math.hypot(r, drc[i]))
  const kappa = rc.map((r, i) => (r * r + 2 * drc[i] ** 2 - r * ddrc[i]) / len[i] ** 3)
  // a constant is added to the steepness so that one turn drops exactly one storey
  let sum = 0
  let total = 0
  for (let i = 0; i < N; i++) {
    sum += steep(i * dth) * len[i] * dth
    total += len[i] * dth
  }
  const extra = (-P - sum) / total
  const dY = rc.map((_, i) => (steep(i * dth) + extra) * len[i])
  const Y = [0]
  for (let i = 1; i < N; i++) Y.push(Y[i - 1] + 0.5 * (dY[i] + dY[i - 1]) * dth)
  const read = (a, theta) => {
    const x = (((theta / TAU) % 1) + 1) % 1 * N
    const i = Math.floor(x)
    return at(a, i) + (at(a, i + 1) - at(a, i)) * (x - i)
  }
  const flat = Y.map((y, i) => y + (P * i) / N)
  return {
    rc, drc, dY, flat,
    r: (t) => read(rc, t),
    dr: (t) => read(drc, t),
    len: (t) => read(len, t),
    k: (t) => read(kappa, t),
    m: (t) => read(dY, t) / read(len, t),
    y: (t) => read(flat, t) - (P * t) / TAU,
  }
}

// ---------- the roll ----------
// Gravity 5/7 along the slope for a rolling ball, drag with the square of the speed, a real throw
// over the gap and a bounce. Run until every turn is like the last, then one turn is kept and the
// clock is scaled so that it lasts one film.
function roll(path) {
  const dt = 0.001
  let th = 0
  let v = 1
  let air = false
  let y = path.y(0)
  let vy = 0
  let beta = 0.3
  let dbeta = 0
  let rows = []
  let turn = 0
  let time = 0
  while (turn < 9) {
    const a = Math.atan(path.m(th))
    const here = ((th % TAU) + TAU) % TAU
    const hole = here > GAP0 && here < GAP1
    let vh
    if (!air) {
      v += (-(5 / 7) * Math.sin(a) - 0.095 * v * v) * dt
      v = Math.max(v, 0.05)
      vh = v * Math.cos(a)
      y = path.y(th)
      if (hole) {
        air = true
        vy = v * Math.sin(a)
      }
    } else {
      vh = v
      vy -= dt
      y += vy * dt
      if (!hole && y <= path.y(th)) {
        y = path.y(th)
        const along = vh * Math.cos(a) + vy * Math.sin(a)
        const off = -vh * Math.sin(a) + vy * Math.cos(a)
        if (Math.abs(off) < 0.12) {
          air = false
          v = along
        } else {
          const up = Math.abs(off) * 0.38
          v = along * Math.cos(a) - up * Math.sin(a)
          vy = along * Math.sin(a) + up * Math.cos(a)
        }
        vh = air ? v : v * Math.cos(a)
      } else if (!hole && y < path.y(th)) y = path.y(th)
    }
    if (air && hole === false && rows.length === 0) air = false
    if (!air) {
      const pull = v * v * path.k(th)
      dbeta += ((5 / 7 / (GR - R)) * (pull * Math.cos(beta) - Math.sin(beta)) - 2.2 * dbeta) * dt
    } else dbeta *= 1 - 0.9 * dt
    beta += dbeta * dt
    rows.push([time, th, y, beta, air ? 1 : 0, vh])
    time += dt
    th += (vh / path.len(th)) * dt
    if (th >= TAU * (turn + 1)) {
      turn++
      if (turn < 9) {
        rows = []
        time = 0
      }
    }
  }
  const T = time
  const M = 2400
  const out = []
  for (let i = 0; i < M; i++) {
    const x = ((i / M) * T) / dt
    const row = rows[Math.min(rows.length - 1, Math.floor(x))]
    const then = rows[Math.min(rows.length - 1, Math.floor(x) + 1)]
    const at = (n) => row[n] + (then[n] - row[n]) * (x - Math.floor(x))
    out.push({ th: at(1) - TAU * 8, y: at(2) + P * 8, beta: at(3), air: row[4], v: at(5) })
  }
  // where the centre is
  for (const o of out) {
    const a = Math.atan(path.m(o.th))
    const r = path.r(o.th)
    const l = path.len(o.th)
    const er = new THREE.Vector3(Math.cos(o.th), 0, Math.sin(o.th))
    const et = new THREE.Vector3(-Math.sin(o.th), 0, Math.cos(o.th))
    const flat = et.clone().multiplyScalar(r / l).addScaledVector(er, path.dr(o.th) / l)
    const out_ = er.clone().multiplyScalar(r / l).addScaledVector(et, -path.dr(o.th) / l)
    const up = new THREE.Vector3(0, Math.cos(a), 0).addScaledVector(flat, -Math.sin(a))
    o.normal = up.clone().multiplyScalar(Math.cos(o.beta)).addScaledVector(out_, -Math.sin(o.beta))
    o.pos = er.multiplyScalar(r).setY(o.y).addScaledVector(up, GR).addScaledVector(o.normal, -(GR - R))
  }
  // how it is turned: rolling without slipping, spinning on through the air
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0.35, 0.95))
  const first = q.clone()
  const omega = new THREE.Vector3()
  const step = new THREE.Quaternion()
  for (let i = 0; i < M; i++) {
    const o = out[i]
    o.q = q.clone()
    const next = out[(i + 1) % M].pos.clone()
    if (i === M - 1) next.y -= P
    if (!o.air) omega.copy(o.normal).cross(next.sub(o.pos)).multiplyScalar(1 / R)
    const w = omega.length()
    q.premultiply(step.setFromAxisAngle(omega.clone().normalize(), w))
  }
  // what is missing to a whole number of turns is spread over the film, too little to see
  const miss = first.clone().multiply(q.clone().invert())
  if (miss.w < 0) miss.set(-miss.x, -miss.y, -miss.z, -miss.w)
  const none = new THREE.Quaternion()
  out.forEach((o, i) => o.q.premultiply(none.clone().slerp(miss, i / M)))
  out.g = (T / seconds) ** 2 // gravity in film seconds, for everything else that falls
  out.miss = 2 * Math.acos(Math.min(1, miss.w)) / RAD
  return out
}


// ---------- the world, shared by every surface (so the glass can see it too) ----------
const f = (x) => Number(x).toFixed(6)
const WORLD = /* glsl */ `
uniform vec3 uM;
uniform mat3 uQ;
uniform vec3 uWin;
uniform sampler2D uPath;
uniform vec3 uSeg[${SLOTS}]; // for every block: height, how far out, how much it is there
const float R = ${f(R)}, W = ${f(W)}, P = ${f(P)}, COL = ${f(COL)};
const float TAU = 6.28318530718;
const vec3 L1 = normalize(vec3(-.80, .74, -.42));
const vec3 L2 = normalize(vec3( .85, .50,  .50));
const vec3 K1 = vec3(2.25, 1.72, 1.16);
const vec3 K2 = vec3(.62, 1.02, 1.65);

float h13(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){
  vec3 i = floor(p), u = fract(p); u = u*u*(3.-2.*u);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),u.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),u.x),u.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),u.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),u.x),u.y),u.z);
}
// height above the even spiral, dY/dtheta, radius, dr/dtheta
vec4 path(float th){
  float x = fract(th / TAU) * ${N}.; int i = int(x);
  return mix(texelFetch(uPath, ivec2(i % ${N}, 0), 0), texelFetch(uPath, ivec2((i+1) % ${N}, 0), 0), fract(x));
}
float across(float o){
  float d = ${f(DEEP)}, k = .07, g = ${f(GR)};
  float a = g - sqrt(max(g*g - o*o, 0.));
  float h = clamp(.5 + .5*(d - a)/k, 0., 1.);
  float e = clamp(o - (W - .10), 0., .0999);
  return mix(d, a, h) - k*h*(1.-h) - (.10 - sqrt(.01 - e*e));
}
float under(float o){ float k = clamp((W - o)/(2.*W), 0., 1.2); return .30 + .85*k*k*k; }

float wall; // how far it is to the next block's sector
float solid(vec3 p){
  float r = length(p.xz), a = mod(atan(p.z, p.x), TAU);
  float x = a / TAU * ${SLOTS}.; int k = min(int(x), ${SLOTS - 1});
  wall = min(fract(x), 1. - fract(x)) * TAU / ${SLOTS}. * r;
  vec3 g = uSeg[k];
  float d = r - COL;
  if (g.z <= .001) return d;
  vec4 q = path(a);
  float y = p.y - g.x - (q.x - P*a/TAU);
  float o = r - q.z - g.y;
  float s = q.y / max(r, .8);
  float b = max(max(y - across(min(o, W)), -under(o) - y) * .92 / sqrt(1. + s*s), o - W);
  b = max(b, COL - .02 - (r - g.y));
  return min(d, b + (1. - g.z)*.7);
}
// where in the uncut stack of sheets a point belongs
vec3 home(vec3 p){
  float r = length(p.xz); if (r < COL + .012) return p;
  float a = mod(atan(p.z, p.x), TAU); vec3 g = uSeg[min(int(a / TAU * ${SLOTS}.), ${SLOTS - 1})];
  return vec3(p.x*(r - g.y)/r, p.y - g.x, p.z*(r - g.y)/r);
}
vec3 topN(vec2 xz, float th){
  vec4 q = path(th); float r = length(xz), o = min(r - q.z, W - .004), e = .003;
  float s = (across(o + e) - across(o - e)) / (2.*e);
  vec2 er = xz / r, et = vec2(-er.y, er.x);
  vec2 g = er*s + et*((q.y - s*q.w)/r);
  return normalize(vec3(-g.x, 1., -g.y));
}

vec3 underN(vec2 xz, float th){
  vec4 q = path(th); float r = length(xz), o = r - q.z, e = .003;
  float s = (under(o - e) - under(o + e)) / (2.*e);
  vec2 er = xz / r, et = vec2(-er.y, er.x);
  vec2 g = er*s + et*((q.y - s*q.w)/r);
  return normalize(vec3(g.x, -1., g.y));
}

vec3 sky(vec3 d){
  vec2 h = normalize(d.xz);
  float warm = .5 + .5*dot(h, normalize(L1.xz));
  vec3 cold = vec3(.014,.066,.120), mid = vec3(.014,.095,.105), gold = vec3(.52,.205,.105);
  vec3 c = mix(mix(cold, mid, smoothstep(0.,.55,warm)), gold, smoothstep(.45,1.,warm)*.85);
  c *= mix(.30, 1.25, smoothstep(-.75, .25, d.y));
  vec3 sun = normalize(vec3(L1.x, -.20, L1.z));
  float a = acos(clamp(dot(d, sun), -1., 1.));
  c += vec3(.42,.16,.07) * exp(-a*a*7.);
  c = mix(c, mix(vec3(1.15,.50,.20), vec3(1.35,.86,.48), smoothstep(-.45, .05, d.y)), smoothstep(.302, .292, a));
  return c;
}
float disc(vec3 d, vec3 l, float s){ return smoothstep(cos(s), cos(s*.82), dot(d, l)); }
// lamps, only ever seen in the glass
vec3 lamp(vec3 d){
  vec3 s = normalize(cross(uWin, vec3(0,1,0))), r = cross(s, uWin);
  float j = dot(d, uWin); vec2 e = vec2(dot(d,s), dot(d,r)) / max(j, .001);
  float g = j > 0. ? smoothstep(.24,.21,abs(e.x)) * smoothstep(.40,.37,abs(e.y)) * smoothstep(.012,.022,abs(e.x)) * smoothstep(.012,.022,abs(e.y-.06)) : 0.;
  return K1*6.*disc(d, L1, .30) + K2*6.*disc(d, L2, .30) + vec3(15.,16.,16.5)*g;
}

float shade(vec3 p, vec3 l, int steps){
  float res = 1., t = .06;
  for (int i = 0; i < steps; i++){
    float d = solid(p + l*t);
    res = min(res, .5 + 10.*d/t);
    if (res <= 0. || t > 9.) break;
    t += clamp(min(d*.6, wall + .05), .02, .5);
  }
  return smoothstep(0., 1., res);
}
// light that gets past the marble: a soft shadow with the focused spot inside it
vec3 past(vec3 p, vec3 L, vec3 tint){
  vec3 v = uM - p; float l = dot(v, L);
  if (l < 0.) return vec3(1);
  float q = length(v - l*L) / R, k = l / R;
  float pen = .04 + .055*k;
  float open = smoothstep(1. - pen, 1. + pen, q);
  float w = .24 + .22*abs(k - 1.45);
  float spot = min(.55/(w*w), 7.) * exp(-q*q/(w*w));
  float ring = .35 * smoothstep(.55,.85,q) * smoothstep(1.,.88,q);
  return vec3(open) + (1.-open) * (vec3(.07,.06,.05) + tint*(spot + ring));
}

vec3 wood(vec3 h, vec3 p, vec3 n, vec3 v, float dist, int steps){
  const float t = P / ${SHEETS}.;
  float y = mod(h.y + .03*noise(vec3(h.x*.7, 3., h.z*.7)), P);
  float id = min(floor(y/t), ${SHEETS - 1}.), u = fract(y/t);
  float fine = 1. / (1. + dist*dist*.010);
  float tone = h13(vec3(id, 7., 2.));
  float gA = noise(vec3(h.x*26., id*5., h.z*.9))*.6 + noise(vec3(h.x*70., id*3., h.z*2.))*.4;
  float gB = noise(vec3(h.x*1.1, id*9., h.z*30.))*.5 + noise(vec3(h.x*46., y*46., h.z*46.))*.5;
  vec3 a = mix(vec3(.60,.41,.24), vec3(.72,.53,.34), tone) * (1. + (gA-.5)*.42*mix(.5,1.,fine));
  vec3 b = mix(vec3(.33,.180,.090), vec3(.46,.27,.145), tone) * (1. + (gB-.5)*.55*fine);
  float aa = clamp(dist*.0035, .02, .12);
  vec3 c = mix(a, b, mod(id, 2.) * smoothstep(0., aa, u) * smoothstep(1., 1.-aa, u));
  c *= 1. - .45*smoothstep(.055, .02, min(u, 1.-u))*mix(.4,1.,fine);

  float hr = length(h.xz);
  if (hr > COL + .012){
    float x = fract(atan(h.z, h.x) / TAU * ${SLOTS}.), e = min(x, 1. - x) * TAU / ${SLOTS}. * hr;
    c *= 1. - .55*smoothstep(.018, .004, e);
  }
  else c *= vec3(.36, .27, .24); // the mast is stained dark

  float ao = 1.;
  for (int i = 1; i <= 4; i++){ float h = .16*float(i*i)*.5 + .05; ao -= max(0., h - solid(p + n*h)) * .42 / (1. + h); }
  ao = clamp(ao, .12, 1.);
  vec3 m = uM - p; float md = length(m);
  ao *= 1. - .85*clamp(dot(n, m/md), 0., 1.)*min(1., R*R/(md*md));

  vec3 key = vec3(0), spec = vec3(0);
  float n1 = dot(n, L1), n2 = dot(n, L2);
  if (n1 > 0.){ vec3 k = K1 * shade(p + n*.03, L1, steps) * past(p, L1, vec3(1.,.66,.36)); key += k*n1; spec += k*pow(max(dot(n, normalize(L1+v)),0.), 48.)*.20; }
  if (n2 > 0.){ vec3 k = K2 * shade(p + n*.03, L2, steps) * past(p, L2, vec3(.62,.86,1.)); key += k*n2; spec += k*pow(max(dot(n, normalize(L2+v)),0.), 48.)*.20; }
  vec3 amb = mix(vec3(.10,.085,.075), vec3(.13,.21,.25), n.y*.5+.5)
           + vec3(.20,.12,.06)*max(dot(n, vec3(L1.x,0.,L1.z)),0.) + vec3(.03,.06,.10)*max(dot(n, vec3(L2.x,0.,L2.z)),0.);
  float fr = .03 + .25*pow(1. - max(dot(n,v),0.), 5.);
  return c*(key + amb*ao) + spec + fr*ao*sky(reflect(-v,n));
}

// what a ray leaving the marble meets
vec3 world(vec3 ro, vec3 rd){
  float t = .02; bool hit = false;
  for (int i = 0; i < 110; i++){
    float d = solid(ro + rd*t);
    if (d < .004){ hit = true; break; }
    t += max(min(d*.85, wall + .03), .004);
    if (t > 24.) break;
  }
  vec3 s = sky(rd);
  if (!hit) return s;
  vec3 p = ro + rd*t; vec2 e = vec2(.006, 0.);
  vec3 n = normalize(vec3(solid(p+e.xyy)-solid(p-e.xyy), solid(p+e.yxy)-solid(p-e.yxy), solid(p+e.yyx)-solid(p-e.yyx)) + 1e-6);
  return mix(wood(home(p), p, n, -rd, 5., 24), s, smoothstep(8., 26., t));
}
`

const VERT = /* glsl */ `
attribute float aTheta; attribute float aPart;
varying vec3 vP; varying vec3 vN; varying float vT; varying vec3 vH; varying float vPart;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vT = aTheta; vH = position; vPart = aPart;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const OUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

const RAMP = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying float vT;
varying vec3 vH; varying float vPart;
uniform mat3 uTurn; uniform float uLoose;
${WORLD}
void main(){
  vec3 d = vP - cameraPosition; float l = length(d); d /= l;
  vec3 n = vPart > 1.5 ? uTurn*underN(vH.xz, vT) : vPart > .5 ? uTurn*topN(vH.xz, vT) : normalize(vN);
  vec3 h = uLoose < 0. ? vP : vH;
  vec3 c = wood(h, vP, n, -d, l, 130);
  float haze = max(smoothstep(18., 40., l), smoothstep(7., 14.5, abs(vP.y - uM.y)));
  gl_FragColor = vec4(mix(c, sky(d), haze), 1.);
  ${OUT}
}`

const DOME = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying float vT;
${WORLD}
void main(){
  vec3 c = sky(normalize(vP - cameraPosition));
  c += (h13(vec3(gl_FragCoord.xy, 1.)) - .5) * .0025;
  gl_FragColor = vec4(c, 1.);
  ${OUT}
}`

const GLASS = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying float vT;
${WORLD}
// inside of the marble, in its own turning space, radius 1: rgb and density
vec4 inside(vec3 q){
  float rho = length(q.yz), len = length(q);
  float ang = atan(q.z, q.y) + 2.5*q.x;
  vec4 o = vec4(0);
  float env = .50 * sqrt(max(0., 1. - q.x*q.x/.72));
  if (rho < env){
    float s = ang / TAU * 3., id = mod(floor(s), 3.), a = (fract(s) - .5) * 2.0943951;
    float d = rho * sin(abs(a));
    float den = smoothstep(.045, .016, d) * smoothstep(env, env - .03, rho);
    vec3 c = id < .5 ? vec3(.90,.055,.02) : id < 1.5 ? vec3(.02,.10,.62) : vec3(.93,.88,.76);
    vec3 e = id < .5 ? vec3(1.,.55,.06) : id < 1.5 ? vec3(.90,.88,.80) : vec3(.90,.10,.03);
    o = vec4(mix(c, e, smoothstep(env - .15, env - .12, rho)), den);
  }
  float s2 = (atan(q.z, q.y) + 1.5*q.x) / TAU * 22.;
  if (mod(floor(s2), 11.) < 3.){
    float d = abs(fract(s2) - .5) / 22. * TAU * rho;
    float den = smoothstep(.030, .012, d) * smoothstep(.045, .02, abs(len - .74)) * smoothstep(.66,.58,abs(q.x));
    o = den > o.a ? vec4(.95,.93,.86, den) : o;
  }
  return o;
}
void main(){
  vec3 ro = cameraPosition, rd = normalize(vP - ro);
  vec3 oc = ro - uM; float b = dot(oc, rd);
  float disc_ = max(b*b - dot(oc,oc) + R*R, 0.);
  vec3 p = ro + rd*(-b - sqrt(disc_));
  vec3 n = normalize(p - uM);
  float F = .04 + .96*pow(1. - max(dot(-rd, n), 0.), 5.);
  vec3 t = refract(rd, n, 1./1.5);
  float chord = 2.*R*max(dot(-n, t), 0.);
  vec3 l1 = uQ*L1, l2 = uQ*L2;
  vec3 k1 = K1 * shade(uM + L1*R, L1, 40) * .42, k2 = K2 * shade(uM + L2*R, L2, 40) * .55;
  vec3 acc = vec3(0); float tr = 1.;
  const int S = 80; float st = chord / float(S);
  for (int i = 0; i < S; i++){
    vec3 q = uQ * (p + t*st*(float(i)+.5) - uM) / R;
    vec4 m = inside(q);
    if (m.a > .001){
      float al = 1. - exp(-m.a * st/R * 34.);
      vec3 li = vec3(.36,.40,.42) + k1*smoothstep(-.6,.7,dot(q,l1)) + k2*smoothstep(-.6,.7,dot(q,l2));
      acc += tr*al * m.rgb * li * mix(.45, 1., smoothstep(0., .34, length(q.yz)));
      tr *= 1. - al;
      if (tr < .01) break;
    }
  }
  vec3 p2 = p + t*chord, n2 = normalize(uM - p2);
  vec3 od = refract(t, n2, 1.5);
  vec3 body = acc;
  if (tr > .01 && dot(od,od) > .1) body += tr * (world(p2, od) + lamp(od)*.35) * exp(-chord * vec3(.16,.07,.10));
  vec3 back = reflect(t, n2);
  body += tr * .05 * lamp(refract(back, normalize(uM - (p2 + back*chord)), 1.5));
  vec3 r = reflect(rd, n);
  gl_FragColor = vec4(mix(body, world(p + n*.004, r), F) + F*lamp(r), 1.);
  ${OUT}
}`

// ---------- meshes ----------
function across(o) {
  const a = GR - Math.sqrt(Math.max(GR * GR - o * o, 0))
  const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (DEEP - a)) / 0.07))
  const e = Math.min(0.0999, Math.max(0, o - (W - 0.1)))
  return DEEP + (a - DEEP) * h - 0.07 * h * (1 - h) - (0.1 - Math.sqrt(0.01 - e * e))
}
function under(o) {
  const k = Math.min(1.2, Math.max(0, (W - o) / (2 * W)))
  return 0.3 + 0.85 * k ** 3
}
// at(u, v) returns [theta, radius, y]
function surface(nu, nv, at) {
  const pos = []
  const theta = []
  const index = []
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [t, r, y] = at(i / nu, j / nv)
      pos.push(r * Math.cos(t), y, r * Math.sin(t))
      theta.push(t)
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i
      index.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aTheta', new THREE.Float32BufferAttribute(theta, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
function turned(g, outward) {
  // make the normals point the way that is asked for
  const p = g.attributes.position
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) {
    const d = outward(p.getX(i), p.getY(i), p.getZ(i))
    if (n.getX(i) * d[0] + n.getY(i) * d[1] + n.getZ(i) * d[2] < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
  }
  return g
}

function merged(parts) {
  const pos = []
  const nor = []
  const theta = []
  const part = []
  const index = []
  for (const [g, kind] of parts) {
    const base = pos.length / 3
    for (const v of g.attributes.position.array) pos.push(v)
    for (const v of g.attributes.normal.array) nor.push(v)
    for (const v of g.attributes.aTheta.array) {
      theta.push(v)
      part.push(kind)
    }
    for (const i of g.index.array) index.push(base + i)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('aTheta', new THREE.Float32BufferAttribute(theta, 1))
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1))
  g.setIndex(index)
  return g
}

export function film(scene, camera, { seconds: length = seconds } = {}) {
  const path = bake()
  const rows = roll(path)

  const data = new Float32Array(N * 4)
  for (let i = 0; i < N; i++) data.set([path.flat[i], path.dY[i], path.rc[i], path.drc[i]], i * 4)
  const map = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.FloatType)
  map.needsUpdate = true

  const shared = {
    uM: { value: new THREE.Vector3() },
    uQ: { value: new THREE.Matrix3() },
    uWin: { value: new THREE.Vector3(0, 1, 0) },
    uPath: { value: map },
    uSeg: { value: Array.from({ length: SLOTS }, () => new THREE.Vector3()) },
  }
  const material = (fragmentShader, extra = {}, side = THREE.DoubleSide) =>
    new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: { ...shared, ...extra }, side })
  const add = (geometry, mat, parent = scene) => {
    const m = new THREE.Mesh(geometry, mat)
    m.frustumCulled = false
    parent.add(m)
    return m
  }

  // the blocks, each a slice of the ramp
  const inner = (t) => COL + 0.004 - path.r(t)
  const blocks = []
  for (let k = 0; k < SLOTS; k++) {
    if (k >= MISS0 && k <= MISS1) continue
    const half = 0.5 - 0.012
    const at = (v) => ((k + 0.5 + (v * 2 - 1) * half) / SLOTS) * TAU
    const a0 = at(0)
    const a1 = at(1)
    const flank = (t, s) => [turned(surface(120, 10, (u, v) => {
      const o = inner(t) + (W - inner(t)) * u
      return [t, path.r(t) + o, path.y(t) - under(o) + v * (across(o) + under(o))]
    }), () => [-Math.sin(t) * s, 0, Math.cos(t) * s]), 0]
    const parts = [
      [surface(110, 14, (u, v) => {
        const t = at(v)
        const o = u < 0.8 ? inner(t) + ((W - 0.1 - inner(t)) * u) / 0.8 : W - 0.1 + 0.0999 * Math.sin(((u - 0.8) / 0.2) * Math.PI * 0.5)
        return [t, path.r(t) + o, path.y(t) + across(o)]
      }), 1],
      [surface(120, 14, (u, v) => {
        const t = at(v)
        const o = inner(t) + (W - inner(t)) * u
        return [t, path.r(t) + o, path.y(t) - under(o)]
      }), 2],
      [turned(surface(1, 14, (u, v) => [at(v), path.r(at(v)) + W, path.y(at(v)) - under(W) + u * (across(W) + under(W))]), (x, _, z) => [x, 0, z]), 0],
      [turned(surface(1, 14, (u, v) => [at(v), COL + 0.004, path.y(at(v)) - under(inner(at(v))) + u * (DEEP + under(inner(at(v))))]), (x, _, z) => [-x, 0, -z]), 0],
      flank(a0, -1),
      flank(a1, 1),
    ]
    const mid = ((k + 0.5) / SLOTS) * TAU
    const own = { uTurn: { value: new THREE.Matrix3() }, uLoose: { value: 0 } }
    const mesh = add(merged(parts), material(RAMP, own))
    mesh.matrixAutoUpdate = false
    const r0 = path.r(mid)
    blocks.push({
      k, mesh, own, mid,
      heart: new THREE.Vector3(Math.cos(mid) * r0, path.y(mid) - 0.1, Math.sin(mid) * r0),
      out: new THREE.Vector3(Math.cos(mid), 0, Math.sin(mid)),
      along: new THREE.Vector3(-Math.sin(mid), 0, Math.cos(mid)),
      // four steady "random" numbers
      luck: [1, 2, 3, 4].map((n) => { const x = Math.sin(k * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) }),
      when: (rows.findIndex((o) => o.th >= mid) / rows.length) * seconds,
    })
  }
  const mast = new THREE.CylinderGeometry(COL, COL, P * 14, 160, 1, true)
  const tower = add(mast, material(RAMP, { uTurn: { value: new THREE.Matrix3() }, uLoose: { value: -1 } }))

  const dome = add(new THREE.SphereGeometry(80, 48, 32), material(DOME, {}, THREE.BackSide))
  const marble = add(new THREE.SphereGeometry(R, 160, 120), material(GLASS, {}, THREE.FrontSide))

  // the marble at any time, running on storey after storey
  const M = rows.length
  const rowAt = (x) => {
    const i = Math.floor(x)
    const n = Math.floor(i / M)
    return { o: rows[i - n * M], n }
  }
  const place = (time, target) => {
    const x = (time / seconds) * M
    const a = rowAt(x)
    const b = rowAt(Math.floor(x) + 1)
    const k = x - Math.floor(x)
    target.copy(a.o.pos).lerp(new THREE.Vector3(b.o.pos.x, b.o.pos.y - P * (b.n - a.n), b.o.pos.z), k)
    target.y -= P * a.n
    return { q: a.o.q.clone().slerp(b.o.q, k), th: a.o.th + a.n * TAU + (b.o.th + (b.n - a.n) * TAU - a.o.th) * k }
  }
  // the camera sees a calmer marble: its path averaged over a good second
  const calm = (time) => {
    const p = new THREE.Vector3()
    let y = 0
    let th = 0
    let sum = 0
    for (let i = -24; i <= 24; i++) {
      const w = Math.cos((i / 25) * Math.PI * 0.5) ** 2
      th += w * place(time + i * 0.036, p).th
      y += w * p.y
      sum += w
    }
    return { y: y / sum, th: th / sum }
  }

  // ---------- the life of a block, in seconds before and after the marble rolls over it ----------
  const COME = 2.95 // sets out, still lost in the haze
  const DOCK = 0.42 // is in place
  const HOLD = 0.3 // lets go
  const spin = new THREE.Quaternion()
  const spin2 = new THREE.Quaternion()
  const shift = new THREE.Vector3()
  const m1 = new THREE.Matrix4()
  const m2 = new THREE.Matrix4()
  function live(b, time) {
    const n = Math.round((time - b.when) / seconds)
    const tau = time - b.when - n * seconds
    const seg = shared.uSeg.value[b.k]
    const [l0, l1, l2, l3] = b.luck
    let dy = 0
    let dr = 0
    let there = 1
    let swing = 0
    shift.set(0, 0, 0)
    spin.identity()
    if (tau < -DOCK) {
      const q = Math.min(1, (-DOCK - tau) / (COME - DOCK))
      const e = q ** 2.2
      const free = Math.max(0, (q - 0.27) / 0.73) // only turns while it is well clear
      dy = -(17 + 2 * l0) * e
      dr = (4.2 + 3.4 * l1) * e + 0.5 * q * (1 - q)
      swing = free * free * (1.1 + 0.8 * l2)
      spin.setFromAxisAngle(b.out, free * free * (2.4 + 2.4 * l3)).multiply(spin2.setFromAxisAngle(b.along, -free * free * (1.2 + 2 * l0)))
      there = 1 - Math.min(1, Math.max(0, (q - 0.13) / 0.14))
    } else if (tau > HOLD + 0.16 * l0) {
      const u = tau - HOLD - 0.16 * l0
      dy = -0.5 * rows.g * u * u
      dr = 1.5 * u * u * (0.25 + l1)
      swing = (l2 - 0.6) * 0.5 * u * u
      spin.setFromAxisAngle(b.along, u * u * (0.7 + 3.2 * l2)).multiply(spin2.setFromAxisAngle(b.out, (l3 - 0.5) * 6 * u * u))
      there = 1 - Math.min(1, u / 0.16)
    }
    seg.set(-P * n + dy, dr, there)
    b.mesh.visible = tau > -COME && dy > -21
    if (!b.mesh.visible) {
      seg.z = 0
      return
    }
    // turn about its own heart, move, then swing round the mast
    shift.copy(b.heart).addScaledVector(b.out, dr)
    shift.y += dy - P * n
    b.mesh.matrix.makeTranslation(-b.heart.x, -b.heart.y, -b.heart.z)
    b.mesh.matrix.premultiply(m1.makeRotationFromQuaternion(spin)).premultiply(m2.makeTranslation(shift.x, shift.y, shift.z))
    b.mesh.matrix.premultiply(m2.makeRotationY(-swing))
    b.mesh.matrixWorldNeedsUpdate = true
    b.own.uTurn.value.setFromMatrix4(b.mesh.matrix)
  }

  const look = new THREE.Vector3()
  const side = new THREE.Vector3()
  const turnBy = new THREE.Matrix4()
  const START = 1.0

  camera.fov = 40
  camera.near = 0.1
  camera.far = 200

  return (t) => {
    const u = (((t % length) + length) % length) / length
    const time = u * seconds + START
    const now = place(time, marble.position)
    shared.uM.value.copy(marble.position)
    shared.uQ.value.setFromMatrix4(turnBy.makeRotationFromQuaternion(now.q)).transpose()

    for (const b of blocks) live(b, time)

    const c = calm(time)
    const a = c.th + 0.62 // the camera flies ahead of the marble and looks back at it
    const far = 16.8
    camera.position.set(Math.cos(a) * far, c.y + 5.0, Math.sin(a) * far)
    look.set(Math.cos(c.th + 0.1) * 2.4, c.y - 1.5, Math.sin(c.th + 0.1) * 2.4)
    camera.up.set(0, 1, 0)
    camera.lookAt(look)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    // the window that shows in the glass hangs behind the camera, up to its left
    side.set(1, 0, 0).applyQuaternion(camera.quaternion)
    shared.uWin.value.copy(camera.position).sub(marble.position).normalize().multiplyScalar(0.8)
      .addScaledVector(side, -0.55).add(new THREE.Vector3(0, 0.55, 0)).normalize()
    dome.position.copy(camera.position)
    // keep the storeys around the marble
    tower.position.y = Math.round(marble.position.y / P) * P
  }
}
