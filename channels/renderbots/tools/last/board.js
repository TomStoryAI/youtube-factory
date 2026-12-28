/** The board with its five lanes, the glowing balls, the sign and the room behind. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { hash } from '/domino/city.js';
import { BALLS, BOWL, dish, HALF, HILL, HONEY, hill, L, PEGS, R, TUNNEL, wedge } from './model.mjs';

const std = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, ...more });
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
  t.anisotropy = 12;
  return t;
};
const GOLD = std('#e0a63a', { metalness: 1, roughness: 0.26 });
const round = (w, h, d, r, x, y, z) => new RoundedBoxGeometry(w, h, d, 4, r).translate(x, y, z);

/** A strip along the way whose top follows `high(s)`. */
function strip(x, wide, from, to, high, material) {
  const shape = new THREE.Shape();
  shape.moveTo(L - from, 0);
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const s = from + ((to - from) * i) / n;
    shape.lineTo(L - s, Math.max(0.0015, high(s)));
  }
  shape.lineTo(L - to, 0);
  // Drawn in (z, y), pushed out along x.
  const g = new THREE.ExtrudeGeometry(shape, { depth: wide, bevelEnabled: false });
  g.rotateY(-Math.PI / 2).translate(x + wide / 2, 0, 0);
  return mesh(g, material);
}

export function board() {
  const all = new THREE.Group();
  const back = L + 0.3;
  const top = paint(1024, 1400, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h);
    k.addColorStop(0, '#1b3a9a');
    k.addColorStop(1, '#12236b');
    g.fillStyle = k;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,214,120,${0.15 + 0.55 * hash(i, 3)})`;
      g.beginPath();
      g.arc(hash(i, 1) * w, hash(i, 2) * h, 1 + 3 * hash(i, 4) ** 3, 0, 7);
      g.fill();
    }
  });
  const base = mesh(
    new THREE.BoxGeometry(HALF * 2, 0.08, back).translate(0, -0.04, back / 2),
    std('#ffffff', {
      map: top,
      roughness: 0.5,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.35,
    }),
  );
  all.add(base);
  for (const x of [-1, 1])
    all.add(
      mesh(round(0.07, 0.2, back + 0.42, 0.03, x * (HALF + 0.03), 0, (back - 0.42) / 2), GOLD),
    );
  all.add(mesh(round(HALF * 2 + 0.13, 0.2, 0.07, 0.03, 0, 0, back + 0.03), GOLD));
  for (const x of [-0.603, -0.185, 0.185, 0.513])
    all.add(mesh(round(0.022, 0.05, L - 0.02, 0.01, x, 0.02, L / 2 + 0.02), GOLD));

  // Red: pegs. Gold: felt. Blue: a hill. Green: honey. Purple: a bowl and a tunnel.
  const peg = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 24).translate(0, 0.1, 0);
  const cap = new THREE.SphereGeometry(0.042, 24, 16).translate(0, 0.2, 0);
  for (const { s, side } of PEGS)
    for (const [g, m] of [
      [peg, std('#fff3e2', { roughness: 0.3 })],
      [cap, std('#ff4d5e', { roughness: 0.2, clearcoat: 1 })],
    ]) {
      const p = mesh(g, m);
      p.position.set(-0.39 + side * 0.09, 0, L - s);
      all.add(p);
    }
  const felt = paint(256, 1024, (g, w, h) => {
    g.fillStyle = '#a01232';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) {
      g.fillStyle = hash(i, 5) > 0.5 ? 'rgba(255,120,140,.16)' : 'rgba(50,0,12,.2)';
      g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2, 5);
    }
  });
  const carpet = mesh(
    new THREE.BoxGeometry(0.33, 0.004, L - 0.2).translate(0, 0.0025, L / 2 - 0.1),
    std('#ffffff', { map: felt, roughness: 1, sheen: 1, sheenColor: new THREE.Color('#ff8aa0') }),
  );
  all.add(carpet);
  all.add(
    strip(
      0.349,
      0.29,
      HILL.s - HILL.half,
      HILL.s + HILL.half,
      hill,
      std('#2f7fe0', { clearcoat: 1, roughness: 0.25 }),
    ),
  );
  const honey = std('#ff9d0a', {
    transparent: true,
    opacity: 0.86,
    roughness: 0.06,
    clearcoat: 1,
    emissive: '#7a3000',
    emissiveIntensity: 0.7,
  });
  const blob = new THREE.SphereGeometry(1, 64, 32);
  {
    const p = blob.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + 0.09 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5);
      p.setXYZ(i, Math.min(0.88, p.getX(i) * k), Math.max(0, p.getY(i)), p.getZ(i) * k);
    }
    blob.computeVertexNormals();
  }
  const pool = mesh(blob, honey);
  pool.scale.set(HONEY.wide, 0.045, HONEY.long);
  pool.position.set(HONEY.x, 0, L - HONEY.s);
  // What sticks to the ball.
  const coat = mesh(new THREE.SphereGeometry(1, 48, 32), honey);
  all.add(pool, coat);

  const profile = [];
  for (let i = 0; i <= 24; i++) {
    const r = 0.05 + ((BOWL.r - 0.05) * i) / 24;
    profile.push(new THREE.Vector2(r, dish(r) - 0.004));
  }
  profile.push(new THREE.Vector2(BOWL.r + 0.025, dish(BOWL.r) + 0.012));
  profile.push(new THREE.Vector2(BOWL.r + 0.03, 0));
  const bowl = mesh(
    new THREE.LatheGeometry(profile, 80),
    std('#b98cff', { roughness: 0.12, clearcoat: 1, side: THREE.DoubleSide }),
  );
  const hole = new THREE.Mesh(
    new THREE.CircleGeometry(0.056, 40).rotateX(-Math.PI / 2).translate(0, dish(0.05) - 0.003, 0),
    new THREE.MeshBasicMaterial({ color: '#05020c' }),
  );
  const whirl = new THREE.Group().add(bowl, hole);
  whirl.position.set(BOWL.x, 0, L - BOWL.s);
  all.add(whirl);
  all.add(
    strip(
      BOWL.x,
      0.25,
      0.32,
      BOWL.s - 0.29,
      (s) => Math.max(0.001, wedge(s) - 0.002),
      std('#7d4fd0', { clearcoat: 1, roughness: 0.25 }),
    ),
  );
  const arch = new THREE.Shape();
  arch.absarc(0, 0, 0.215, 0, Math.PI);
  arch.absarc(0, 0, 0.16, Math.PI, 0, true);
  const mid = L - (TUNNEL.from + TUNNEL.to) / 2;
  const long = TUNNEL.to - TUNNEL.from;
  const tube = mesh(
    new THREE.ExtrudeGeometry(arch, {
      depth: long,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      curveSegments: 40,
    }).translate(BOWL.x, 0, mid - long / 2),
    std('#7d4fd0', { clearcoat: 1, roughness: 0.25 }),
  );
  const dark = new THREE.Mesh(
    new THREE.CircleGeometry(0.17, 40, 0, Math.PI).translate(BOWL.x, 0, mid + long / 2 - 0.02),
    new THREE.MeshBasicMaterial({ color: '#0a0416' }),
  );
  all.add(tube, dark);

  // The slot at the end.
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(HALF * 2, 0.3, 0.34).translate(0, -0.17, -0.2),
    new THREE.MeshBasicMaterial({ color: '#03040c', side: THREE.BackSide }),
  );
  const lip = mesh(round(HALF * 2, 0.03, 0.03, 0.012, 0, -0.006, 0), GOLD);
  all.add(slot, lip);
  const bar = mesh(
    new THREE.CapsuleGeometry(0.028, HALF * 2 - 0.06, 8, 24).rotateZ(Math.PI / 2),
    std('#fff3e2', { roughness: 0.25, clearcoat: 1 }),
  );
  all.add(bar);
  return { all, coat, bar, slot };
}

/** Glowing glass with a swirl, so that one sees it roll. */
export function balls() {
  return BALLS.map(({ id, color }) => {
    const swirl = paint(1024, 512, (g, w, h) => {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      g.lineCap = 'round';
      for (let k = 0; k < 5; k++) {
        g.strokeStyle = k % 2 ? 'rgba(255,255,255,.95)' : 'rgba(20,10,40,.45)';
        g.lineWidth = k % 2 ? 34 : 22;
        g.beginPath();
        for (let y = -20; y <= h + 20; y += 8)
          g.lineTo(((k + 0.5) / 5) * w + Math.sin((y / h) * Math.PI * 2 + k) * 70, y);
        g.stroke();
      }
    });
    const skin = std('#ffffff', {
      map: swirl,
      emissive: '#ffffff',
      emissiveMap: swirl,
      emissiveIntensity: 0.62,
      roughness: 0.1,
      clearcoat: 1,
    });
    const body = mesh(new THREE.SphereGeometry(R, 64, 48), skin);
    body.receiveShadow = false;
    const lamp = new THREE.PointLight(color, 0.55, 2.2, 1.7);
    return { id, body, skin, lamp, color };
  });
}

const FONT = {
  0: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
};
/** 2027 out of light bulbs. */
export function sign() {
  const step = 0.062;
  const spots = [];
  [...'2027'].forEach((n, k) => {
    FONT[n].forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c === '1') spots.push([(x - 2 + (k - 1.5) * 6.4) * step, (6 - y) * step + 0.075]);
      });
    });
  });
  const all = new THREE.Group();
  const panel = mesh(
    round(1.78, 0.53, 0.07, 0.03, 0, 0.265, -0.05),
    std('#1a1030', { roughness: 0.35, clearcoat: 1 }),
  );
  const rim = mesh(round(1.84, 0.59, 0.05, 0.03, 0, 0.265, -0.065), GOLD);
  const light = new THREE.MeshBasicMaterial({ color: '#ffb52e' });
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.0255, 16, 12),
    light,
    spots.length,
  );
  const m = new THREE.Matrix4();
  for (const [i, [x, y]] of spots.entries()) bulbs.setMatrixAt(i, m.makeTranslation(x, y, 0));
  all.add(panel, rim, bulbs);
  return { all, light };
}

/** A window at night, long out of focus: the soft discs are painted. */
export function room() {
  const all = new THREE.Group();
  const night = paint(2048, 2048, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h);
    k.addColorStop(0, '#0a1030');
    k.addColorStop(0.55, '#2a1c58');
    k.addColorStop(0.75, '#5a2f5c');
    k.addColorStop(1, '#1a1024');
    g.fillStyle = k;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    const colours = ['255,176,70', '255,120,60', '120,170,255', '255,90,130', '255,220,150'];
    for (let i = 0; i < 230; i++) {
      const r = 18 + 40 * hash(i, 1);
      const x = hash(i, 2) * w;
      const y = h * (0.5 + 0.34 * hash(i, 3) ** 1.4 * (hash(i, 8) > 0.2 ? 1 : -0.6));
      const c = colours[Math.floor(hash(i, 4) * 5)];
      const s = g.createRadialGradient(x, y, 0, x, y, r);
      const p = 0.1 + 0.3 * hash(i, 5);
      s.addColorStop(0, `rgba(${c},${p})`);
      s.addColorStop(0.82, `rgba(${c},${p * 1.2})`);
      s.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = s;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    // A string of lights over the cat.
    for (let i = 0; i < 26; i++) {
      const x = ((i + 0.5) / 26) * w;
      const y = h * 0.3 + 90 * Math.sin((i / 26) * Math.PI * 3) ** 2;
      const s = g.createRadialGradient(x, y, 0, x, y, 46);
      s.addColorStop(0, 'rgba(255,205,120,.85)');
      s.addColorStop(0.75, 'rgba(255,180,90,.6)');
      s.addColorStop(1, 'rgba(255,160,70,0)');
      g.fillStyle = s;
      g.beginPath();
      g.arc(x, y, 46, 0, 7);
      g.fill();
    }
  });
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 13),
    new THREE.MeshBasicMaterial({ map: night }),
  );
  wall.position.set(0, 1.2, -7);
  const wood = paint(1024, 1024, (g, w, h) => {
    g.fillStyle = '#5b3320';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = hash(i, 3) > 0.5 ? 'rgba(30,12,4,.22)' : 'rgba(190,120,70,.12)';
      g.lineWidth = 1 + 3 * hash(i, 4);
      const y = hash(i, 1) * h;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + 26 * hash(i, 2), w * 0.7, y - 26 * hash(i, 5), w, y);
      g.stroke();
    }
  });
  const table = mesh(
    new THREE.BoxGeometry(9, 0.2, 9).translate(0, -0.1, 1.5),
    std('#ffffff', { map: wood, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  );
  all.add(wall, table);
  return all;
}
