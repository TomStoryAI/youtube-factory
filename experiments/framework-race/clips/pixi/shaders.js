// The three small shader programs that Pixi runs on its Mesh class.
const head = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 finalColor;
uniform float uTime;
uniform float uWorld;
const float W = 1080., H = 1920., HOR = 980., CAM = 290., DIST = 1208.;
const float TAU = 6.2831853;
float stars = 1.;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 7.3; a *= .5; } return s; }
float ridge(float x, float s){ return noise(vec2(x*3.+s, s))*.6 + noise(vec2(x*9.+s, s*2.))*.28 + noise(vec2(x*27., s))*.12; }
// Night sky at a screen position (px, y down, above HOR).
vec3 sky(vec2 q){
  float a = uTime * TAU / 10.;
  vec2 loop = vec2(cos(a), sin(a));
  float up = clamp((HOR - q.y) / HOR, 0., 1.4);
  float x = (q.x - 540.) / 1080.;
  vec3 c = mix(vec3(.012,.055,.105), vec3(.006,.010,.035), smoothstep(0., .8, up));
  c += vec3(.02,.17,.20) * exp(-up*7.);
  // aurora: folded curtains, bright at the lower edge
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float fold = fbm(vec2(x*1.7 + fk*4.1, .4 + fk*3.) + loop*.16) - .5;
    float edge = .24 + fk*.17 + fold*.55 + x*(.22 - .5*fk);
    float d = up - edge;
    float rays = .45 + .55*noise(vec2((x + fold*.6)*17. + fk*9., up*.7) + loop.yx*.5);
    float glow = smoothstep(-.035, .05, d) * exp(-max(d,0.)*4.6);
    vec3 col = mix(vec3(.05,.75,.60), vec3(.36,.16,.85), smoothstep(.0, .42, d + fk*.14));
    c += col * glow * rays * (.50 - .12*fk);
  }
  // stars
  vec2 g = q / 34.; vec2 id = floor(g); float h = hash(id + 3.7);
  if (h > .72) {
    vec2 o = vec2(hash(id+1.3), hash(id+9.1))*.7 + .15;
    float tw = .65 + .35*sin(a*floor(1.+h*37.-26.) + h*90.);
    float s = exp(-dot(g-id-o, g-id-o) * mix(260., 90., hash(id+5.)));
    c += vec3(.8,.92,1.) * s * tw * (h-.72)*3.2*stars * smoothstep(.04,.25,up);
  }
  // light of the living world on the haze
  vec2 m = (q - vec2(540., 610.)) / vec2(560., 620.);
  c += (vec3(.30,.12,.34)*exp(-dot(m,m)*2.6) + vec3(.04,.20,.26)*exp(-dot(m,m)*.9)) * uWorld * .75;
  // two ridges in the mist
  float r1 = .055 + .085*ridge(x, 2.) ; float r2 = .012 + .070*ridge(x*1.3+.4, 8.);
  vec3 mist = vec3(.025,.15,.19);
  c = mix(c, mix(mist, vec3(.012,.055,.09), smoothstep(0., .12, up)), smoothstep(.0025, -.0025, up - r1)*.92);
  c = mix(c, mix(mist*1.1, vec3(.004,.022,.042), smoothstep(-.005, .07, up)), smoothstep(.002, -.002, up - r2));
  return c;
}
`;

export const quadVertex = `#version 300 es
in vec2 aPosition; in vec2 aUV; out vec2 vUV;
uniform mat3 uProjectionMatrix, uWorldTransformMatrix, uTransformMatrix;
void main(){ vUV = aUV; gl_Position = vec4((uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(aPosition,1.)).xy, 0., 1.); }`;

export const waterFragment = head + `
uniform sampler2D uRefl;
float train(float r, float front, float k){ float x = r - front; float e = x > 0. ? exp(-x*x/900.) : exp(x/250.); return cos(x*k)*e; }
// x: height, y: glow of the crests
vec2 water(vec2 p){
  float r = length(p), a = uTime*TAU/10., h = 0., g = 0.;
  float t1 = uTime - .97;
  if (t1 > 0.) { float w = train(r, 470.*t1, .085) * exp(-t1*.62) * smoothstep(0.,.12,t1) * (1.-smoothstep(3.,4.5,t1)) * 300./(300.+r*.4); h += w*10.; g += w*1.9; }
  float s = uWorld * exp(-r/520.) * smoothstep(60., 260., r);
  float w2 = cos(r*.052 - a*9.); h += w2*s*1.7; g += w2*s*.42;
  float t2 = uTime - 6.9;
  if (t2 > 0.) { float f = 900.*(1.-smoothstep(0.,1.75,t2)); float x = r-f; float w = cos(x*.075)*exp(-x*x/14000.)*smoothstep(0.,.5,t2)*(1.-smoothstep(1.5,1.95,t2)); h += w*5.; g += w*.9; }
  float t3 = uTime - 8.45;
  if (t3 > 0.) { float w = train(r, 380.*t3, .095)*exp(-t3*1.3)*smoothstep(0.,.15,t3)*(1.-smoothstep(.75,1.45,t3)); h += w*5.; g += w*.8; }
  h += .9*sin(dot(p,vec2(.021,.013)) + a*5.) + .7*sin(dot(p,vec2(-.017,.026)) + a*7.) + .45*sin(dot(p,vec2(.049,-.031)) + a*11.) + .3*sin(dot(p,vec2(-.06,-.071)) - a*13.);
  return vec2(h, g);
}
void main(){
  vec2 q = vUV * vec2(W, H);
  vec3 c;
  if (q.y < HOR) c = sky(q);
  else {
    float p = max((q.y - HOR) / CAM, .012);
    vec2 g = vec2((q.x - 540.)/p, DIST - DIST/p);
    float e = 2.5/min(p,1.);
    vec2 w = water(g);
    vec2 n = vec2(water(g+vec2(e,0)).x - w.x, water(g+vec2(0,e)).x - w.x) / e;
    n *= smoothstep(.012, .5, p);
    vec2 off = vec2(n.x*110., -n.y*150.) * min(p, 1.6);
    vec2 sq = vec2(q.x + off.x*1.3, 2.*HOR - q.y + off.y*2.6 - 6.);
    sq.y = min(sq.y, HOR - 1.);
    float deep = smoothstep(0., 1., (q.y-HOR)/940.);
    stars = .10;
    c = sky(sq) * mix(.92, .42, deep) + vec3(.0,.012,.02);
    vec4 r = texture(uRefl, (q + off*vec2(1.,1.4)) / vec2(W,H));
    float k = smoothstep(1235., 1300., q.y) * mix(.80, .38, deep);
    c = c*(1. - r.a*k) + r.rgb*k;
    float d = length(g);
    // light under the surface, then glowing crests
    c += (vec3(.55,.16,.42)*exp(-d/170.) + vec3(.02,.22,.27)*exp(-d/430.)) * uWorld * .55;
    float crest = max(w.y, 0.); crest *= crest;
    c += mix(vec3(.10,.85,.95), vec3(1.,.62,.85), exp(-d/260.)) * crest * .62;
    c += vec3(.6,.95,1.) * pow(max(n.y*2.2 + n.x*.8, 0.), 2.) * .55 * min(p, 1.);
  }
  vec2 v = (q - vec2(540., 900.)) / vec2(980., 1350.);
  c *= 1. - .55*smoothstep(.25, 1.1, dot(v,v)*1.6);
  c += (hash(q*.731) - .5) * .012;
  finalColor = vec4(max(c, 0.), 1.);
}`;

export const dropFragment = head + `
uniform float uTail; uniform float uWobble; uniform float uCut; uniform float uFlash;
void main(){
  vec2 q = (vUV*2. - 1.) * vec2(1.5, 2.4); q.y = -q.y;
  q *= vec2(1. - uWobble, 1. + uWobble);
  float yy = clamp(q.y/(1. + uTail), 0., 1.);
  if (q.y > 0.) q = vec2(q.x / mix(1., 1. - .62*yy*yy, min(uTail*1.4, 1.)), yy);
  float l = length(q);
  float a = smoothstep(1., .975, l) * smoothstep(uCut + .02, uCut - .02, vUV.y);
  if (a <= 0.) discard;
  float z = sqrt(max(1. - l*l, 0.));
  float ph = uTime*TAU/10.;
  // the sky, upside down and squeezed, as a real drop shows it
  vec3 c = sky(vec2(540. + q.x*(420. + 260.*l), 480. + q.y*(330.+140.*l))) * 1.7;
  c *= .45 + .75*smoothstep(.9, -.8, q.y);
  vec2 s = q + .08*vec2(sin(ph*4. + q.y*5.), cos(ph*5. + q.x*5.));
  float sw = fbm(s*2.3 + vec2(cos(ph), sin(ph))*.5);
  c += mix(vec3(1.,.25,.55), vec3(1.,.72,.35), sw) * exp(-dot(s+vec2(0.,.12), s+vec2(0.,.12))*4.2) * (1.15 + uFlash);
  c += vec3(.15,.75,.95) * pow(l, 5.) * .95;
  c += vec3(.75,1.,1.) * pow(l, 16.) * .7;
  c += vec3(.55,1.,.95) * smoothstep(.34, 0., abs(length(q - vec2(0.,.18)) - .92)) * smoothstep(-.1, -.95, q.y) * .75;
  c += vec3(1.) * (smoothstep(.20, .05, length((q - vec2(-.38,.42))*mat2(.8,.6,-.6,.8)*vec2(1.,1.9))) * .95 + smoothstep(.07, .02, length(q - vec2(-.56,.12)))*.7);
  finalColor = vec4(c*a, a);
}`;
