/** Fireworks: every star is a streak of light that is drawn from where it was to where it is. */
import * as THREE from 'three';
import { hash, LENGTH, LIFE, SPARKLE, shell } from './model.mjs';

const quad = () => {
  const g = new THREE.InstancedBufferGeometry();
  // x: along the streak, y: across.
  g.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
const STREAK = `
  vec4 p0=modelViewMatrix*vec4(tail,1.), p1=modelViewMatrix*vec4(head,1.);
  thick*=length(modelViewMatrix[0].xyz);
  vec2 way=p1.xy-p0.xy; float l=length(way); way=l<1e-5?vec2(1.,0.):way/l;
  vec4 p=mix(p0,p1,position.x); p.xy+=way*(position.x*2.-1.)*thick+vec2(-way.y,way.x)*position.y*thick;
  v=vec3(position.x*(l+2.*thick)-thick,position.y*thick,l); w=thick; gl_Position=projectionMatrix*p;`;
const GLOW = `
  float d=length(vec2(v.x-clamp(v.x,0.,v.z),v.y))/w; float k=pow(max(0.,1.-d),1.6);
  float along=v.z>1e-4?clamp(v.x/v.z,0.,1.):1.;`;
const light = (more) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    ...more,
  });

/** One firework with the radius 1 around 0, 0, 0. show(a): a seconds after it went off. */
export function firework(k) {
  const { stars, tint, tail, fall } = shell(k);
  const g = quad();
  const n = stars.length;
  const [dir, colour, more] = [3, 3, 2].map((s) => new Float32Array(n * s));
  const c = new THREE.Color();
  stars.forEach((s, i) => {
    dir.set(s.dir, i * 3);
    colour.set(c.set(tint[s.colour % tint.length]).toArray(), i * 3);
    more.set([hash(i, k), s.sharp], i * 2);
  });
  g.setAttribute('dir', new THREE.InstancedBufferAttribute(dir, 3));
  g.setAttribute('tint', new THREE.InstancedBufferAttribute(colour, 3));
  g.setAttribute('more', new THREE.InstancedBufferAttribute(more, 2));
  g.instanceCount = n;
  const uniforms = { age: { value: 0 }, power: { value: 1 } };
  const stars3 = new THREE.Mesh(
    g,
    light({
      uniforms,
      vertexShader: `attribute vec3 dir, tint; attribute vec2 more; uniform float age; varying vec3 v, c; varying float w;
        vec3 at(float a){ return dir*(1.-exp(-6.5*a))-vec3(0.,${fall.toFixed(3)}*a*a*1.4,0.); }
        void main(){ float a=age-.02*more.x*(1.-more.y); vec3 head=at(max(a,0.)), tail=at(max(a-${tail.toFixed(3)}*(1.+.6*more.x),0.));
          float gone=smoothstep(.62+.3*more.x,1.05+.3*more.x,a-.25*more.y);
          float twinkle=mix(1.,.35+1.3*step(.5,fract(a*13.+more.x*7.)),smoothstep(.55,.8,a)*(1.-more.y*.6));
          c=mix(vec3(1.),tint,smoothstep(.0,.16,a))*(1.-gone)*twinkle*(3.4+5.*exp(-a*9.));
          float thick=mix(.0095,.0125,more.y)*(1.-.5*gone); ${STREAK} }`,
      fragmentShader: `varying vec3 v, c; varying float w; uniform float power;
        void main(){ ${GLOW} gl_FragColor=vec4(c*k*(.08+.92*pow(along,1.8))*power,1.); }`,
    }),
  );
  stars3.frustumCulled = false;
  const heat = { value: 0 };
  const flare = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    light({
      uniforms: { heat, tint: { value: new THREE.Color(tint[0]) } },
      vertexShader:
        'varying vec2 v; void main(){ v=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*p; }',
      fragmentShader:
        'varying vec2 v; uniform float heat; uniform vec3 tint; void main(){ float r=length(v); float a=pow(max(0.,1.-r),2.4); gl_FragColor=vec4((mix(tint,vec3(1.),.35)*a*.55+vec3(1.)*pow(max(0.,1.-r*4.),2.)*2.)*heat,1.); }',
    }),
  );
  const group = new THREE.Group();
  group.add(stars3, flare);
  return {
    group,
    tint: new THREE.Color(tint[0]),
    show(a) {
      group.visible = a > 0 && a < LIFE;
      uniforms.age.value = a;
      heat.value = Math.min(1, a * 60) * Math.exp(-a * 9);
    },
  };
}

/** Many small fireworks in one go, in metres; show(t) knows when each of them goes off. */
export function festival(list) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const c = new THREE.Color();
  const COLOURS = ['#ff4d6d', '#ffd23c', '#4dd6ff', '#8dff7a', '#d08bff'];
  const add = (name, size, of) =>
    g.setAttribute(
      name,
      new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(of)), size),
    );
  add('at', 3, (p) => p.slice(0, 3));
  add('more', 2, (p) => [p[3], p[4]]);
  add('tint', 3, (p) => c.set(COLOURS[p[5]]).toArray());
  g.instanceCount = list.length;
  const uniforms = { t: { value: 0 } };
  const o = new THREE.Mesh(
    g,
    light({
      uniforms,
      vertexShader: `attribute vec3 at, tint; attribute vec2 more; uniform float t; varying vec2 v; varying vec3 c; varying float a;
        void main(){ v=position.xy; c=tint; a=(t-more.y)/.8; vec4 p=modelViewMatrix*vec4(at,1.);
          p.xy+=position.xy*more.x*length(modelViewMatrix[0].xyz)*(a>0.&&a<1.?1.:0.); gl_Position=projectionMatrix*p; }`,
      fragmentShader: `varying vec2 v; varying vec3 c; varying float a;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        void main(){ float r=length(v), ray=0., body=1.;
          // Three rings of thin streaks, every streak with its own length.
          for(int k=0;k<3;k++){ float n=15.+float(k)*4., q=atan(v.y,v.x)/6.2831853*n+float(k)*.37+c.g*3., id=mod(floor(q),n);
            float s=h(vec2(id,float(k)+c.r*7.)), side=(fract(q)-.35-.3*s)/n*6.2831853*r;
            float head=(1.-exp(-5.*a))*(.62+.3*s-.22*float(k));
            ray+=exp(-side*side/.00055)*smoothstep(head-.34,head,r)*(1.-smoothstep(head,head+.05,r)); }
          vec3 l=mix(vec3(1.),c,smoothstep(0.,.25,a))*ray*body*3.2+vec3(1.,.9,.7)*exp(-r*r*50.)*exp(-a*8.)*4.;
          gl_FragColor=vec4(l*(1.-smoothstep(.45,1.,a)),1.); }`,
    }),
  );
  o.frustumCulled = false;
  o.show = (t) => {
    uniforms.t.value = t;
  };
  return o;
}

/** A rocket on its way up: from (0, 0) to its height, u from 0 to 1. Unit: the height. */
export function rocket() {
  const g = quad();
  g.instanceCount = 1;
  const uniforms = { u: { value: 0 } };
  const o = new THREE.Mesh(
    g,
    light({
      uniforms,
      vertexShader: `uniform float u; varying vec3 v; varying float w;
        vec3 at(float k){ k=clamp(k,0.,1.); float y=1.-(1.-k)*(1.-k); return vec3(.05*sin(y*9.)*(1.-y),y,0.); }
        void main(){ vec3 head=at(u), tail=at(u-.32); float thick=.009; ${STREAK} }`,
      fragmentShader: `varying vec3 v; varying float w; void main(){ ${GLOW} gl_FragColor=vec4(mix(vec3(1.,.45,.12),vec3(1.,.9,.7),along)*k*pow(along,2.)*7.,1.); }`,
    }),
  );
  o.frustumCulled = false;
  o.show = (u) => {
    o.visible = u > 0 && u < 1;
    uniforms.u.value = u;
  };
  return o;
}

/** The burning tip of the sparkler: sparks that never stop, in metres around the tip. */
export function sparkler() {
  const n = 210;
  const g = quad();
  const seed = new Float32Array(n * 2);
  // Whole lives fit into the film, so that it can start again.
  for (let i = 0; i < n; i++)
    seed.set([hash(i, 21), Math.round(LENGTH / (0.16 + 0.16 * hash(i, 22)))], i * 2);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 2));
  g.instanceCount = n;
  const uniforms = { t: { value: 0 }, power: { value: 1 } };
  const sparks = new THREE.Mesh(
    g,
    light({
      uniforms,
      vertexShader: `attribute vec2 seed; uniform float t; varying vec3 v, c; varying float w;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        void main(){ float life=fract(t*seed.y+seed.x), turn=mod(floor(t*seed.y+seed.x),seed.y);
          float y=h(vec2(turn,seed.x*91.))*2.-1., a=6.2832*h(vec2(turn+5.,seed.x*37.)), s=sqrt(1.-y*y);
          vec3 dir=vec3(cos(a)*s,y,sin(a)*s); float far=${(SPARKLE / 2).toFixed(3)}*(.35+.75*h(vec2(turn+9.,seed.x*53.)));
          float k=1.-pow(1.-life,2.2); vec3 drop=vec3(0.,-.03*life*life,0.);
          vec3 head=dir*far*k+drop, tail=dir*far*max(0.,k-.42)+drop;
          c=mix(vec3(1.,.95,.8),vec3(1.,.55,.15),life)*(1.-life*life)*5.; float thick=.0014*(1.-.4*life); ${STREAK} }`,
      fragmentShader: `varying vec3 v, c; varying float w; uniform float power; void main(){ ${GLOW} gl_FragColor=vec4(c*k*(.15+.85*along)*power,1.); }`,
    }),
  );
  sparks.frustumCulled = false;
  const heat = { value: 1 };
  const flare = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.42),
    light({
      uniforms: { heat },
      vertexShader:
        'varying vec2 v; void main(){ v=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*p; }',
      fragmentShader:
        'varying vec2 v; uniform float heat; void main(){ float r=length(v); gl_FragColor=vec4((vec3(1.,.6,.22)*pow(max(0.,1.-r),3.)*.8+vec3(1.,.93,.8)*pow(max(0.,1.-r*7.),1.5)*9.)*heat,1.); }',
    }),
  );
  const group = new THREE.Group();
  group.add(sparks, flare);
  return {
    group,
    /** t: seconds of the film, whatever the camera does. */
    show(t, power, core) {
      group.visible = power > 0;
      uniforms.t.value = (((t % LENGTH) + LENGTH) % LENGTH) / LENGTH;
      uniforms.power.value = power;
      heat.value = core;
    },
  };
}
