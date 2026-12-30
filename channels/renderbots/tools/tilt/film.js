/** A room turns once, twice, faster and faster. Everything falls about, only the cat stays. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { hash } from '/domino/city.js';
import { lens, stage } from '/last/lens.js';
import { COATS, sleeper } from '/nap/cat.js';
import { recorder } from '/race/encode.js';
import { duck } from '/snow/props.js';
import {
  angle,
  BACK,
  CAT,
  clamp,
  FRAMES,
  FRONT,
  HALF,
  moment,
  NUDGE,
  PENDANT,
  REST,
  SECONDS,
  STOP,
  slide,
  smooth,
  TALL,
  THINGS,
} from './model.mjs';

const [W, H] = [1080, 1920];
const RAD = Math.PI / 180;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const show = await (await fetch('/show.json')).json();
const data = new Float32Array(await (await fetch('/show.bin')).arrayBuffer());
const renderer = stage(W, H);
const scene = new THREE.Scene();
const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, ...more });
const mesh = (g, m) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
};

// ---- Light: a big soft lamp from the front, and a sky for the shine.
{
  const only = new THREE.Scene();
  only.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(50, 32, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader:
          'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 d; void main(){ vec3 e=normalize(d);
          vec3 c=mix(vec3(.62,.5,.46),vec3(.75,.86,1.05),smoothstep(-.4,.7,e.y));
          c+=vec3(5.,4.4,3.6)*smoothstep(.9,.95,dot(e,normalize(vec3(-.5,.6,.65))));
          c+=vec3(1.6,1.8,2.2)*smoothstep(.86,.93,dot(e,normalize(vec3(.75,.2,.6))));
          gl_FragColor=vec4(c,1.); }`,
      }),
    ),
  );
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(only, 0.02, 0.1, 100).texture;
  scene.environmentIntensity = 0.4;
}
const key = new THREE.DirectionalLight('#ffe2bd', 3.3);
const side = new THREE.DirectionalLight('#b8ccff', 0.7);
for (const [light, size] of [
  [key, 4096],
  [side, 2048],
]) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.02;
}
const lights = [
  { light: key, dir: v(-0.62, 0.85, 1), wide: 0.12, centre: v(), reach: 9.5 },
  { light: side, dir: v(0.6, 0.15, 1), wide: 0.5, centre: v(), reach: 9.5 },
];

// ---- Behind everything a calm wall that catches the shadow of the turning box.
const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), std('#2b2f7c', { roughness: 0.95 }));
wall.position.z = BACK - 1.6;
wall.receiveShadow = true;
scene.add(wall);

// ---- The room. Its middle is the middle of the world; it turns about it.
const room = new THREE.Group();
const inside = new THREE.Group();
inside.position.y = -HALF;
room.add(inside);
scene.add(room);
const deep = FRONT - BACK;
const mid = (FRONT + BACK) / 2;
{
  const T = 0.34;
  const L = 2 * HALF;
  const shell = std('#f7efe0', { roughness: 0.5, clearcoat: 0.3 });
  const planks = paint(1024, 512, (g, w, h) => {
    for (let r = 0; r < 6; r++)
      for (let c = -1; c < 4; c++) {
        const [x, y] = [(c + (r % 2) * 0.5) * (w / 3), (r * h) / 6];
        const tone = 0.86 + 0.2 * hash(r, c + 9);
        g.fillStyle = `rgb(${214 * tone},${150 * tone},${88 * tone})`;
        g.fillRect(x, y, w / 3, h / 6);
        g.strokeStyle = 'rgba(90,50,20,.18)';
        g.lineWidth = 2;
        for (let n = 0; n < 9; n++) {
          g.beginPath();
          const yy = y + hash(n, r * 7 + c) * (h / 6);
          g.moveTo(x, yy);
          g.bezierCurveTo(x + 90, yy + 8 * (hash(n, 3) - 0.5), x + 220, yy + 6, x + w / 3, yy);
          g.stroke();
        }
        g.strokeStyle = 'rgba(80,42,16,.6)';
        g.lineWidth = 3;
        g.strokeRect(x, y, w / 3, h / 6);
      }
  });
  const paper = paint(1024, 1024, (g, w, h) => {
    g.fillStyle = '#93ddd2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#7fcfc5';
    for (let i = 0; i < 12; i += 2) g.fillRect((i * w) / 12, 0, w / 12, h);
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        g.beginPath();
        g.arc(((i + 0.5) * w) / 12, ((j + 0.25 + (i % 2) * 0.5) * h) / 12, 7, 0, 7);
        g.fill();
      }
  });
  const plate = (w, h, d, m, x, y, z) => {
    const o = mesh(new RoundedBoxGeometry(w, h, d, 4, 0.06), m);
    o.position.set(x, y, z);
    inside.add(o);
    return o;
  };
  // Four walls as a frame one sees from the front, and thin linings with their own colours.
  plate(L + 2 * T, T, deep + 0.1, shell, 0, -T / 2 - 0.02, mid);
  plate(L + 2 * T, T, deep + 0.1, shell, 0, L + T / 2 + 0.02, mid);
  plate(T, L + 2 * T, deep + 0.1, shell, -HALF - T / 2 - 0.02, HALF, mid);
  plate(T, L + 2 * T, deep + 0.1, shell, HALF + T / 2 + 0.02, HALF, mid);
  const lining = (w, h, m, place, turn) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(...place);
    o.rotation.set(...turn);
    o.receiveShadow = true;
    inside.add(o);
  };
  lining(
    L,
    deep,
    std('#fff', { map: planks, roughness: 0.4, clearcoat: 0.4 }),
    [0, 0.001, mid],
    [-Math.PI / 2, 0, 0],
  );
  lining(L, deep, std('#fffaf0', { roughness: 0.9 }), [0, L - 0.001, mid], [Math.PI / 2, 0, 0]);
  lining(L, L, std('#fff', { map: paper, roughness: 0.9 }), [0, HALF, BACK + 0.001], [0, 0, 0]);
  lining(
    deep,
    L,
    std('#63b9b2', { roughness: 0.9 }),
    [-HALF + 0.001, HALF, mid],
    [0, Math.PI / 2, 0],
  );
  lining(
    deep,
    L,
    std('#63b9b2', { roughness: 0.9 }),
    [HALF - 0.001, HALF, mid],
    [0, -Math.PI / 2, 0],
  );
  // Skirting on the back wall, flat enough that nothing bumps into it.
  plate(L, 0.42, 0.1, std('#fffaf0'), 0, 0.21, BACK + 0.05);
  // A window in the back wall: up is where the sky is.
  const view = paint(256, 256, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 256);
    f.addColorStop(0, '#5bb8ff');
    f.addColorStop(0.62, '#cdeeff');
    f.addColorStop(0.63, '#86c95e');
    f.addColorStop(1, '#5aa840');
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#fff';
    for (const [x, y, r] of [
      [70, 70, 20],
      [95, 62, 26],
      [122, 72, 18],
      [180, 110, 14],
      [198, 106, 18],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
  });
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color(1.15, 1.15, 1.15) }),
  );
  pane.position.set(-0.5, 3.75, BACK + 0.03);
  inside.add(pane);
  for (const [w, h, x, y] of [
    [2.2, 0.16, 0, 1.0],
    [2.2, 0.16, 0, -1.0],
    [0.16, 2.1, 1.0, 0],
    [0.16, 2.1, -1.0, 0],
    [0.09, 1.9, 0, 0],
    [1.9, 0.09, 0, 0],
  ])
    plate(w, h, 0.1, shell, -0.5 + x, 3.75 + y, BACK + 0.06);
  // The rug under the cat.
  const rug = mesh(
    new THREE.CylinderGeometry(1.25, 1.25, 0.03, 72),
    std('#d8433a', { roughness: 1 }),
  );
  const ring = mesh(
    new THREE.CylinderGeometry(1.0, 1.0, 0.032, 72),
    std('#fff1dc', { roughness: 1 }),
  );
  const dot = mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 0.034, 72),
    std('#2f9aa0', { roughness: 1 }),
  );
  for (const o of [rug, ring, dot]) {
    o.position.set(CAT[0], 0.016, CAT[2]);
    inside.add(o);
  }
}

// ---- The things: every part is drawn where it bumps.
const LOOK = {
  beach: (r) => {
    const g = new THREE.SphereGeometry(r, 72, 48);
    const at = g.attributes.position;
    const c = [];
    const colors = ['#e2382c', '#fff6e8', '#2f7fd6', '#fff6e8', '#ffc61a', '#fff6e8'].map(
      (x) => new THREE.Color(x),
    );
    for (let i = 0; i < at.count; i++) {
      const a = Math.atan2(at.getZ(i), at.getX(i)) / (Math.PI * 2) + 0.5;
      const cap = Math.abs(at.getY(i)) > r * 0.93;
      (cap ? colors[1] : colors[Math.floor(a * 5.999)]).toArray(c, i * 3);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return new THREE.Mesh(g, std('#fff', { vertexColors: true, roughness: 0.25, clearcoat: 0.8 }));
  },
};
function part({ kind, size: [a, b, c], at, color = '#fff', look, sign }) {
  let o;
  if (look === 'beach') o = LOOK.beach(a);
  else if (look === 'block') {
    const map = paint(256, 256, (g) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#fff6e4';
      g.fillRect(30, 30, 196, 196);
      g.fillStyle = color;
      g.font = '900 190px "Arial Black", Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(sign, 128, 140);
    });
    o = new THREE.Mesh(
      new RoundedBoxGeometry(a, b, c, 5, 0.05),
      std('#fff', { map, roughness: 0.45 }),
    );
    // Every side shows the whole letter.
    const { position: p, normal: n, uv } = o.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) / a, p.getY(i) / b, p.getZ(i) / c];
      const [nx, ny, nz] = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
      if (nz >= nx && nz >= ny) uv.setXY(i, 0.5 + x * Math.sign(n.getZ(i)), 0.5 + y);
      else if (nx >= ny) uv.setXY(i, 0.5 - z * Math.sign(n.getX(i)), 0.5 + y);
      else uv.setXY(i, 0.5 + x, 0.5 - z * Math.sign(n.getY(i)));
    }
  } else if (look === 'glass')
    o = new THREE.Mesh(
      new THREE.SphereGeometry(a, 28, 20),
      std(color, {
        roughness: 0.04,
        clearcoat: 1,
        emissive: color,
        emissiveIntensity: 0.22,
        envMapIntensity: 1.7,
      }),
    );
  else if (look === 'book') {
    o = new THREE.Group();
    o.add(
      mesh(new RoundedBoxGeometry(a, 0.03, c, 3, 0.012).translate(0, b / 2 - 0.015, 0), std(color)),
      mesh(new RoundedBoxGeometry(a, 0.03, c, 3, 0.012).translate(0, 0.015 - b / 2, 0), std(color)),
      mesh(new RoundedBoxGeometry(0.03, b, c, 3, 0.012).translate(0.015 - a / 2, 0, 0), std(color)),
      mesh(
        new THREE.BoxGeometry(a - 0.07, b - 0.05, c - 0.07).translate(-0.005, 0, 0),
        std('#fff4dc', { roughness: 0.95 }),
      ),
    );
  } else if (look === 'keys') {
    const map = paint(1024, 256, (g) => {
      g.fillStyle = '#fffaf0';
      g.fillRect(0, 0, 1024, 256);
      for (let i = 0; i < 21; i++) {
        g.fillStyle = '#b9b0a2';
        g.fillRect((i * 1024) / 21, 0, 3, 256);
        if ([0, 1, 3, 4, 5].includes(i % 7)) {
          g.fillStyle = '#17181d';
          g.fillRect(((i + 0.68) * 1024) / 21, 0, 31, 150);
        }
      }
    });
    o = new THREE.Mesh(
      new THREE.BoxGeometry(a, b, c),
      [0, 0, 1, 0, 0, 0].map((t) => std('#fffaf0', t ? { map, roughness: 0.25 } : {})),
    );
  } else if (look === 'leaves') {
    o = new THREE.Group();
    const leaf = new THREE.SphereGeometry(a * 0.42, 12, 8).scale(1, 0.4, 0.62);
    const m = std(color, { roughness: 0.6 });
    const n = 46;
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const d = v(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r);
      const l = mesh(leaf, m);
      l.position.copy(d).multiplyScalar(a * 0.68);
      l.quaternion.setFromUnitVectors(
        v(1, 0, 0),
        d
          .clone()
          .add(v(0, 0.5, 0))
          .normalize(),
      );
      o.add(l);
    }
    o.add(mesh(new THREE.SphereGeometry(a * 0.7, 20, 14), m));
  } else if (look === 'pot') {
    o = new THREE.Group();
    o.add(
      mesh(
        new THREE.CylinderGeometry(a * 0.94, a * 0.74, b * 0.8, 40).translate(0, -b * 0.1, 0),
        std(color),
      ),
      mesh(new THREE.CylinderGeometry(a, a, b * 0.24, 40).translate(0, b * 0.38, 0), std(color)),
      mesh(
        new THREE.CylinderGeometry(a * 0.86, a * 0.86, 0.02, 32).translate(0, b / 2, 0),
        std('#5b3a22', { roughness: 1 }),
      ),
    );
  } else if (look === 'shade') {
    o = new THREE.Mesh(
      new THREE.CylinderGeometry(a * 0.62, a, b, 48, 1, true),
      std(color, {
        side: THREE.DoubleSide,
        emissive: '#ffb84a',
        emissiveIntensity: 0.75,
        roughness: 0.9,
      }),
    );
  } else if (kind === 'ball') o = new THREE.Mesh(new THREE.SphereGeometry(a, 40, 28), std(color));
  else if (kind === 'pipe') o = new THREE.Mesh(new THREE.CylinderGeometry(a, a, b, 36), std(color));
  else {
    const soft = look === 'cushion' ? 0.14 : look === 'cloth' ? 0.13 : Math.min(a, b, c) * 0.28;
    const more = {
      cloth: { roughness: 1, sheen: 1, sheenColor: '#d9c8ff', sheenRoughness: 0.4 },
      cushion: { roughness: 1, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.5 },
      lacquer: { roughness: 0.12, clearcoat: 1, envMapIntensity: 1.5 },
    }[look];
    o = new THREE.Mesh(
      new RoundedBoxGeometry(a, b, c, 6, Math.min(soft, Math.min(a, b, c) * 0.45)),
      std(color, more),
    );
  }
  o.traverse((m) => {
    if (m.isMesh) m.castShadow = m.receiveShadow = true;
  });
  o.position.set(...at);
  return o;
}
const bodies = THINGS.map((thing) => {
  const g = new THREE.Group();
  if (thing.look === 'duck') {
    const d = duck();
    d.scale.multiplyScalar(0.75);
    g.add(d);
  } else for (const p of thing.parts) g.add(part(p));
  inside.add(g);
  return g;
});
// Pictures on nails.
const ART = {
  fish: (g) => {
    g.fillStyle = '#8fd8e8';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#ff7a3c';
    g.beginPath();
    g.ellipse(118, 130, 66, 40, 0, 0, 7);
    g.moveTo(170, 130);
    g.lineTo(224, 92);
    g.lineTo(224, 168);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(84, 120, 11, 0, 7);
    g.fill();
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(82, 120, 5, 0, 7);
    g.fill();
  },
  cat: (g) => {
    g.fillStyle = '#f5b8c8';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#e8862e';
    g.beginPath();
    g.arc(128, 146, 70, 0, 7);
    g.moveTo(66, 120);
    g.lineTo(74, 46);
    g.lineTo(122, 84);
    g.moveTo(190, 120);
    g.lineTo(182, 46);
    g.lineTo(134, 84);
    g.fill();
    g.fillStyle = '#1b1b1b';
    for (const x of [102, 154]) {
      g.beginPath();
      g.arc(x, 138, 9, 0, 7);
      g.fill();
    }
    g.fillRect(108, 178, 40, 6);
  },
  sun: (g) => {
    g.fillStyle = '#bfe3a8';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#7fd0f5';
    g.fillRect(0, 0, 256, 150);
    g.fillStyle = '#ffd12e';
    g.beginPath();
    g.arc(128, 92, 44, 0, 7);
    g.fill();
  },
};
const frames = FRAMES.map(([, , , w, h, art], i) => {
  const g = new THREE.Group();
  g.add(
    mesh(
      new RoundedBoxGeometry(w, h, 0.08, 4, 0.03),
      std(['#c98546', '#8a4b22', '#c98546'][i], { roughness: 0.4 }),
    ),
    new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.26, h - 0.26).translate(0, 0, 0.045),
      std('#fff', { map: paint(256, 256, ART[art]) }),
    ),
  );
  inside.add(g);
  return g;
});
const pendant = new THREE.Group();
pendant.add(
  new THREE.Mesh(
    new THREE.SphereGeometry(PENDANT.r, 48, 32),
    std('#fff3d6', { emissive: '#ffcf80', emissiveIntensity: 0.9, roughness: 0.6 }),
  ),
  mesh(
    new THREE.CylinderGeometry(0.025, 0.025, PENDANT.cord - PENDANT.r, 12).translate(
      0,
      (PENDANT.cord + PENDANT.r) / 2,
      0,
    ),
    std('#4a4a52'),
  ),
);
inside.add(pendant);

const cat = sleeper(COATS[0]);
const seat = new THREE.Group();
seat.scale.setScalar(TALL);
seat.add(cat.all);
inside.add(seat);

// ---- Where everything is at a moment of the physics.
const movers = [...bodies, ...frames, pendant];
const [q0, q1] = [new THREE.Quaternion(), new THREE.Quaternion()];
function put(m) {
  const x = clamp(m * 60, 0, show.total - 1);
  const i = Math.min(show.total - 2, Math.floor(x));
  const k = x - i;
  movers.forEach((o, n) => {
    const a = (n * show.total + i) * 7;
    const b = a + 7;
    o.position.set(
      lerp(data[a], data[b], k),
      lerp(data[a + 1], data[b + 1], k),
      lerp(data[a + 2], data[b + 2], k),
    );
    q0.fromArray(data, a + 3);
    q1.fromArray(data, b + 3);
    o.quaternion.copy(q0).slerp(q1, k);
  });
}
const ballAt = THINGS.findIndex((t) => t.id === 'ball');

// ---- The camera: [time, 0 the cat … 1 the middle of the room, width of the picture].
const SHOTS = [
  [0, 0.16, 5.7],
  [0.9, 0.3, 7.0],
  [2.6, 0.75, 9.9],
  [4.3, 0.85, 10.6],
  [5.2, 0.5, 8.8],
  [6.4, 0.55, 9.2],
  [8.4, 1, 11.6],
  [STOP - 1.7, 1, 11.6],
  [NUDGE - 0.15, 0.1, 6.6],
  // The sofa leans on her, and then only her face.
  [NUDGE + 0.35, 0.08, 6.0],
  [NUDGE + 0.8, 0, 3.7],
  [REST, 0, 3.4],
  [REST + 0.75, 0.8, 10.8],
  [SECONDS - 0.75, 0.7, 10.2],
  [SECONDS, 0.16, 5.7],
];
function shot(t) {
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1][0]) i++;
  const [a, b] = [SHOTS[i], SHOTS[i + 1]];
  const k = smooth(a[0], b[0], t);
  return [lerp(a[1], b[1], k), a[2] * (b[2] / a[2]) ** k];
}
/** How far the picture of the room is turned. On the way back it stands still and only the things fly. */
function turned(t) {
  if (t <= REST) return angle(t);
  return angle(0) * smooth(REST + 0.2, SECONDS, t);
}
const FOV = 26;
function place(t) {
  const m = moment(t);
  put(m);
  const a = -turned(t) * RAD;
  room.rotation.z = a;
  seat.position.set(CAT[0] + slide(m), CAT[1], CAT[2]);
  // She looks after the ball, and tries to keep her head level as long as she can.
  const b = bodies[ballAt].position;
  const calm = 1 - smooth(9.5, 11.5, t) * (1 - smooth(STOP - 0.6, STOP, t));
  const angry = smooth(NUDGE + 0.5, NUDGE + 0.75, t) * (1 - smooth(REST + 0.5, REST + 1, t));
  const watch = clamp((b.x - CAT[0]) / 4, -1, 1) * 0.55 * calm * (1 - angry);
  const tip = clamp((b.y - 1.6) / 6, -0.2, 1) * 0.35 * calm * (1 - angry);
  const level = Math.sin(turned(t) * RAD) * 0.3 * calm * (1 - angry);
  // The sofa knocks her head aside, and there it stays: upright her ear would be inside the sofa.
  const knocked =
    smooth(NUDGE - 0.05, NUDGE + 0.04, t) * (1 - smooth(REST + 0.1, REST + 0.4, t)) * 0.17;
  cat.neck.rotation.set(0.04 - tip + 0.1 * angry, watch, level - knocked);
  // Bored; at the push wide awake; then the look.
  const shock = smooth(NUDGE, NUDGE + 0.08, t) * (1 - angry);
  const blink = (at) => Math.max(0, 1 - Math.abs(t - at) / 0.13);
  const shut = Math.max(blink(3.4), blink(7.75), blink(REST + 0.02));
  cat.look(Math.max(lerp(lerp(0.3, 0.02, shock), 0.46, angry), shut));
  const bump = t - NUDGE;
  const jelly = bump > 0 ? Math.sin(bump * 20) * Math.exp(-bump * 5) * 0.04 : 0;
  cat.all.scale.set(1 + jelly, 1 - jelly, 1 + jelly);

  const [mid, wide] = shot(t);
  const at = v(CAT[0] + 0.55 * clamp((wide - 3.7) / 2), 1.3 - HALF, 0)
    .applyAxisAngle(v(0, 0, 1), a)
    .multiplyScalar(1 - mid);
  const far = (wide * H) / W / 2 / Math.tan((FOV / 2) * RAD);
  // The big words need their place above.
  const up = wide * lerp(0.22, 0.12, mid);
  const look = v(at.x, at.y + up, 0);
  return {
    from: v(at.x * 0.8, look.y + wide * 0.05, far + FRONT * 0.5),
    look,
    focus: v(look.x, look.y, CAT[2] + 0.4),
    open: 0.05 + 0.1 * (1 - mid),
    fov: FOV,
  };
}

const render = lens({
  renderer,
  scene,
  W,
  H,
  SECONDS,
  SAMPLES: 16,
  lights,
  place,
  near: 1,
  far: 120,
  soft: 0.05,
});
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.append(canvas);
const pen = canvas.getContext('2d');
function words(text, y, size, fill) {
  pen.font = `900 ${size}px "Arial Black", Arial`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  pen.lineWidth = size * 0.2;
  pen.strokeStyle = '#16163a';
  pen.strokeText(text, W / 2, y);
  pen.fillStyle = fill;
  pen.fillText(text, W / 2, y);
}
function picture(t) {
  const t0 = render(t);
  pen.globalAlpha = 1;
  pen.drawImage(renderer.domElement, 0, 0);
  const m = moment(t0);
  words(`${Math.round(angle(m)).toLocaleString('en-US')}°`, 262, 150, '#ffffff');
  const moved = m > NUDGE + 0.1;
  const pop = moved && t0 < REST ? 1 + 0.2 * Math.exp(-(t0 - NUDGE - 0.1) * 7) : 1;
  words(
    `CAT MOVED: ${moved ? 1 : 0} CM`,
    moved ? 402 : 392,
    (moved ? 88 : 66) * pop,
    moved ? '#ff5a4a' : '#ffd21f',
  );
}
window.seconds = SECONDS;
window.piece = 240;
window.still = (t) => {
  picture(t);
  return canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
};
window.thumbnail = () => window.still(0.2);
recorder(canvas, picture);
/** How deep things are inside the cat one sees: her real skin with ears, neck and jelly, not the balls the physics uses. */
window.measure = () => {
  const skins = [];
  cat.all.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.color) skins.push(o);
  });
  const found = {};
  const [p, q, back] = [v(), v(), new THREE.Matrix4()];
  for (let t = 0; t <= REST; t += 0.05) {
    place(t);
    room.updateMatrixWorld(true);
    const skin = [];
    skins.forEach((o, n) => {
      const pos = o.geometry.attributes.position;
      const step = Math.max(1, Math.floor(pos.count / 400));
      for (let i = 0; i < pos.count; i += step)
        skin.push([p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone(), n]);
    });
    THINGS.forEach((thing, n) => {
      back.copy(bodies[n].matrixWorld).invert();
      for (const [at, k] of skin) {
        q.copy(at).applyMatrix4(back);
        for (const part of thing.parts) {
          const [x, y, z] = [q.x - part.at[0], q.y - part.at[1], q.z - part.at[2]];
          const [a, b, c] = part.size;
          const deep =
            part.kind === 'ball'
              ? a - Math.hypot(x, y, z)
              : part.kind === 'pipe'
                ? Math.min(a - Math.hypot(x, z), b / 2 - Math.abs(y))
                : Math.min(a / 2 - Math.abs(x), b / 2 - Math.abs(y), c / 2 - Math.abs(z));
          if (deep <= 0.03) continue;
          found[thing.id] ??= { deep: 0, times: [] };
          const e = found[thing.id];
          if (deep > e.deep)
            Object.assign(e, { deep: +deep.toFixed(3), t: +t.toFixed(2), skin: k });
          if (e.times.at(-1) !== +t.toFixed(2)) e.times.push(+t.toFixed(2));
        }
      }
    });
  }
  return Object.entries(found)
    .sort((a, b) => b[1].deep - a[1].deep)
    .map(
      ([id, e]) =>
        `${id} ${e.deep} at ${e.t} s in part ${e.skin}, ${e.times.length} pictures from ${e.times[0]} to ${e.times.at(-1)}`,
    );
};
window.ready = true;
