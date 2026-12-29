/** Snow that looks the same at every size: drifts, glitter and the groove the ball leaves behind. */
import * as THREE from 'three';
import { GROW } from './model.mjs';

/** Noise whose grain follows the size of the picture, without a jump. Needs `size`: metres per unit. */
export const GRAIN = `
  float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float seam(vec3 p, float lg){ float k=floor(lg), f=lg-k; float s=0.;
    for(int i=0;i<4;i++){ float o=float(i); float w=i==0?1.-f:(i==3?f:1.); float e=k-o; vec3 q=p*exp2(f+o)+mod(e,37.)*13.7; s+=w*pow(.5,o-f)*(n3(q)-.5); }
    return s; }`;

/** size: metres per unit; way: how far the ball has come, in units. */
export function makeSnow(size, way) {
  const rings = 60;
  const around = 96;
  const at = [];
  const index = [];
  for (let i = 0; i <= rings; i++) {
    const r = i === 0 ? 0 : 0.3 * 1.24 ** i;
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      at.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < around; j++) {
      const a = i * (around + 1) + j;
      index.push(a, a + 1, a + around + 1, a + 1, a + around + 2, a + around + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      at.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(index);
  const material = new THREE.MeshStandardMaterial({ color: '#f3f7ff', roughness: 0.82 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { size, way });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vG; uniform float way;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvG = position.xz + vec2(way, 0.);',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vG; uniform float size, way; float hollow;
        #define GROW ${GROW.toFixed(3)}
        ${GRAIN}
        float high(vec2 p){
          float lg=log2(size), far=length(p-vec2(way,0.));
          float fade=1./(1.+far*.05);
          // Between the drifts of two sizes the picture changes over while it grows.
          float h=.34*seam(vec3(p*.55,3.), lg)*fade;
          float half_=.5*p.x*GROW, d=abs(p.y)/max(half_,1e-3);
          float done=step(0.,p.x)*(1.-smoothstep(way-.35,way+.15,p.x));
          float edge=.16*half_*2.*exp(-pow((d-1.12)*5.,2.));
          return h*(1.-done*(1.-smoothstep(.8,1.3,d))*.6) + done*edge - done*.34*half_*(1.-smoothstep(.72,1.02,d))*2.*.6; }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { float half_=.5*vG.x*GROW, d=abs(vG.y)/max(half_,1e-3); float done=step(0.,vG.x)*(1.-smoothstep(way-.35,way+.15,vG.x));
          hollow=done*(1.-smoothstep(.75,1.05,d)); diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.88,1.),hollow*.75); }`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        { float e=max(.012,length(fwidth(vG))*.7); float a=high(vG), b=high(vG+vec2(e,0.)), c=high(vG+vec2(0.,e));
          vec3 bump=normalize(vec3(-(b-a)/e,1.,-(c-a)/e)); vec3 ex=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz);
          vec3 up=normal; vec3 ax=normalize(ex-up*dot(ex,up)); vec3 az=cross(ax,up); normal=normalize(ax*bump.x+up*bump.y+az*bump.z); }`,
      );
  };
  const ground = new THREE.Mesh(g, material);
  ground.receiveShadow = true;
  ground.frustumCulled = false;
  return ground;
}

/** A lumpy ball of radius 1. Its lumps get finer while it grows. */
export function makeBall(size) {
  const g = new THREE.SphereGeometry(1, 160, 110);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const wave = (a, k, s) =>
    Math.sin(a.x * k + s) * Math.sin(a.y * k * 1.13 + s * 2.1) * Math.sin(a.z * k * 0.91 + s * 3.7);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const r = 1 + 0.035 * wave(v, 4.1, 1) + 0.022 * wave(v, 9, 2) + 0.012 * wave(v, 19, 5);
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
  }
  g.computeVertexNormals();
  // The seam of the sphere has two rows of points that must agree.
  const n = g.attributes.normal;
  for (let j = 0; j <= 110; j++) {
    const [a, b] = [j * 161, j * 161 + 160];
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  const material = new THREE.MeshStandardMaterial({ color: '#f7faff', roughness: 0.85 });
  material.onBeforeCompile = (s) => {
    s.uniforms.size = size;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vP; uniform float size;\n${GRAIN}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { float m=seam(vP*2.6,log2(size)); diffuseColor.rgb*=mix(vec3(.80,.87,.98),vec3(1.),smoothstep(-.5,.28,m)); }`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        { float lg=log2(size); float a=seam(vP*2.6,lg); vec3 dx=dFdx(vViewPosition), dy=dFdy(vViewPosition); float hx=dFdx(a)*.10, hy=dFdy(a)*.10;
          vec3 r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1); vec3 grad=sign(det)*(hx*r1+hy*r2);
          normal=normalize(abs(det)*normal+grad); }`,
      );
  };
  const ball = new THREE.Mesh(g, material);
  ball.castShadow = ball.receiveShadow = true;
  return ball;
}
