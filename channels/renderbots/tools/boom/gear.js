/** The two rockets, the bottle and the fuses in front of the cat, in units of the cat. The big one is ten times the small one. */
import * as THREE from 'three';
import { firework, sparkler } from './fire.js';
import {
  BIG,
  BOTTLE,
  BURSTS,
  CAT,
  clamp,
  FEET,
  FUSES,
  hash,
  JUMP,
  LEAVE,
  lerp,
  NEXT,
  POP,
  PUFF,
  real,
  SMALL,
  smooth,
  TOUCH,
} from './model.mjs';

const v = (...p) => new THREE.Vector3(...p);
const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.42,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
    ...more,
  });
const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};

/** A paper tube with stripes, a cone, a nozzle and a wooden stick; its bottom is at 0, 0, 0. */
function rocket({ r, high }, [paper, stripe, cap], deep) {
  const all = new THREE.Group();
  const tube = 0.69 * high;
  all.add(mesh(new THREE.CylinderGeometry(r, r, tube, 64), std(paper), 0, tube / 2));
  for (const [y, h] of [
    [0.06, 0.05],
    [0.32, 0.1],
    [0.52, 0.1],
    [0.94, 0.05],
  ])
    all.add(
      mesh(
        new THREE.CylinderGeometry(r * 1.012, r * 1.012, tube * h, 64),
        std(stripe),
        0,
        tube * y,
      ),
    );
  const cone = new THREE.LatheGeometry(
    [
      [0, high - tube],
      [0.05, 0.97 * (high - tube)],
      [1.1, 0.03 * (high - tube)],
      [1.16, 0],
      [0, 0],
    ].map(([x, y]) => new THREE.Vector2(x * r, y)),
    64,
  );
  all.add(mesh(cone, std(cap, { side: THREE.DoubleSide }), 0, tube));
  all.add(
    mesh(
      new THREE.CylinderGeometry(0.62 * r, 0.8 * r, 0.12 * r, 40),
      std('#3a3036', { roughness: 0.9 }),
      0,
      -0.05 * r,
    ),
  );
  // The stick hangs beside the tube, as on every real rocket.
  const wood = std('#c9985c', { roughness: 0.8, clearcoat: 0 });
  all.add(
    mesh(
      new THREE.BoxGeometry(0.13 * r, tube * 0.7 + deep, 0.13 * r),
      wood,
      0,
      tube * 0.7 - (tube * 0.7 + deep) / 2,
      -0.98 * r,
    ),
  );
  return all;
}

function bottle(high) {
  const g = new THREE.LatheGeometry(
    [
      [0, 0.01],
      [0.17, 0.01],
      [0.185, 0.04],
      [0.185, 0.36 * high],
      [0.16, 0.52 * high],
      [0.085, 0.7 * high],
      [0.075, 0.94 * high],
      [0.095, 0.95 * high],
      [0.095, high],
      [0.07, high],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    64,
  );
  const glass = std('#2f9d6a', {
    roughness: 0.08,
    clearcoat: 1,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
  });
  const o = mesh(g, glass, ...BOTTLE);
  o.renderOrder = 2;
  return o;
}

/** A cord that gets shorter while a glowing point runs along it. */
function fuse(points, r) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => v(...p)));
  const [rings, round] = [60, 10];
  const g = new THREE.TubeGeometry(curve, rings, r, round);
  const o = mesh(g, std('#3f8f4a', { roughness: 0.95, clearcoat: 0 }));
  const all = g.index.count;
  return {
    o,
    at: (u) => curve.getPointAt(clamp(u)),
    burn: (u) => g.setDrawRange(Math.floor((clamp(u) * all) / (round * 6)) * round * 6, all),
  };
}

/** Fire under a rocket that leaves: pointing down from 0, 0, 0, one unit long. */
function flame() {
  const uniforms = { t: { value: 0 }, heat: { value: 1 } };
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 1.15).translate(0, -0.5, 0),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader:
        'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 p; uniform float t, heat;
        void main(){ float d=clamp(-p.y,0.,1.); float w=.035+.10*pow(d,.5)*(1.-d)*2.2+.008*sin(d*30.-t*90.);
          float side=abs(p.x)/w; float a=exp(-side*side*1.6)*(1.-smoothstep(.55,1.,d))*step(-.02,-p.y);
          gl_FragColor=vec4(mix(vec3(1.,.82,.45)*2.4,vec3(1.,.30,.05)*1.5,smoothstep(.0,.55,d+side*.25))*a*heat,1.); }`,
    }),
  );
  o.frustumCulled = false;
  return { o, uniforms };
}

/** Snow that the big rocket blows away: soft balls that roll outwards, grow and fade. */
function snowCloud() {
  const o = new THREE.Group();
  const balls = Array.from({ length: 26 }, (_, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { fade: { value: 0 }, warm: { value: 0 } },
        vertexShader:
          'varying vec2 v; void main(){ v=position.xy; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*p; }',
        fragmentShader:
          'varying vec2 v; uniform float fade, warm; void main(){ float r=length(v); float a=pow(max(0.,1.-r*r),2.)*fade; vec3 c=mix(vec3(.62,.60,.78),vec3(1.,.74,.48),warm*(.6-.4*v.y)); gl_FragColor=vec4(c,a); }',
      }),
    );
    // To the right, to the back and only a little to the cat.
    const a = (i / 26) * Math.PI * 2;
    const far = (Math.cos(a) < 0 ? 0.75 : 1.7) * (0.6 + 0.5 * hash(i, 71));
    o.add(m);
    return { m, x: Math.cos(a) * far, z: Math.sin(a) * 0.8 * far, size: 0.35 + 0.35 * hash(i, 72) };
  });
  return {
    o,
    show(t) {
      o.visible = t > 0 && t < 1.8;
      const out = 1 - Math.exp(-3.4 * Math.max(0, t));
      for (const { m, x, z, size } of balls) {
        const s = size * (0.4 + 1.1 * out);
        m.position.set(FEET[1][0] + x * out, 0.55 * s + 0.25 * t, FEET[1][2] + z * out);
        m.scale.setScalar(s);
        m.material.uniforms.fade.value = 0.5 * Math.min(1, t * 9) * (1 - smooth(0.5, 1.8, t));
        m.material.uniforms.warm.value = Math.exp(-t * 3);
      }
    },
  };
}

/** show(t): t is seconds of the film; before 0 everything stands there as at 0. */
export function gear() {
  const group = new THREE.Group();
  const [low, tall] = FEET;
  const little = rocket(SMALL, ['#ffd23c', '#2f7de0', '#2f7de0'], 0.75);
  const giant = rocket(BIG, ['#e8322f', '#fff4e2', '#ffd23c'], tall[1] + 0.3);
  const [first, second] = [fuse(FUSES[0], 0.014), fuse(FUSES[1], 0.03)];
  const glass = bottle(0.84);
  const [glow, blaze] = [sparkler(), sparkler()];
  const [jet, thrust] = [flame(), flame()];
  const cloud = snowCloud();
  const puff = firework(3);
  puff.tint.set('#ffc45a');
  group.add(
    ...[little, giant, first.o, second.o, glass, glow.group, blaze.group, jet.o, thrust.o, cloud.o],
    puff.group,
  );
  const burst = BURSTS[1];
  const gone = real(burst.at);
  const goal = burst.mid.map((x) => x / CAT);
  const heat = new THREE.PointLight('#ffb35a', 0, 0, 2);
  group.add(heat);

  return {
    group,
    /** Where the big rocket is, for the smoke, the light and the test. */
    show(t) {
      // The small one jumps out of its bottle and goes off.
      const j = clamp((t - JUMP) / (POP - JUMP));
      little.visible = t < POP;
      little.position.set(low[0], lerp(low[1], PUFF[1] - 0.3, j ** 1.6), low[2]);
      jet.o.visible = t > JUMP && t < POP;
      jet.o.position.copy(little.position);
      jet.o.scale.setScalar(0.75);
      jet.uniforms.t.value = t;
      puff.group.position.set(...PUFF);
      puff.group.scale.setScalar(0.15 / CAT);
      puff.show(t - POP);
      // The big one: heavy at first, then nobody can stop it.
      const u = clamp((t - LEAVE) / (gone - LEAVE));
      const way = u ** 1.7;
      giant.visible = t < gone;
      giant.position.set(
        lerp(tall[0], goal[0], way),
        lerp(tall[1], goal[1] - BIG.high * 0.55, way),
        lerp(tall[2], goal[2], way),
      );
      thrust.o.visible = t > LEAVE - 0.06 && t < gone;
      thrust.o.position.copy(giant.position);
      // It never reaches into the ground.
      thrust.o.scale.set(5.5, Math.min(6.5, 1.15 * giant.position.y), 6);
      thrust.uniforms.t.value = t;
      cloud.show(t - LEAVE);
      // Cords, and the points that run along them.
      const a = (t - TOUCH) / (JUMP - TOUCH);
      const b = (t - NEXT) / (LEAVE - NEXT);
      first.burn(a);
      second.burn(b);
      first.o.visible = a < 1;
      second.o.visible = b < 1;
      for (const [cord, spark, k, size] of [
        [first, glow, a, 0.42],
        [second, blaze, b, 1.1],
      ]) {
        const on = k > 0 && k < 1;
        spark.group.position.copy(cord.at(k));
        spark.group.scale.setScalar(size / CAT);
        spark.show(t + 0.37, on ? 1 : 0, on ? 1 : 0);
      }
      const lit = t > LEAVE - 0.06 && t < gone;
      heat.position.copy(lit ? giant.position : b > 0 && b < 1 ? second.at(b) : first.at(a));
      heat.position.y -= lit ? 1 : 0;
      return {
        // How bright the fires here are, 0 to 1.
        fire: lit ? 1 : 0,
        cord: (a > 0 && a < 1) || (b > 0 && b < 1) ? 1 : 0,
        puff: t > POP ? Math.exp(-(t - POP) * 6) : 0,
        heat,
      };
    },
  };
}
