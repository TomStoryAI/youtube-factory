/** The cow with all of herself: head, spots, udder, bell and four short legs. Stands on y = 0, looks along +z, about two high. */
import * as THREE from 'three';
import { clay, limb, lump } from '/kit/clay.js';
import { at, group, mesh, pipe, std, TAU } from '/kit/solids.js';
import { clampy, coat, pair, vinyl } from './heads.js';

const [WHITE, BLACK, PINK] = ['#fbf7f0', '#2a2628', '#f2a7a0'];
const spots = (from) => (p, c) => {
  const s =
    Math.sin(p.x * 4.6 + 1.1 + from) * Math.sin(p.y * 4.4 + 0.6) +
    0.45 * Math.sin(p.z * 5.5 + from);
  if (p.y > 0.12 || p.z < 0) c.lerp(new THREE.Color(BLACK), clampy((s - 0.32) * 12));
};

function head() {
  const o = group(
    coat(
      [
        lump([0, 0.24, 0], [0.33, 0.36, 0.32], WHITE),
        lump([0, -0.08, 0.2], [0.28, 0.21, 0.27], PINK, { melt: 0.16 }),
        // A tuft, because she thinks it suits her.
        lump([0, 0.6, 0.06], [0.16, 0.1, 0.15], BLACK),
        lump([-0.1, -0.03, 0.46], [0.035, 0.045, 0.05], '#8a4a4a', { cut: true, melt: 0.02 }),
        lump([0.1, -0.03, 0.46], [0.035, 0.045, 0.05], '#8a4a4a', { cut: true, melt: 0.02 }),
      ],
      { paint: spots(0) },
      { long: 0.016, dense: 150 },
    ),
    mesh(
      clay(
        [-1, 1].flatMap((k) => [
          limb([k * 0.18, 0.54, -0.03], [k * 0.29, 0.66, -0.01], 0.055, 0.045, '#f0dfb8'),
          limb([k * 0.29, 0.66, -0.01], [k * 0.27, 0.78, 0.02], 0.045, 0.014, '#f0dfb8'),
        ]),
        { step: 0.016, melt: 0.03 },
      ),
      vinyl(),
    ),
  );
  const ears = [-1, 1].map((k) =>
    at(
      coat(
        [
          limb([0, 0, 0], [k * 0.25, -0.03, 0.02], 0.055, 0.09, BLACK),
          lump([k * 0.31, -0.05, 0.02], [0.08, 0.07, 0.05], BLACK),
        ],
        {},
        { long: 0.018 },
      ),
      k * 0.3,
      0.43,
      -0.03,
    ),
  );
  o.add(...ears);
  const eyes = pair(o, 0.085, [0.17, 0.27, 0.275], '#d8cfc4', '#3a2418', { out: 0.22 });
  return { o, eyes, ears };
}

export function wholeCow() {
  const holder = new THREE.Group();
  const trunk = group(
    coat(
      [
        lump([0, 0.8, -0.3], [0.43, 0.38, 0.62], WHITE),
        limb([0, 0.92, 0.12], [0, 1.2, 0.38], 0.25, 0.2, WHITE, { melt: 0.2 }),
      ],
      { paint: spots(1.7) },
      { long: 0.02, dense: 140 },
    ),
    mesh(
      clay(
        [
          lump([0, 0.42, -0.52], [0.2, 0.14, 0.2], PINK),
          ...[-1, 1].flatMap((x) =>
            [-1, 1].map((z) =>
              limb(
                [x * 0.08, 0.34, -0.52 + z * 0.08],
                [x * 0.09, 0.25, -0.52 + z * 0.09],
                0.035,
                0.026,
                PINK,
              ),
            ),
          ),
        ],
        { step: 0.018, melt: 0.05 },
      ),
      vinyl(),
    ),
  );
  const { o: skull, eyes, ears } = head();
  const neck = at(group(skull), 0, 1.3, 0.5);
  // The bell hangs under her chin.
  const bell = at(
    group(
      mesh(pipe(0.045, 0.095, 0.14, 0, -0.1, 0), std('#e8b84a', { metalness: 1, roughness: 0.25 })),
    ),
    0,
    0.95,
    0.44,
  );
  const band = mesh(
    new THREE.TorusGeometry(0.255, 0.026, 12, 48).rotateX(1.0).translate(0, 1.03, 0.27),
    std('#c43c32'),
  );
  const legs = [
    [-0.24, 0.05],
    [0.24, 0.05],
    [-0.24, -0.68],
    [0.24, -0.68],
  ].map(([x, z], i) => {
    const leg = at(
      group(
        coat(
          [limb([0, 0, 0], [0, -0.38, 0], 0.15, 0.115, i % 3 ? WHITE : BLACK)],
          {},
          { long: 0.016, dense: 140 },
        ),
        mesh(pipe(0.115, 0.13, 0.12, 0, -0.46, 0.01), std('#3a3032', { roughness: 0.4 })),
      ),
      x,
      0.52,
      z,
    );
    return leg;
  });
  const tail = at(
    group(
      mesh(
        clay(
          [
            limb([0, 0, 0], [0, -0.12, -0.14], 0.035, 0.03, WHITE),
            limb([0, -0.12, -0.14], [0, -0.42, -0.18], 0.03, 0.025, WHITE),
            lump([0, -0.5, -0.18], [0.06, 0.11, 0.06], BLACK),
          ],
          { step: 0.016, melt: 0.04 },
        ),
        vinyl(),
      ),
    ),
    0,
    1.0,
    -0.86,
  );
  holder.add(trunk, neck, bell, band, tail, ...legs);
  /** stride: place in her step, 0 to 1; run: 0 stands, 1 gallops; look, lid: eyes; nod: head down; turn: head to the side; chew: she always has something. */
  function pose({ stride = 0, run = 0, look = [0, 0], lid = 0.35, nod = 0, turn = 0, chew = 0 }) {
    const w = stride * TAU;
    const hop = 0.05 * run * Math.abs(Math.sin(w));
    trunk.position.y = band.position.y = hop;
    neck.position.set(0.02 * Math.sin(chew * TAU), 1.3 + hop * 1.4, 0.5);
    neck.rotation.set(nod, turn, 0.05 * Math.sin(chew * TAU), 'YXZ');
    bell.position.y = 0.95 + hop;
    bell.rotation.set(0.5 * run * Math.cos(w), 0, 0.5 * run * Math.sin(w));
    tail.position.y = 1.0 + hop;
    tail.rotation.set(-0.5 * run, 0, 0.45 * Math.sin(w * 0.5 + chew * 3));
    legs.forEach((leg, i) => {
      leg.rotation.x = -0.75 * run * Math.sin(w + [0, Math.PI, Math.PI, 0][i]);
      leg.position.y = 0.52 + hop * 0.6;
    });
    ears.forEach((e, i) => {
      e.rotation.z = (i ? -1 : 1) * 0.35 * run * Math.abs(Math.cos(w));
    });
    eyes({ lid, look });
  }
  pose({});
  return { holder, pose };
}
