export const common = /* glsl */ `
uniform float uT; uniform float uSway; uniform vec3 uDrop;
vec3 qrot(vec4 q, vec3 v){ return v + 2.0*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
float backOut(float s){ float c = s-1.0; return 1.0 + 2.6*c*c*c + 1.6*c*c; }
float ease(float s){ s = clamp(s,0.0,1.0); return s*s*s*(s*(s*6.0-15.0)+10.0); }
vec3 sway(vec3 p){
  float a = p.y*p.y*0.0075*uSway;
  return p + vec3(sin(uT*1.6+p.y*0.45)*a + sin(uT*3.1+p.x*1.7+p.z)*a*0.25, sin(uT*2.3+p.x*1.3)*a*0.2, cos(uT*1.9+p.x*0.6)*a*0.8);
}
vec3 spin(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(c*v.x+s*v.z, v.y, c*v.z-s*v.x); }
`;

// Everything on the tree: petals open, drift, and in the end spiral into the drop.
export const petal = /* glsl */ `
attribute vec3 aPos; attribute vec4 aQuat; attribute vec3 aOut; attribute vec4 aTime; // birth, fall, fold, phase
attribute float aSize;
void place(vec3 pos, vec3 nor, out vec3 p, out vec3 n){
  float g = clamp((uT-aTime.x)/0.95, 0.0, 1.0);
  float size = aSize*backOut(g)*step(0.0001, g);
  vec3 c = sway(aPos);
  float tau = max(0.0, uT-aTime.y);
  float go = tau*tau/(0.5+tau);
  c += vec3(sin(tau*2.1+aTime.w)-sin(aTime.w), 0.0, cos(tau*1.7+aTime.w)-cos(aTime.w))*0.28*smoothstep(0.0,1.0,tau);
  c.y -= go*0.75;
  float lift = c.y-0.06; c.y = 0.06 + 0.5*(lift+sqrt(lift*lift+0.004));
  float f = ease((uT-aTime.z)/1.35);
  c = uDrop + spin(c-uDrop, 4.2*f*f)*pow(1.0-f, 1.25);
  size *= mix(1.0, 0.3, f)*(1.0-smoothstep(0.86, 1.0, f));
  float w = tau*2.4 + f*7.0;
  vec3 q = spin(pos, w); vec3 m = spin(nor, w);
  p = c + qrot(aQuat, q)*size;
  n = normalize(mix(qrot(aQuat, m), spin(aOut, 4.2*f*f), 0.62));
}`;

export const branch = /* glsl */ `
attribute vec3 aCenter; attribute vec2 aDist; // from the root, from the heart
uniform float uGrow; uniform float uFold;
varying float vSap;
void place(vec3 pos, vec3 nor, out vec3 p, out vec3 n){
  float a = uGrow-aDist.x, b = uFold-aDist.y;
  float s = smoothstep(0.0, mix(4.2, 1.5, smoothstep(0.0, 3.0, aDist.x)), a)*smoothstep(0.0, 1.1, b);
  p = sway(aCenter) + (pos-aCenter)*s;
  n = nor;
  vSap = exp(-max(a,0.0)*1.5) + exp(-max(b,0.0)*1.6);
}`;

export const grass = /* glsl */ `
attribute vec4 aRoot; attribute vec4 aLook; // xyz + turn, height, lean, birth, phase
void place(vec3 pos, vec3 nor, out vec3 p, out vec3 n){
  float g = clamp((uT-aLook.z)/1.0, 0.0, 1.0);
  float d = 1.0-ease((uT-6.9-(4.9-length(aRoot.xz))*0.12)/0.9);
  float s = backOut(g)*step(0.0001,g)*d;
  float h = pos.y;
  float wind = sin(uT*2.2 - aRoot.x*1.3 + aRoot.z*0.7 + aLook.w*0.6)*0.22 + sin(uT*4.1+aLook.w*6.0)*0.05;
  vec3 q = vec3(pos.x*0.015*(1.0-h*h*0.85), h, (aLook.y+wind)*h*h);
  q.yz *= aLook.x;
  p = vec3(aRoot.x, aRoot.y, aRoot.z) + spin(q, aRoot.w)*s;
  n = normalize(vec3(0.0,1.0,0.0) + spin(vec3(pos.x*0.2,0.0,0.18), aRoot.w));
}`;

export const waves = /* glsl */ `
float packet(float r, float at, float wide, float k){ float d = r-at; return cos(d*k)*exp(-d*d/(wide*wide)); }
float rings(float r, float t){
  float a = t-1.0; float h = 0.0;
  if (a > 0.0) {
    float on = smoothstep(0.0, 0.12, a);
    h += 0.17*packet(r, 0.25+3.5*a, 0.42+0.32*a, 6.5)*exp(-a*0.75)*on;
    h += 0.13*packet(r, 2.2*a, 0.38+0.24*a, 8.5)*exp(-a*0.7)*on;
    h += 0.09*packet(r, 1.25*a, 0.34+0.2*a, 11.0)*exp(-a*0.6)*on;
    h -= 0.55*exp(-r*r*3.2)*exp(-pow((a-0.2)/0.17, 2.0));
  }
  float b = (t-6.9)/1.9; // the way back: rings run inwards
  if (b > 0.0 && b < 1.0) {
    float on = sin(3.14159*b); on *= on;
    h += 0.075*on*packet(r, 7.0*(1.0-b)*(1.0-b*0.5), 0.75, 6.5);
  }
  return h*(1.0-smoothstep(8.6, 9.6, t));
}
float still(vec2 p, float t){ // every term repeats after ten seconds
  float w = 0.6283185*t;
  return 0.0065*sin(p.x*1.9+p.y*0.7+w*3.0) + 0.005*sin(-p.x*1.1+p.y*2.7+w*4.0)
       + 0.0032*sin(p.x*4.3-p.y*3.1-w*6.0) + 0.002*sin(p.x*7.1+p.y*6.3+w*9.0);
}
float height(vec2 p, float t, float world){
  float r = length(p);
  float h = rings(r, t) + still(p, t);
  h += world*0.012*sin(r*7.0-t*5.0)*exp(-r*0.16);
  return h;
}`;

export const waterVertex = /* glsl */ `
uniform mat4 textureMatrix; uniform float uT; uniform float uWorld;
varying vec4 vUv; varying vec3 vWorld;
${waves}
void main(){
  vec3 p = position;
  p.z += height(p.xy*vec2(1.0,-1.0), uT, uWorld);
  vUv = textureMatrix*vec4(position, 1.0);
  vec4 w = modelMatrix*vec4(p, 1.0); vWorld = w.xyz;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

export const waterFragment = /* glsl */ `
uniform sampler2D tDiffuse; uniform vec3 color; uniform float uT; uniform float uWorld;
uniform vec3 uLight; uniform vec3 uLightColor; uniform vec3 uHorizon; uniform vec3 uMoon; uniform float uMoonOn;
varying vec4 vUv; varying vec3 vWorld;
${waves}
void main(){
  vec2 p = vWorld.xz; float e = 0.012; float r = length(p);
  float h = height(p, uT, uWorld);
  vec3 n = normalize(vec3(h-height(p+vec2(e,0.0),uT,uWorld), e, h-height(p+vec2(0.0,e),uT,uWorld)));
  vec3 toEye = cameraPosition-vWorld; float far = length(toEye); vec3 v = toEye/far;
  n = normalize(mix(n, vec3(0.0,1.0,0.0), smoothstep(12.0, 70.0, far)*0.85));
  // Fine ripples only for the light; whole cycles in ten seconds.
  float w = 0.6283185*uT; float near = exp(-far*0.045);
  n = normalize(n + vec3(sin(p.x*9.0+p.y*5.0+w*9.0)+sin(p.x*15.0-p.y*11.0-w*13.0)*0.7, 0.0, sin(p.y*13.0-p.x*4.0+w*11.0)+sin(p.y*21.0+p.x*8.0-w*15.0)*0.6)*0.034*near);
  float fres = 0.05+0.95*pow(1.0-max(dot(n,v),0.0), 4.0);
  vec2 uv = vUv.xy/vUv.w; vec2 bend = n.xz*vec2(0.20,0.16);
  vec3 mirror = vec3(0.0);
  for (int i = 0; i < 5; i++) mirror += texture2D(tDiffuse, uv+bend*(0.8+0.1*float(i))+vec2(0.0,(float(i)-2.0)*0.0016)).rgb*0.2;
  vec3 col = color*(0.6+0.8*n.y*n.y);
  col += mirror*(0.22+0.78*fres);
  // The drop lights the water: a glow in the depth and sparks on the slopes.
  vec3 l = uLight-vWorld; float d2 = dot(l,l); l /= sqrt(d2);
  vec3 half_ = normalize(l+v);
  vec2 q = p*2.4;
  for (int i = 0; i < 3; i++) q += 0.55*sin(q.yx*1.45+vec2(5.0,-7.0)*w+float(i)*2.1);
  float web = pow(1.0-abs(sin(q.x)*cos(q.y*0.8)), 5.0)*exp(-far*0.02);
  col += uLightColor*vec3(1.0,0.85,0.6)*((0.045+0.34*web*(1.0-0.75*uWorld))*max(dot(n,l),0.0)/(0.8+d2) + 1.0*(pow(max(dot(n,half_),0.0), 220.0)+0.30*pow(max(dot(n,half_),0.0), 30.0))/(1.0+d2*0.25));
  vec3 mh = normalize(normalize(uMoon)+v);
  col += vec3(0.7,0.85,1.0)*uMoonOn*0.35*pow(max(dot(n,mh),0.0), 240.0);
  // Crests carry the light outwards.
  float crest = max(rings(r, uT), 0.0);
  float a = max(uT-1.0, 0.0);
  col += mix(vec3(1.0,0.55,0.18), vec3(0.12,0.75,0.8), smoothstep(0.8, 5.0, r))*crest*crest*42.0;
  col = mix(col, uHorizon, 1.0-exp(-far*far*0.00022));
  gl_FragColor = vec4(col, 1.0);
}`;

export const skyFragment = /* glsl */ `
uniform float uT; uniform float uStars; uniform vec3 uHorizon; uniform float uWorld; varying vec3 vDir;
vec3 hash(vec3 p){ p = fract(p*vec3(0.1031,0.1030,0.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
void main(){
  vec3 d = normalize(vDir); float y = max(d.y, 0.0);
  vec3 top = mix(vec3(0.003,0.007,0.020), vec3(0.012,0.012,0.050), uWorld);
  vec3 mid = mix(vec3(0.006,0.020,0.040), vec3(0.050,0.030,0.105), uWorld);
  vec3 col = mix(uHorizon, mid, smoothstep(0.0, 0.16, y)); col = mix(col, top, smoothstep(0.1, 0.55, y));
  vec3 g = d*70.0; vec3 id = floor(g); vec3 k = hash(id);
  float s = length(fract(g)-0.25-0.5*k);
  float tw = 0.7+0.3*sin(0.6283185*uT*floor(2.0+k.x*6.0)+k.y*6.28);
  col += vec3(0.75,0.88,1.0)*step(0.86,k.z)*pow(max(1.0-s*6.0,0.0),2.0)*tw*uStars*1.3*smoothstep(0.02,0.2,y);
  gl_FragColor = vec4(col, 1.0);
}`;

export const moonFragment = /* glsl */ `
varying vec2 vP; varying float vY; uniform float uOn;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float no(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){
  float r = length(vP);
  float z = sqrt(max(1.0-r*r, 0.0)); vec2 q = vP*(1.0+0.35*(1.0-z));
  float m = no(q*2.1+4.0)*0.55+no(q*4.7+9.0)*0.28+no(q*11.0)*0.17;
  float disc = 1.0-smoothstep(0.985, 1.0, r);
  vec3 col = mix(vec3(0.42,0.48,0.70), vec3(0.85,0.88,1.0), smoothstep(0.32,0.66,m))*(0.55+0.45*z);
  float halo = exp(-max(r-1.0,0.0)*3.2)*(1.0-smoothstep(1.7,2.4,r))*0.16;
  gl_FragColor = vec4(mix(vec3(0.35,0.45,0.9)*halo, col*vec3(0.98,0.93,0.86), disc)*uOn, disc*uOn)*smoothstep(2.0, 20.0, vY);
}`;
