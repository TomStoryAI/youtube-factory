// The place every film happens in: desert road, low sun, the radar sign with the speed, name tags, dust.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ball, clamp, mat, mesh, mix, node, rand, TAU } from './kit.js';

export const LOOP = 48; // metres after which the road repeats

/** road: false leaves out the road and everything beside it; floor: height of the ground far away. */
export function world(scene, { road = true, floor = 0 } = {}) {
  scene.fog = new THREE.Fog('#ffb98a', 38, 135);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 v; void main(){
        float h=clamp(v.y,0.,1.);
        vec3 low=vec3(1.,.42,.2), mid=vec3(.93,.23,.27), top=vec3(.13,.1,.36);
        vec3 c=mix(low,mid,smoothstep(0.,.17,h)); c=mix(c,top,smoothstep(.13,.62,h));
        gl_FragColor=vec4(c,1.); }`,
    }),
  );
  scene.add(sky);
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(21, 96),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.35, 0.55), fog: false }),
  );
  sun.position.set(0, 15, -190);
  scene.add(sun);

  scene.add(new THREE.HemisphereLight('#ffd9c4', '#7a3f4e', 1.55));
  const key = new THREE.DirectionalLight('#fff0dc', 2.7);
  key.position.set(-7, 13, 13);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, {
    left: -15,
    right: 15,
    top: 17,
    bottom: -15,
    near: 1,
    far: 60,
  });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff8a3c', 3.4);
  rim.position.set(5, 9, -20);
  scene.add(rim);

  const flat = (w, h, color, y, x = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(color, { roughness: 0.95 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, -40);
    m.receiveShadow = true;
    scene.add(m);
  };
  flat(400, 300, '#e08a52', floor - 0.03);
  if (road) {
    flat(9.4, 300, '#4a3d55', 0);
    flat(0.2, 300, '#fff1d6', 0.012, -4.2);
    flat(0.2, 300, '#fff1d6', 0.012, 4.2);
  }

  // Everything that passes by sits in one strip that repeats every LOOP metres.
  const strips = (road ? [-3, -2, -1, 0, 1] : []).map((k) => ({ k, g: node(scene) }));
  for (const { g } of strips) {
    for (let i = 0; i < 12; i++) {
      const line = mesh(new THREE.BoxGeometry(0.26, 0.012, 2), '#ffc845', g, [0, 0.012, i * 4]);
      line.castShadow = false;
    }
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * (5.6 + rand(i) * 15);
      const z = rand(i + 40) * LOOP;
      const size = 0.7 + rand(i + 80) * 0.8;
      if (i % 3 === 0) {
        const c = node(g, x, 0, z);
        c.scale.setScalar(size * 1.5);
        const green = mat('#3f8f5c');
        mesh(new THREE.CapsuleGeometry(0.24, 1.7, 8, 16), green, c, [0, 1, 0]);
        for (const s of [-1, 1]) {
          mesh(new THREE.CapsuleGeometry(0.14, 0.4, 8, 14), green, c, [
            s * 0.4,
            0.9 + s * 0.2,
            0,
          ]).rotation.z = Math.PI / 2;
          mesh(new THREE.CapsuleGeometry(0.14, 0.5, 8, 14), green, c, [s * 0.62, 1.2 + s * 0.2, 0]);
        }
      } else {
        const r = mesh(
          new THREE.IcosahedronGeometry(0.55 * size, 1),
          mat(i % 2 ? '#c9654a' : '#b0533f', { flatShading: true }),
          g,
          [x, 0.15, z],
          [1.3, 0.8, 1],
        );
        r.rotation.y = i;
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const s = i % 2 ? 1 : -1;
    const w = 9 + rand(i + 5) * 15;
    const h = 7 + rand(i + 9) * 17;
    const m = mesh(
      new THREE.CylinderGeometry(w * 0.72, w, h, 9),
      mat(i % 3 ? '#a8455a' : '#8d3a5c', { flatShading: true }),
      scene,
      [s * (34 + rand(i) * 62), floor + h / 2 - 1, -58 - rand(i + 3) * 62],
    );
    m.castShadow = false;
  }

  // Dust: soft balls that grow and sink back.
  const dust = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshStandardMaterial({
      color: '#ffc79a',
      roughness: 1,
      transparent: true,
      opacity: 0.62,
    }),
    900,
  );
  dust.frustumCulled = false;
  dust.receiveShadow = true;
  scene.add(dust);
  const m4 = new THREE.Matrix4();

  return {
    scroll(metres) {
      const at = ((metres % LOOP) + LOOP) % LOOP;
      for (const { k, g } of strips) g.position.z = k * LOOP - at + LOOP / 2;
    },
    /** puffs: [{x, y, z, age 0..1, size, seed}] in world space. */
    dust(puffs) {
      let n = 0;
      for (const p of puffs)
        for (let i = 0; i < (p.count ?? 9) && n < 900; i++) {
          const a = rand(p.seed * 13 + i) * TAU;
          const far = (0.35 + rand(p.seed * 7 + i * 3)) * p.size * (1 - (1 - p.age) ** 2.4);
          const r =
            p.size * 0.42 * (0.5 + rand(p.seed + i * 5)) * Math.sin(Math.PI * clamp(p.age) ** 0.55);
          m4.makeScale(r, r, r);
          m4.setPosition(
            p.x + Math.cos(a) * far,
            p.y + r * 0.35 + rand(i + p.seed * 3) * p.size * 0.75 * p.age,
            p.z + Math.sin(a) * far,
          );
          dust.setMatrixAt(n++, m4);
        }
      dust.count = n;
      dust.instanceMatrix.needsUpdate = true;
    },
  };
}

const SEGMENTS = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
};

/** The mark of the channel: a road radar sign with big glowing digits. */
export function radar(parent, words = 'M P H') {
  const root = node(parent);
  mesh(new RoundedBoxGeometry(5.5, 4.0, 0.5, 6, 0.35), mat('#ffc21f', { roughness: 0.45 }), root);
  mesh(
    new RoundedBoxGeometry(5.1, 3.6, 0.5, 6, 0.26),
    mat('#15131c', { roughness: 0.55 }),
    root,
    [0, 0, 0.07],
  );
  const digits = [-1.15, 1.15].map((x) => {
    const d = node(root, x, 0.38, 0.36);
    const h = new RoundedBoxGeometry(1.1, 0.27, 0.13, 4, 0.06);
    const v = new RoundedBoxGeometry(0.27, 1.02, 0.13, 4, 0.06);
    const make = (g, px, py) =>
      mesh(g, new THREE.MeshStandardMaterial({ color: '#2a2632' }), d, [px, py, 0]);
    return {
      a: make(h, 0, 1.16),
      g: make(h, 0, 0),
      d: make(h, 0, -1.16),
      f: make(v, -0.66, 0.58),
      b: make(v, 0.66, 0.58),
      e: make(v, -0.66, -0.58),
      c: make(v, 0.66, -0.58),
    };
  });
  const label = document.createElement('canvas');
  label.width = 512;
  label.height = 128;
  const ink = label.getContext('2d');
  ink.font = '900 112px Arial';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  ink.fillStyle = '#ffffff';
  ink.fillText(words, 256, 68, 500);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.425),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(label),
      transparent: true,
      fog: false,
    }),
  );
  plate.position.set(0, -1.38, 0.35);
  root.add(plate);
  return {
    root,
    show(value, heat) {
      const text = String(Math.round(value)).padStart(2, ' ');
      const glow = new THREE.Color('#ffb21a').lerp(new THREE.Color('#ff2a1a'), heat);
      digits.forEach((d, i) => {
        // One digit alone stands in the middle.
        const alone = text[0] === ' ';
        d.a.parent.position.x = alone ? (i ? 0 : -50) : i ? 1.15 : -1.15;
        d.a.parent.visible = !(alone && i === 0);
        for (const [name, part] of Object.entries(d)) {
          const on = SEGMENTS[text[i]]?.includes(name);
          part.material.color.set(on ? glow : '#26222e');
          part.material.emissive.copy(glow);
          part.material.emissiveIntensity = on ? 2.6 : 0;
        }
      });
    },
  };
}

/** Small sign over a runner: own top speed or name. `charge` 0..1 empties it like a battery. */
export function tag(parent, width = 760) {
  const middle = width / 2;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = 224;
  const ink = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, depthTest: false, fog: false, toneMapped: false }),
  );
  sprite.renderOrder = 10;
  parent.add(sprite);
  let shown;
  let filled = 0;
  return {
    sprite,
    /** Half the width of the drawn sign, measured in heights of the sprite. */
    share: () => filled / 2 / 224,
    set(text, { fill = '#ffffff', color = '#17141f', small = '', charge = 1 } = {}) {
      const level = Math.round(charge * 40) / 40;
      const id = `${text}|${fill}|${small}|${level}`;
      if (id === shown) return;
      shown = id;
      ink.clearRect(0, 0, width, 224);
      ink.font = '900 132px Arial';
      const w1 = ink.measureText(text).width;
      ink.font = '900 58px Arial';
      const w2 = small ? ink.measureText(small).width + 16 : 0;
      const w = w1 + w2 + 72;
      filled = w + 20;
      ink.fillStyle = color;
      ink.beginPath();
      ink.roundRect(middle - w / 2 - 10, 14, w + 20, 172, 56);
      ink.fill();
      ink.beginPath();
      ink.moveTo(middle - 34, 180);
      ink.lineTo(middle, 222);
      ink.lineTo(middle + 34, 180);
      ink.fill();
      ink.save();
      ink.beginPath();
      ink.roundRect(middle - w / 2, 24, w, 152, 46);
      ink.clip();
      ink.fillStyle = '#9a96a6';
      ink.fillRect(middle - w / 2, 24, w, 152);
      ink.fillStyle = fill;
      ink.fillRect(middle - w / 2, 24, w * level, 152);
      ink.restore();
      ink.fillStyle = color;
      ink.textAlign = 'left';
      ink.textBaseline = 'middle';
      ink.font = '900 132px Arial';
      ink.fillText(text, middle - (w1 + w2) / 2, 106);
      ink.font = '900 58px Arial';
      if (small) ink.fillText(small, middle - (w1 + w2) / 2 + w1 + 16, 128);
      map.needsUpdate = true;
    },
  };
}
export { ball, mix };
