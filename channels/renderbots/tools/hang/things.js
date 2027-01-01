/** What is not a cat: the moon as a cradle, the sky. */
import * as THREE from 'three';
import { group } from '/kit/solids.js';
import { v } from '/kit/studio.js';
import { hose } from './cat.js';
import { DEEP, line, thick } from './model.mjs';

/** A sickle that lies like a boat, in heights of the sleeper; the middle of its inner side is the origin. */
export function moon() {
  const points = Array.from({ length: 30 }, (_, i) => v(...line(i / 29), 0));
  const { g } = hose(points, thick, 140, 44);
  g.scale(1, 1, DEEP);
  g.computeVertexNormals();
  const skin = new THREE.MeshPhysicalMaterial({
    color: '#ffdf8e',
    roughness: 0.75,
    emissive: '#ffb84a',
    emissiveIntensity: 0.32,
  });
  skin.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vAt;
        float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 q = vAt * 5.; vec3 c = floor(q); float dent = 0.;
        for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
          vec3 k = c + vec3(x,y,z); float a = h3(k);
          if (a < .72) continue;
          float d = distance(q, k + vec3(h3(k+3.),h3(k+7.),h3(k+11.))) / (.25 + .5*h3(k+17.));
          dent = max(dent, smoothstep(1., .82, d));
        }
        diffuseColor.rgb *= 1. - .16*dent;`,
      );
  };
  const o = new THREE.Mesh(g, skin);
  o.castShadow = o.receiveShadow = true;
  return group(o);
}

/** A ball of wool with radius 1: threads in all directions and one loose end. */
export function woolball() {
  const red = new THREE.MeshPhysicalMaterial({ color: '#e23b52', roughness: 0.9, sheen: 0.6 });
  const rose = new THREE.MeshPhysicalMaterial({ color: '#f0647a', roughness: 0.9, sheen: 0.6 });
  const all = group(new THREE.Mesh(new THREE.SphereGeometry(0.93, 32, 24), red));
  const way = new THREE.Vector3();
  for (let i = 0; i < 42; i++) {
    const big = 0.55 + 0.4 * Math.abs(Math.sin(i * 2.1));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(big, 0.06, 7, 48), i % 2 ? red : rose);
    way.set(Math.sin(i * 1.3), Math.cos(i * 2.7), Math.sin(i * 0.9 + 1)).normalize();
    ring.quaternion.setFromUnitVectors(v(0, 0, 1), way);
    ring.position.copy(way).multiplyScalar(Math.sqrt(0.97 ** 2 - big ** 2));
    all.add(ring);
  }
  for (const o of all.children) o.castShadow = o.receiveShadow = true;
  return all;
}

/** A butterfly in heights of the sleeper: two wings of two leaves each, a little body. It looks up at the lens. */
export function flutterer() {
  const all = new THREE.Group();
  const leaf = (wide, tall, lift) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(wide * 0.3, tall * 0.9, wide * 1.05, tall * 1.1, wide, tall * 0.5);
    s.bezierCurveTo(wide * 0.95, tall * 0.1, wide * 0.4, -0.01, 0, 0);
    const g = new THREE.ShapeGeometry(s, 24);
    return g.translate(0, lift, 0);
  };
  const paint = (color, glow) =>
    new THREE.MeshPhysicalMaterial({
      color,
      emissive: color,
      emissiveIntensity: glow,
      roughness: 0.5,
      side: THREE.DoubleSide,
      sheen: 0.6,
    });
  const [blue, edge] = [paint('#2f7bff', 0.28), paint('#14204d', 0)];
  const wings = [-1, 1].map((k) => {
    const wing = new THREE.Group();
    for (const [w, h, lift, turn] of [
      [0.2, 0.2, 0.01, 0.1],
      [0.15, 0.15, -0.01, -1.15],
    ]) {
      for (const [m, grow, z] of [
        [edge, 1.1, 0],
        [blue, 0.92, 0.003],
        [blue, 0.92, -0.003],
      ]) {
        const o = new THREE.Mesh(leaf(w, h, 0), m);
        o.scale.set(k * grow, grow, 1);
        o.position.set(0, lift, z);
        o.rotation.z = k * turn;
        o.castShadow = true;
        wing.add(o);
      }
    }
    all.add(wing);
    return wing;
  });
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.014, 0.1, 6, 12),
    new THREE.MeshStandardMaterial({ color: '#1b1a2a', roughness: 0.8 }),
  );
  body.castShadow = true;
  all.add(body);
  return {
    all,
    /** flap: how far the wings are folded towards the lens, in radians. */
    pose({ flap, sits }) {
      for (const [i, wing] of wings.entries()) wing.rotation.y = (i ? -1 : 1) * flap;
      all.rotation.set(-0.35, 0, sits ? 0.12 : 0.3 * Math.sin(flap * 3));
    },
  };
}

export function heaven(sun, haze) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(5e4, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { sun: { value: sun }, haze: { value: haze } },
      vertexShader:
        'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 sun, haze;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
        vec3 c=mix(haze, vec3(.46,.66,.95), smoothstep(-.02,.2,y)); c=mix(c, vec3(.16,.40,.84), smoothstep(.15,.7,y));
        float s=max(dot(e,sun),0.); c+=vec3(1.,.7,.4)*pow(s,8.)*.22;
        float cl=smoothstep(.5,.76,fbm(e.xz/(y+.18)*1.4+3.))*smoothstep(.03,.2,y);
        c=mix(c, vec3(1.12,.98,.92), cl*.8);
        // A little noise, or the even blue shows steps.
        c*=1.+.02*(h(gl_FragCoord.xy)-.5); gl_FragColor=vec4(c,1.); }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}
