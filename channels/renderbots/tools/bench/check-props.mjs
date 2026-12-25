// Checks a props.glb against props.md: every part is there and closed, every prop fills its box.
import { isClosed, measure } from './check-glb.mjs';

const TOLERANCE = 0.05;
export const PROPS = {
  dentist: {
    box: [-0.45, -1, 0, 0.45, 1, 1.5],
    parts: ['base', 'column', 'seat', 'back', 'headrest', 'legrest', 'arm_left', 'arm_right'],
  },
  drill: { box: [1.9, -0.1, 0, 2.1, 0.1, 0.9], parts: ['handle', 'neck', 'bit'] },
  chair: { box: [3.7, -0.3, 0, 4.3, 0.3, 0.95], parts: ['seat', 'back', 'legs'] },
  door: { box: [5.45, -0.12, 0, 6.55, 0.12, 2.2], parts: ['frame', 'leaf', 'knob'] },
  pie: { box: [7.7, -0.3, 0, 8.3, 0.3, 0.28], parts: ['dish', 'filling', 'lattice', 'crust'] },
  stand: { box: [9.65, -0.35, 0, 10.35, 0.35, 0.45], parts: ['foot', 'plate'] },
};
export const TOTAL = Object.values(PROPS).reduce((n, p) => n + p.parts.length * 2 + 1, 0);

export function checkProps(parts) {
  const failed = [];
  let pass = 0;
  const check = (ok, message) => {
    if (ok) pass++;
    else failed.push(message);
  };
  const known = new Set();
  for (const [prop, want] of Object.entries(PROPS)) {
    const all = [];
    for (const part of want.parts) {
      const name = `${prop}_${part}`;
      known.add(name);
      check(Boolean(parts[name]), `${name}: missing`);
      check(Boolean(parts[name]) && isClosed(parts[name]), `${name}: not closed`);
      for (const triangle of parts[name] ?? []) all.push(triangle);
    }
    const { min, max } = measure(all);
    const off = Math.max(...[...min, ...max].map((v, i) => Math.abs(v - want.box[i])));
    check(off <= TOLERANCE + 1e-4, `${prop}: size or place off by ${off.toFixed(3)}`);
  }
  return { pass, total: TOTAL, failed, extra: Object.keys(parts).filter((n) => !known.has(n)) };
}
