/** Where she tries to sleep: a stadium as round as a cat bed, and the highest house of the town. */
import * as THREE from 'three';
import { facade } from '/domino/city.js';
import { ball, box, group, mesh, one, paint, pipe, std, TAU } from '/kit/solids.js';
import { hash } from '/kit/studio.js';
import { SCALE, TOWER } from './model.mjs';

/** Inside just as big as she is when she lies. */
export function stadium() {
  const crowd = paint(2048, 256, (g) => {
    g.fillStyle = '#5b6b86';
    g.fillRect(0, 0, 2048, 256);
    const shirts = ['#f2f2ee', '#e2483d', '#f5c542', '#3f8fd2', '#efe3cf', '#2e3550', '#f08a4b'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 170; x++) {
        if (hash(x, y) < 0.13 || x % 17 === 0) continue;
        g.fillStyle = shirts[Math.floor(hash(x + 3, y + 9) * shirts.length)];
        g.beginPath();
        g.arc(x * 12.05 + 6, y * 16 + 10, 4.3, 0, TAU);
        g.fill();
      }
  });
  crowd.wrapS = THREE.RepeatWrapping;
  crowd.repeat.set(1, 1);
  const steps = 9;
  const line = [];
  for (let i = 0; i <= steps; i++) {
    const [r, y] = [9.9 + i * 0.5, 0.5 + i * 0.44];
    line.push(new THREE.Vector2(r, y), new THREE.Vector2(r + 0.5, y));
  }
  const stands = mesh(
    new THREE.LatheGeometry(line, 120),
    std('#ffffff', { map: crowd, roughness: 0.9, side: THREE.DoubleSide }),
  );
  const shell = mesh(
    new THREE.LatheGeometry(
      [
        [14.9, 4.46],
        [15.35, 4.9],
        [15.7, 4.6],
        [15.5, 0],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      120,
    ),
    std('#f3ede2', { roughness: 0.6, side: THREE.DoubleSide }),
  );
  const ribs = mesh(
    one(
      Array.from({ length: 56 }, (_, i) =>
        box(0.16, 4.7, 0.5, 0.05, 0, 2.35, 15.6).rotateY((i / 56) * TAU),
      ),
    ),
    std('#d8cfc0', { roughness: 0.7 }),
  );
  const lawn = paint(1024, 1024, (g) => {
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? '#4f8f3a' : '#5da345';
      g.fillRect(i * 86, 0, 86, 1024);
    }
    g.strokeStyle = '#f4f7ee';
    g.lineWidth = 7;
    g.strokeRect(150, 250, 724, 524);
    g.beginPath();
    g.moveTo(512, 250);
    g.lineTo(512, 774);
    g.moveTo(602, 512);
    g.arc(512, 512, 90, 0, TAU);
    g.stroke();
  });
  const pitch = mesh(
    new THREE.CircleGeometry(10, 96).rotateX(-Math.PI / 2).translate(0, 0.12, 0),
    std('#ffffff', { map: lawn, roughness: 1 }),
  );
  const bulbs = new THREE.MeshBasicMaterial({ color: '#8a8f9c' });
  const masts = [0.65, 2.5, 3.8, 5.65].map((a) => {
    const lampsOn = [];
    for (let x = 0; x < 5; x++)
      for (let y = 0; y < 3; y++)
        lampsOn.push(ball(0.24, (x - 2) * 0.62, y * 0.6, 0.12, 1, 1, 0.5, 14));
    const head = group(
      mesh(box(3.4, 2.1, 0.24, 0.06, 0, 0.6, 0), std('#3b4250', { metalness: 0.5 })),
      new THREE.Mesh(one(lampsOn), bulbs),
    );
    head.position.y = 15.5;
    head.rotation.x = 0.35;
    const mast = group(
      mesh(pipe(0.16, 0.32, 15.6, 0, 7.8, 0), std('#c9ced6', { metalness: 0.4 })),
      head,
    );
    mast.position.set(Math.cos(a) * 16.6, 0, Math.sin(a) * 16.6);
    mast.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
    return mast;
  });
  const o = group(stands, shell, ribs, pitch, ...masts);
  return Object.assign(o, {
    /** on: 0 dark, 1 full light. */
    light(on) {
      bulbs.color.set('#6d7280').lerp(new THREE.Color(9, 8.4, 7), on);
    },
  });
}

/** Built in metres like the town, so that its windows are as big as everybody else's. */
export function tower() {
  const k = 1 / SCALE;
  const [w, h] = [TOWER.wide * k, TOWER.high * k];
  const part = (a, b, y) => new THREE.BoxGeometry(a, b, a).translate(0, y + b / 2, 0);
  const body = mesh(part(w * 0.9, h, 0), facade('#9fb4c9'));
  const trim = mesh(
    one([
      part(w, 5, h - 5),
      part(w * 0.95, 3, h * 0.66),
      part(w * 0.95, 3, h * 0.33),
      ...[-1, 1].flatMap((x) =>
        [-1, 1].map((z) =>
          new THREE.BoxGeometry(5, h, 5).translate(x * w * 0.45, h / 2, z * w * 0.45),
        ),
      ),
    ]),
    std('#efe6d6', { roughness: 0.5 }),
  );
  const o = group(body, trim);
  o.scale.setScalar(SCALE);
  return group(o);
}
