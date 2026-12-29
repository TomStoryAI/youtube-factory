const SKY = `
float hash(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
uniform vec3 moonDir;
uniform float phase;
uniform float bloomed;
vec3 horizonColor(vec3 d){
  float toMoon = max(dot(normalize(d.xz), normalize(moonDir.xz)), 0.);
  return mix(vec3(.010,.028,.060), vec3(.075,.105,.19) * (1. + .5 * bloomed), pow(toMoon, 6.));
}
`;
export const skyVertex = `precision highp float; attribute vec3 position; uniform mat4 world; uniform mat4 viewProjection; varying vec3 dir;
void main(){ dir = position; gl_Position = viewProjection * world * vec4(position, 1.); }`;
export const skyFragment = `precision highp float; varying vec3 dir; ${SKY}
void main(){
  vec3 d = normalize(dir); float up = max(d.y, 0.);
  vec3 c = mix(horizonColor(d), vec3(.004,.007,.022), smoothstep(0., .55, up));
  // Aurora: folded curtains that drift once per loop.
  float a = atan(d.x, d.z);
  vec3 w = vec3(a * 2.2 + .25 * sin(phase), d.y * 1.2, .5 * cos(phase));
  float fold = noise(w * 1.7) + .5 * noise(w * 4.1 + 7.);
  float curtain = pow(.5 + .5 * sin(fold * 9. + a * 5.), 3.) * smoothstep(.05, .25, up) * smoothstep(.95, .3, up);
  c += curtain * mix(vec3(.01,.12,.13), vec3(.13,.03,.17), smoothstep(.15,.6,up)) * (.45 + .55 * bloomed);
  // Moon with haze.
  float m = acos(clamp(dot(d, moonDir), -1., 1.));
  float disc = smoothstep(.070, .067, m);
  float spots = noise(d * 34.) * .65 + noise(d * 90.) * .35;
  c += disc * vec3(.50,.50,.56) * (.25 + 1.0 * smoothstep(.25, .75, spots)) + vec3(.20,.17,.24) * exp(-m * 7.) + vec3(.22,.2,.26) * exp(-max(m-.067,0.) * 40.) * (1. - disc) * .5;
  // Stars.
  vec3 s = d * 95.; vec3 cell = floor(s); float h = hash(cell);
  vec3 o = vec3(.3) + .4 * vec3(hash(cell + 3.1), hash(cell + 5.7), hash(cell + 9.2));
  float star = smoothstep(.16, .0, length(fract(s) - o)) * step(.955, h) * smoothstep(.04, .3, up);
  c += star * vec3(.8,.9,1.2) * (.7 + .5 * sin(phase * 3. + h * 900.)) * (1. - disc);
  gl_FragColor = vec4(c, 1.);
}`;
export const waterVertex = `precision highp float; attribute vec3 position; uniform mat4 viewProjection; uniform vec4 rings[8];
varying vec3 flatPos; varying vec4 flatClip; varying vec3 pos;
float wave(float r){ float h = 0.; for (int i = 0; i < 8; i++) { vec4 p = rings[i]; float d = (r - p.x) / p.w;
  h += p.y * exp(-d*d) * cos(p.z * (r - p.x)) * (p.z > 0. ? smoothstep(0., .35, r) : 1.) / sqrt(1. + .5 * p.x); } return h; }
void main(){ flatPos = position; flatClip = viewProjection * vec4(position, 1.); pos = position; pos.y += wave(length(position.xz));
  gl_Position = viewProjection * vec4(pos, 1.); }`;
export const waterFragment = `precision highp float; varying vec3 flatPos; varying vec4 flatClip; varying vec3 pos; ${SKY}
uniform vec4 rings[8]; uniform vec3 eye; uniform sampler2D mirror; uniform vec3 heart; uniform vec3 heartColor; uniform float submerged;
float wave(float r){ float h = 0.; for (int i = 0; i < 8; i++) { vec4 p = rings[i]; float d = (r - p.x) / p.w;
  h += p.y * exp(-d*d) * cos(p.z * (r - p.x)) * (p.z > 0. ? smoothstep(0., .35, r) : 1.) / sqrt(1. + .5 * p.x); } return h; }
void main(){
  vec2 p = flatPos.xz; float r = length(p); vec2 out2 = r > .001 ? p / r : vec2(0.);
  float e = .02, slope = (wave(r + e) - wave(max(r - e, 0.))) / (2. * e);
  float bend = (wave(r + .06) + wave(max(r - .06, 0.)) - 2. * wave(r)) / .0036;
  float far = length(eye - pos), calm = 1. / (1. + far * .05);
  vec2 g = out2 * slope;
  g += calm * .020 * vec2(cos(p.x * 2.1 + p.y * 1.3 + phase * 2.), cos(p.y * 2.7 - p.x * .9 - phase * 3.));
  g += calm * .014 * vec2(cos(p.x * 5.3 - p.y * 3.7 - phase * 4.), cos(p.y * 6.1 + p.x * 4.3 + phase * 5.));
  vec3 n = normalize(vec3(-g.x, 1., -g.y)), v = normalize(eye - pos);
  float facing = max(dot(n, v), 0.), fresnel = .03 + .97 * pow(1. - facing, 4.);
  vec2 uv = flatClip.xy / flatClip.w * .5 + .5;
  vec3 view = normalize(vec3(v.x, 0., v.z)); vec3 side = vec3(view.z, 0., -view.x);
  uv += vec2(dot(n, side), -dot(n, view)) * vec2(.20, .12);
  vec3 refl = texture2D(mirror, clamp(uv, .002, .998)).rgb;
  // Dark body, lit from within by whatever burns in the middle.
  float d2 = dot(heart - pos, heart - pos);
  vec3 body = vec3(.002,.012,.022) + vec3(.0,.03,.04) * clamp(wave(r) * 3., 0., 1.);
  body += heartColor * vec3(1.,.6,.3) * (.05 / (.35 + d2)) + heartColor * vec3(1.,.62,.30) * submerged * (1.5 * exp(-r * 1.5) + .16 * exp(-r * .5)) * (.35 + clamp(wave(r) * 5. + .3, 0., 1.6) + clamp(-bend * .06, 0., 1.));
  body += vec3(.05,.35,.42) * clamp(-bend * .035, 0., 1.) * exp(-r * .16);
  vec3 c = mix(body, refl, clamp(fresnel * 1.25 + .06, 0., 1.));
  vec3 l = normalize(heart - pos), hv = normalize(l + v);
  c += heartColor * .5 * pow(max(dot(n, hv), 0.), 260.) / (1. + d2 * .08);
  vec3 hm = normalize(moonDir + v);
  c += vec3(.9,.85,.9) * pow(max(dot(n, hm), 0.), 420.) * 1.3;
  c = mix(c, horizonColor(-v), smoothstep(14., 60., far));
  gl_FragColor = vec4(c, 1.);
}`;

export const emberVertex = `precision highp float; attribute vec3 position; attribute vec3 normal; uniform mat4 viewProjection; varying vec3 pos; varying vec3 n;
void main(){ pos = position; n = normal; gl_Position = viewProjection * vec4(position, 1.); }`;
export const emberFragment = `precision highp float; varying vec3 pos; varying vec3 n; uniform vec3 eye; uniform vec3 middle; uniform float phase;
void main(){
  if (pos.y < -.12) discard; // under water only the lake glows
  vec3 v = normalize(eye - pos); float f = abs(dot(normalize(n), v)); vec3 q = pos - middle;
  float rho = length(cross(normalize(n), v)); vec3 m = normalize(n);
  float swirl = sin(q.x * 9. + 3. * sin(q.y * 7. + phase * 3.)) * sin(q.y * 8. - phase * 4. + 2. * sin(q.x * 6.));
  vec3 c = mix(vec3(.16,.014,.006), vec3(1.05,.20,.02), exp(-rho * rho * 1.7) * (1. + .22 * swirl));
  c += vec3(2.4,.95,.20) * exp(-rho * rho * 5.) + vec3(5.,3.4,1.7) * exp(-rho * rho * 22.);
  c += vec3(2.6,.85,.16) * smoothstep(.55, .84, rho) * smoothstep(.99, .88, rho) * pow(max(-m.y * .85 + m.x * .4, 0.), 1.5);
  gl_FragColor = vec4(c, 1.);
}`;

export const liquidVertex = `precision highp float; attribute vec3 position; attribute vec3 normal; uniform mat4 viewProjection; varying vec3 pos; varying vec3 n;
#include<instancesDeclaration>
void main(){
#include<instancesVertex>
  vec4 w = finalWorld * vec4(position, 1.); pos = w.xyz; n = mat3(finalWorld) * normal; gl_Position = viewProjection * w; }`;
export const liquidFragment = `precision highp float; varying vec3 pos; varying vec3 n; uniform vec3 eye; uniform float warmth; uniform samplerCube surroundings;
void main(){
  if (pos.y < -.45) discard;
  vec3 v = normalize(eye - pos), m = normalize(n); if (dot(m, v) < 0.) m = -m;
  float f = 1. - dot(m, v), fresnel = .04 + .96 * pow(f, 3.);
  vec3 mirrored = textureCube(surroundings, reflect(-v, m)).rgb, through = textureCube(surroundings, refract(-v, m, .75)).rgb;
  // The sunken light shines up through the sheet and fades towards the tips.
  float low = exp(-max(pos.y, 0.) * 1.15) * exp(-max(length(pos.xz) - .6, 0.) * .45);
  vec3 glow = warmth * low * (vec3(1.5,.50,.085) * (.45 + .9 * f) + vec3(1.3,.75,.3) * pow(f, 4.));
  vec3 c = mirrored * fresnel * 1.5 + through * vec3(.35,.5,.6) * .35 + glow;
  float a = clamp(.24 + .75 * fresnel + dot(glow, vec3(.35)), 0., 1.);
  gl_FragColor = vec4(c, a);
}`;
