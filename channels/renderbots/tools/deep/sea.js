/** A cut through the sea: everything below the waves takes its colours, without any material knowing about it. */
import * as THREE from 'three';
import { SECONDS } from './model.mjs';

const T = `(${((Math.PI * 2) / SECONDS).toFixed(8)}*`;
export const WATER = `
float swell(vec2 p, float t){ return .032*sin(1.3*p.x+.7*p.y+11.*${T}t))+.022*sin(-.9*p.x+1.9*p.y+14.*${T}t))+.014*sin(2.9*p.x+2.3*p.y-19.*${T}t)); }
vec3 deepSea(float y){ vec3 c=mix(vec3(.05,.50,.60),vec3(.012,.24,.42),smoothstep(0.,-4.5,y)); c=mix(c,vec3(.005,.075,.2),smoothstep(-4.,-11.,y)); return mix(c,vec3(.002,.018,.055),smoothstep(-10.,-22.,y)); }
float net(vec2 p, float t){ float a=1.; mat2 m=mat2(.8,.6,-.6,.8); for(int i=0;i<3;i++){ p=m*p*1.35; a=min(a,abs(sin(p.x+1.7*sin(p.y+float(3+i)*${T}t)))+cos(p.y*.8+1.3*sin(p.x-float(4+i)*${T}t))))*.62); } return pow(1.-clamp(a,0.,1.),3.); }`;
// fog.near carries the time and fog.far the front of the water: the two numbers that every material already gets.
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vSea;\n#endif';
C.fog_vertex =
  '#ifdef USE_FOG\nvFogDepth=-mvPosition.z; vSea=(inverse(viewMatrix)*mvPosition).xyz;\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vFogDepth; varying vec3 vSea;
${WATER}
#endif`;
C.fog_fragment = `#ifdef USE_FOG
{ float s=swell(vSea.xz,fogNear), y=vSea.y-s;
  vec3 c=gl_FragColor.rgb;
  if(y<0.){
    float way=max(fogFar-vSea.z,0.);
    float up=clamp(normalize(cross(dFdx(vSea),dFdy(vSea))).y*sign(gl_FragCoord.w)*.5+.6,.15,1.);
    c*=.80*mix(vec3(1.),vec3(.10,.24,.36),1.-exp(y*.12));
    c+=c*net(vSea.xz*.9+vSea.y*.35,fogNear)*1.25*up*exp(y*.16);
    vec3 pass=exp(-way*vec3(.085,.026,.018));
    c=c*pass+deepSea(vSea.y)*(1.-pass);
  } else c*=mix(.62,1.,smoothstep(.02,.16,y));
  float edge=exp(-pow((y-.012)/.028,2.));
  gl_FragColor.rgb=mix(c,vec3(1.05,1.1,1.08),edge*.85);
}
#endif`;

const plain = (vertexShader, fragmentShader, uniforms, more = {}) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, fog: false, ...more });

/** Sky, far water, the skin of the sea and the bright line where it is cut. */
export function sea(scene, renderer) {
  const u = { t: { value: 0 }, cut: { value: 8 } };
  const SKY = `
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
  vec3 sky(vec3 e){ float y=max(e.y,0.); vec3 c=mix(vec3(.98,.80,.58),vec3(.30,.66,.92),smoothstep(0.,.09,y)); c=mix(c,vec3(.07,.32,.78),smoothstep(.05,.5,y));
    float cl=smoothstep(.5,.72,fbm(e.xz/(y+.10)*.55+vec2(4.,1.)))*smoothstep(.015,.1,y); return mix(c,vec3(1.15,1.08,1.02),cl*.9); }`;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 32),
    plain(
      'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
      `varying vec3 d; ${SKY} ${WATER} void main(){ vec3 e=normalize(d); gl_FragColor=vec4(e.y>0.?sky(e):mix(vec3(.46,.635,.58),deepSea(e.y*24.),smoothstep(-.02,-.07,e.y)),1.); }`,
      u,
      { side: THREE.BackSide, depthWrite: false, depthTest: false },
    ),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  const only = new THREE.Scene();
  only.add(dome);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(only, 0, 0.1, 1e4).texture;
  scene.add(dome);
  // The far end of the water, with light falling in.
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 90).translate(0, -45, -45),
    plain(
      'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      `varying vec3 p; uniform float t; ${WATER}
      void main(){ vec3 c=deepSea(p.y); float x=p.x+p.y*.35;
        float r=pow(.5+.5*sin(x*.55+2.*${T}t)),3.)*.5+pow(.5+.5*sin(x*.93-3.*${T}t)+1.),4.)*.4+pow(.5+.5*sin(x*.31+1.*${T}t)+2.),3.)*.5;
        gl_FragColor=vec4(c+vec3(.22,.5,.5)*r*exp(p.y*.13)*.55,1.); }`,
      u,
    ),
  );
  scene.add(back);
  const skin = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1, 500, 420).rotateX(-Math.PI / 2),
    plain(
      `varying vec3 p; uniform float t, cut; ${WATER}
      void main(){ float far=.5-position.z; vec3 q=vec3(sign(position.x)*(abs(position.x)*30.+pow(abs(position.x)*2.,4.)*300.),0.,cut-far*24.-pow(far,5.)*560.);
        q.y=swell(q.xz,t); p=q; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      `varying vec3 p; uniform float t; ${SKY} ${WATER}
      void main(){ vec2 e=vec2(.03,0.); float d=length(cameraPosition-p);
        float k=.15+3.2*exp(-d*.035);
        vec2 g=vec2(swell(p.xz+e.xy,t)-swell(p.xz-e.xy,t),swell(p.xz+e.yx,t)-swell(p.xz-e.yx,t))/.06*k*.8;
        g+=.10*vec2(sin(p.x*7.+p.z*4.+23.*${T}t)),sin(p.z*9.-p.x*3.-26.*${T}t)))*exp(-d*.05);
        vec3 nn=normalize(vec3(-g.x,1.,-g.y)), w=normalize(cameraPosition-p);
        float f=.04+.96*pow(1.-max(dot(nn,w),0.),5.);
        vec3 r=reflect(-w,nn); r.y=abs(r.y);
        vec3 c=mix(vec3(.03,.50,.58),sky(r),clamp(f*1.1,0.,1.)*mix(.8,.45,smoothstep(20.,110.,d)));
        vec3 sun=normalize(vec3(-.45,.8,.75)); c+=vec3(1.3,1.15,.8)*pow(max(dot(r,normalize(vec3(-.35,.35,-.9))),0.),90.)*.9;
        gl_FragColor=vec4(c,mix(.55,.95,clamp(f*1.4+d*.006,0.,1.))); }`,
      u,
      { transparent: true, depthWrite: false },
    ),
  );
  skin.frustumCulled = false;
  scene.add(skin);
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 1, 900, 1),
    plain(
      `varying vec2 v; uniform float t, cut; ${WATER}
      void main(){ v=vec2(position.x,position.y+.5); vec3 q=vec3(position.x,swell(vec2(position.x,cut),t)-.42+.45*v.y,cut); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      `varying vec2 v; void main(){ float a=smoothstep(.90,.95,v.y)*smoothstep(1.,.985,v.y); gl_FragColor=vec4(mix(vec3(.45,.95,.95),vec3(1.1,1.2,1.2),a),a*.9+pow(v.y,3.)*.28); }`,
      u,
      { transparent: true, depthWrite: false, side: THREE.DoubleSide },
    ),
  );
  line.frustumCulled = false;
  line.renderOrder = 5;
  scene.add(line);
  scene.fog = new THREE.Fog('#ffffff', 0, 8);
  return (t, cut) => {
    u.t.value = scene.fog.near = t;
    u.cut.value = scene.fog.far = cut;
  };
}
/** Bubbles: rims of light. set(i, x, y, z, r) places one, r = 0 hides it. */
export function bubbles(scene, many) {
  const m = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 24, 16),
    plain(
      `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 n, w; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal); w=normalize(-p.xyz); gl_Position=projectionMatrix*p;
#include <logdepthbuf_vertex>
}`,
      `#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 n, w; void main(){
#include <logdepthbuf_fragment>
float f=1.-max(dot(n,w),0.); float s=smoothstep(.93,.98,dot(n,normalize(vec3(-.45,.55,.7)))); gl_FragColor=vec4(vec3(.8,1.0,1.0)+.25*s,.10+.75*pow(f,2.2)+.8*s); if(gl_FragColor.a<.02) discard; }`,
      {},
      { transparent: true },
    ),
    many,
  );
  m.frustumCulled = false;
  m.renderOrder = 4;
  scene.add(m);
  const q = new THREE.Matrix4();
  return {
    set(i, x, y, z, r) {
      q.makeScale(r, r, r).setPosition(x, y, z);
      m.setMatrixAt(i, q);
    },
    done() {
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
