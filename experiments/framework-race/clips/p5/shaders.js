const head = `#version 300 es
precision highp float;
precision highp int;
#define PI 3.14159265
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ease(float x){ x=clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
`;

export const screenVert = `${head}
in vec3 aPosition;
void main(){ gl_Position = vec4(aPosition.xy, 0., 1.); }`;

/** Everything that grows: strands (0), blossoms (1), petals (2), splash streaks (3), fireflies (4), flying drops of water (5). */
export const growVert = `${head}
in vec3 aPosition; in vec3 aNormal; in vec2 aTexCoord; in vec4 aVertexColor; in vec4 aInfo;
uniform float uT, uMirror, uOrb; uniform vec4 uCam; uniform vec2 uRes;
out vec2 vUv; out vec4 vCol; flat out int vKind; out float vProg;

vec2 toScreen(vec3 p){
  float Z = max(uCam.y + p.z, .4);
  return vec2(540. + uCam.x*p.x/Z, uCam.w - uCam.x*(p.y*uMirror - uCam.z)/Z);
}
vec3 sway(vec3 p, float seed){
  float h = max(p.y, 0.);
  float a = .16*(uT - 5.) ;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a))*p.xz;
  float w = .010*h*h;
  p.x += w*sin(uT*1.25 + p.y*.55 + p.z*.4) + .022*h*sin(uT*2.3 + p.x*2.1 + seed*3.);
  p.z += w*cos(uT*1.05 + p.x*.5);
  p.y += .018*h*sin(uT*1.9 + p.x*1.4 + p.z);
  return p;
}
vec3 fold(vec3 p, float k){
  vec3 c = vec3(0., uOrb, 0.);
  float a = k*k*4.6;
  vec3 d = (p - c)*(1. - k);
  d.xz = mat2(cos(a), -sin(a), sin(a), cos(a))*d.xz;
  d.y += .9*sin(k*PI)*(1.-k);
  return c + d;
}
void main(){
  int kind = int(aInfo.x + .5);
  float delay = aInfo.y, width = aInfo.z, seed = aInfo.w;
  vec3 p = aPosition, q; vec2 uv = aTexCoord;
  vKind = kind; vUv = uv; vCol = aVertexColor; vProg = 1.;
  float light = 1., k = 0.; vec2 s; float Z;
  if (kind == 0) {
    { float g = clamp((uT - delay)/3.3, 0., 1.); vProg = mix(g*g*(3. - 2.*g), 1. - pow(1. - g, 2.5), .35)*1.12; }
    k = ease((uT - 6.9 - .5*(1. - uv.x) - .42*fract(seed*13.7))/1.45);
    q = fold(sway(p + aNormal*.03, seed), k);
    p = fold(sway(p, seed), k);
    Z = uCam.y + p.z;
    s = toScreen(p);
    vec2 d = toScreen(q) - s; d = dot(d,d) < 1e-7 ? vec2(0.,1.) : normalize(d);
    float w = width*uCam.x/Z*mix(1., .5, k), m = max(w, 1.5);
    light = w/m;
    s += vec2(-d.y, d.x)*uv.y*m;
  } else if (kind == 1) {
    float g = clamp((uT - delay)/.9, 0., 1.);
    float pop = ease(g)*(1. + .5*sin(g*PI));
    k = ease((uT - 6.9 - .45*aNormal.x - .4*seed)/1.45);
    p = fold(sway(p, seed), k);
    Z = uCam.y + p.z; s = toScreen(p);
    float w = width*uCam.x/Z*pop*(1. - .75*k), m = max(w, 1.6);
    float a = seed*40. + uT*.5; 
    light = pop*(w*w)/(m*m)*(.72 + .28*sin(uT*(2. + seed*2.) + seed*60.));
    s += mat2(cos(a), -sin(a), sin(a), cos(a))*uv*m;
  } else if (kind == 2) {
    float g = ease((uT - delay)/1.7);
    vec3 r = p - aNormal;
    r.xz *= mix(.12, 1., g)*g; r.y = mix(length(p - aNormal)*.8, r.y, ease(g*1.05))*g;
    k = ease((uT - 7.3 - .35*seed)/1.4);
    p = fold(sway(aNormal + r, 0.), k);
    s = toScreen(p); light = g;
  } else if (kind == 3 || kind == 5) {
    float along = kind == 3 ? uv.x : 0.;
    float tau = uT - .955 - delay - along*seed;
    float land = tau > 0. ? 1. : 0.;
    tau = max(tau, 0.);
    vec3 v = aNormal; v.y *= 1. - .7*along*step(.2, seed); v.xz *= 1. - .35*along*step(.2, seed);
    p += v*tau; p.y -= 7.*tau*tau;
    v.y -= 14.*tau;
    light *= smoothstep(0., .14, p.y); p.y = max(p.y, 0.);
    Z = uCam.y + p.z; s = toScreen(p);
    vec2 d = normalize(toScreen(p + v*.01) - s + vec2(1e-4));
    float w = width*uCam.x/Z*(1. - .7*along)*(kind == 3 ? .15 + .85*smoothstep(0., .3, along) : 1.), m = max(w, 1.3);
    light *= land*w/m*smoothstep(0., .10, uT - .955)*(1.-smoothstep(2.,2.7,uT));
    s += kind == 3 ? vec2(-d.y, d.x)*uv.y*m : uv*m;
  } else {
    float a = seed*6.28 + uT*(.25 + .3*fract(seed*7.));
    p += vec3(sin(a*2. + seed*9.)*.5, sin(uT*.8 + seed*50.)*.35 + .12*(uT - 4.), cos(a*1.7)*.5);
    k = ease((uT - 7. - .4*seed)/1.2);
    p = fold(sway(p, seed), k);
    Z = uCam.y + p.z; s = toScreen(p);
    light = ease((uT - delay)/1.)*(.55 + .45*sin(uT*2.6 + seed*80.))*(1.-k);
    s += uv*max(width*uCam.x/Z, 1.6);
  }
  if (kind != 3 && kind != 5) light *= mix(1.5, .38, smoothstep(-2.6, 2.6, p.z)); // near things shine, far ones sink into the dusk
  vCol.rgb *= light*(1. - k*k);
  gl_Position = vec4(s.x/540. - 1., 1. - s.y/960., 0., 1.);
}`;

export const growFrag = `${head}
in vec2 vUv; in vec4 vCol; flat in int vKind; in float vProg;
uniform float uGain;
out vec4 color;
void main(){
  float a = 0.; vec3 c = vCol.rgb;
  if (vKind == 0) {
    if (vUv.x > vProg) discard;
    a = 1. - vUv.y*vUv.y; a *= a;
    float tip = exp(-max(vProg - vUv.x, 0.)*26.)*smoothstep(1.12, .9, vProg);
    c = c*a + (c*2. + vec3(.10,.18,.18))*tip*a*mix(.12, 1., smoothstep(.08, .42, vUv.x));
  } else if (vKind == 1) {
    float r = length(vUv), an = atan(vUv.y, vUv.x);
    float petal = .62 + .3*cos(an*5.);
    a = smoothstep(petal + .12, petal - .25, r)*(.35 + .65*r) + .9*exp(-r*r*22.);
    c = c*a*step(r, 1.) + vec3(1., .85, .6)*exp(-r*r*50.)*.5*dot(vCol.rgb, vec3(.5));
  } else if (vKind == 2) {
    float e = abs(vUv.y);
    float vein = pow(.5 + .5*cos(vUv.y*22. + vUv.x*3.), 6.);
    a = .10 + .18*vUv.x*vUv.x + .75*smoothstep(.80, 1., e)*(.4 + .6*vUv.x) + .16*vein*(1. - vUv.x*.6) + .5*pow(vUv.x, 9.);
    c *= a*smoothstep(0., .10, vUv.x);
  } else if (vKind == 3) {
    a = (1. - vUv.y*vUv.y)*pow(1. - vUv.x, 1.3);
    c *= a*(1. - .55*smoothstep(.25, 1., vUv.x));
  } else if (vKind == 5) {
    float r = length(vUv), edge = smoothstep(1., .82, r);
    c = c*edge*(.25 + 1.5*pow(r, 4.)) + vec3(1.5)*vCol.g*smoothstep(.38, .1, length(vUv - vec2(-.32, -.36))) + c*.4*smoothstep(.6, .1, length(vUv - vec2(.25, .35)));
  } else {
    float r = dot(vUv, vUv);
    a = exp(-r*7.)*(1. - min(r, 1.)); c = c*a + vec3(a*a*a*.6)*vCol.rgb;
  }
  color = vec4(c*uGain, 1.);
}`;

/** Sky, water with rings and reflections, the drop. */
export const worldFrag = `${head}
uniform float uT, uDropR, uDropV, uDrop, uPool, uWorld, uFlash; uniform vec4 uCam;
uniform vec2 uDropAt, uDropMirror; uniform sampler2D uReflection;
out vec4 color;
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x), mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.3,9.1); a*=.5; } return s; }

vec3 sky(vec2 e){ // e: to the side and above the horizon, in focal lengths
  float w = uT*PI*.2;
  vec3 c = mix(vec3(.010,.026,.055), vec3(.002,.004,.014), smoothstep(0., .8, e.y));
  c += vec3(.02,.10,.13)*exp(-e.y*11.) + vec3(.07,.03,.10)*exp(-e.y*3.5)*.5;
  vec2 q = vec2(e.x*2.4 + .25*cos(w), e.y*1.1 + .25*sin(w));
  float f = fbm(q*1.6 + 2.*fbm(q + vec2(3.1, 7.7)));
  float band = smoothstep(.46, .88, f)*smoothstep(.02, .35, e.y);
  c += band*mix(vec3(.02,.16,.17), vec3(.15,.04,.24), smoothstep(.15, .7, e.y + .3*e.x))*.62;
  vec2 g = e*62.; vec2 id = floor(g); float h = hash2(id + 40.);
  if (h > .86) {
    vec2 o = fract(g) - .5 - .6*(vec2(hash2(id + 7.), hash2(id + 19.)) - .5);
    float tw = .6 + .4*sin(w*floor(3. + 7.*hash2(id + 3.)) + h*400.);
    c += vec3(.75,.88,1.)*exp(-dot(o,o)*260.)*tw*(h - .86)*7.*smoothstep(.03,.25,e.y);
  }
  float r1 = .035 + .11*fbm(vec2(e.x*4. + 5., 1.)), r2 = .012 + .06*fbm(vec2(e.x*8. + 11., 5.));
  c = mix(c, vec3(.006,.019,.033) + vec3(.008,.030,.040)*exp(-e.y*22.), smoothstep(.0025, -.0025, e.y - r1)*.85);
  c = mix(c, vec3(.004,.013,.024) + vec3(.012,.05,.06)*exp(-e.y*45.), smoothstep(.002, -.002, e.y - r2)*.9);
  vec2 m = (e - vec2(0., .33))/vec2(.34, .42);
  c += uWorld*exp(-dot(m,m)*1.3)*vec3(.075,.030,.115);
  return c;
}
vec4 drop(vec2 d){ // d in pixels from its middle, y up
  float R = uDropR*uCam.x/uCam.y;
  if (uDrop < .001 || R < .5) return vec4(0.);
  float v = abs(uDropV), up = uDropV > 0. ? 1. : -1.;
  vec2 q = d/R; q.y *= -up; // the tail is now at +y
  q.y /= 1. + v*.055*step(0., q.y) ;
  q.x /= 1. - v*.022*smoothstep(-.4, 1.1, q.y) - .006*v;
  float b = .022*sin(uT*PI*2. + 1.); q *= vec2(1. + b, 1. - b);
  float r = length(q); q.y *= -up;
  vec3 halo = vec3(.16,.62,.80)*(.36/(r*r*1.5 + .75))*exp(-r*.32)*uDrop;
  halo += vec3(.5,.9,1.)*.16*exp(-r*r*.55)*uDrop;
  if (r > 1.03) return vec4(halo, 0.);
  float z = sqrt(max(1. - r*r, 0.)); vec3 n = vec3(q, z);
  vec3 c = sky(vec2(-q.x*.5, clamp(.32 - q.y*.42, .002, 1.)))*1.5;
  float a = uT*PI*.4; vec3 m = n; m.xz = mat2(cos(a), -sin(a), sin(a), cos(a))*m.xz;
  // a small tree of light turns inside: the world to come
  vec2 t = q*1.25; float hy = t.y + .85; vec3 seed = vec3(0.);
  for (int i = 0; i < 9; i++) {
    float fi = float(i), an = fi*.698 + a*1.;
    float open = smoothstep(.45, 1.7, hy);
    float x = (cos(an)*open*.95 + .05*sin(hy*7. + fi))*sqrt(max(0., 1. - .15*hy));
    float l = .010/(abs(t.x - x) + .012)*smoothstep(.0, .3, hy)*smoothstep(1.72, 1.2, hy);
    seed += l*mix(vec3(.10,.85,.80), mix(vec3(.85,.25,.9), vec3(1.,.55,.3), fi/9.), smoothstep(.5, 1.5, hy))*(.55 + .45*sin(an));
  }
  c += seed*.85*smoothstep(1., .72, r);
  c += vec3(.12,.60,.72)*exp(-dot(q - vec2(0.,-.55), q - vec2(0.,-.55))*3.)*.55;
  float rim = pow(1. - z, 2.4);
  c = c*(1. - .4*rim) + vec3(.30,.92,1.)*rim*1.15;
  c += vec3(.5,.35,.75)*pow(max(dot(n, normalize(vec3(.65,-.5,.35))), 0.), 6.)*.7;
  vec2 hl = q - vec2(-.40, .47); hl = mat2(.8,.6,-.6,.8)*hl;
  c += vec3(1.,1.1,1.15)*1.9*smoothstep(1.,.35, length(hl/vec2(.25,.12)));
  c += vec3(1.)*1.2*smoothstep(.07,.03, length(q - vec2(-.62,.16)));
  c += vec3(.7,.95,1.)*.7*smoothstep(.10,.02, length(q - vec2(.42,-.52)));
  float al = smoothstep(1.015, .985, r)*uDrop;
  return vec4(c*al + halo*(1. - al), al);
}
float train(float r, float R, float w, float k){ float x = (r - R)/w; return exp(-x*x)*cos(k*(r - R)); }

void main(){
  vec2 px = vec2(gl_FragCoord.x, 1920. - gl_FragCoord.y);
  float f = uCam.x, D = uCam.y, below = px.y - uCam.w;
  vec3 c;
  if (below < 0.) c = sky(vec2(px.x - 540., -below)/f);
  else {
    float Z = f*uCam.z/max(below, .5), X = (px.x - 540.)*Z/f; vec2 w = vec2(X, Z - D);
    float r = length(w); vec2 dir = w/max(r, .02);
    float S = 0.;
    for (int i = 0; i < 4; i++) { // the hit
      float fi = float(i), tau = uT - .96 - fi*.30;
      if (tau > 0.) S += train(r, 1.75*tau, .16 + .22*tau, 15. - fi*2.)*smoothstep(0., .14, tau)*exp(-tau*.62)*(1.25 - .2*fi)*(1.-smoothstep(3.5,5.,tau));
    }
    for (int i = 0; i < 6; i++) { // rings that the growing world sends out
      float tau = uT - 2.4 - float(i)*.82;
      if (tau > 0.) S += .42*train(r, .2 + 1.15*tau, .2 + .1*tau, 13.)*smoothstep(0., .5, tau)*exp(-tau*.5)*(1. - smoothstep(6.6, 7.8, uT));
    }
    for (int i = 0; i < 4; i++) { // rings come home
      float left = 8.35 + float(i)*.2 - uT;
      if (left > 0.) S += .75*train(r, 2.3*left, .2 + .14*left, 14.)*smoothstep(1.9, .9, left)*smoothstep(0., .35, left);
    }
    S *= smoothstep(.02, .22, r)/(1. + .16*r);
    vec2 slope = dir*S;
    float far = exp(-Z*.055), T = uT*PI*.2, calm = 0.;
    slope += far*.050*vec2(cos(w.x*3.1 + w.y*1.7 + T*5.), cos(w.y*4.3 - w.x*1.1 + T*7.));
    slope += far*.036*vec2(cos(w.x*7.3 - w.y*3.9 - T*9.), cos(w.y*9.1 + w.x*2.7 + T*11.));
    vec2 off = vec2(slope.x*.16, slope.y*.42)*f/Z;
    vec2 e = vec2(px.x - 540. + off.x, abs(below + off.y))/f;
    vec2 at = vec2(px.x, px.y) + off;
    float cosine = uCam.z/length(vec3(X, uCam.z, Z));
    float F = .16 + .84*pow(1. - cosine, 2.2);
    vec3 glow = mix(vec3(.10,.70,.85), vec3(.42,.28,.95), uWorld*smoothstep(.4, 3.2, r));
    vec3 refl = sky(e) + texture(uReflection, vec2(at.x/1080., 1. - at.y/1920.)).rgb*1.15;
    vec2 dm = at - uDropMirror; vec4 dr = drop(vec2(dm.x, dm.y));
    refl = refl*(1. - dr.a) + dr.rgb;
    c = vec3(.002,.010,.018) + refl*F;
    c += glow*uPool*(exp(-r*r*.55)*.32 + exp(-r*.75)*.10);
    float lit = max(S, 0.)*max(S, 0.);
    c += glow*lit*(.10 + 1.8*uPool)*(.35 + .65*exp(-r*.35));
    c += vec3(.8,.95,1.)*pow(max(S, 0.), 5.)*.35*(.2 + uPool);
    c += vec3(.55,.95,1.)*uFlash*exp(-r*r*2.6)*.7;
  }
  float line = uCam.w + f*uCam.z/D;
  vec2 d = px - uDropAt; vec4 o = drop(vec2(d.x, -d.y));
  float wet = smoothstep(line + 5., line - 5., px.y);
  o.a *= wet; o.rgb *= mix(.25, 1., wet);
  c = c*(1. - o.a) + o.rgb;
  color = vec4(c, 1.);
}`;

export const blurFrag = `${head}
uniform sampler2D uImage; uniform vec2 uSize, uStep; out vec4 color;
void main(){
  vec2 uv = gl_FragCoord.xy/uSize; vec3 s = vec3(0.); float n = 0.;
  for (int i = -8; i <= 8; i++) { float x = float(i), g = exp(-x*x/22.);
    s += min(texture(uImage, uv + uStep*x).rgb, vec3(6.))*g; n += g; }
  color = vec4(s/n, 1.);
}`;

export const finishFrag = `${head}
uniform sampler2D uImage, uNear, uWide; out vec4 color;
void main(){
  vec2 uv = gl_FragCoord.xy/vec2(1080., 1920.);
  vec3 c = texture(uImage, uv).rgb + texture(uNear, uv).rgb*.42 + texture(uWide, uv).rgb*.55;
  vec2 v = uv - .5; c *= 1. - .55*smoothstep(.25, .78, length(v*vec2(.85, 1.)));
  c *= 1.12;
  c = (c*(2.51*c + .03))/(c*(2.43*c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(.80));
  c = mix(vec3(dot(c, vec3(.3,.59,.11))), c, 1.12);
  c += (hash2(gl_FragCoord.xy) - .5)/160.;
  color = vec4(clamp(c, 0., 1.), 1.);
}`;
