// Which bodies of a film touch each other, and when. Bodies are balls [x, y, z, radius] that a film returns for each moment.
import * as THREE from 'three';

/** Pictures on canvases are not needed for measuring. */
export function withoutBrowser() {
  const ink = new Proxy({}, { get: () => () => ({ width: 100 }), set: () => true });
  globalThis.document ??= { createElement: () => ({ getContext: () => ink }) };
}

export function hits(film, seconds, { perSecond = 60, allowed = () => false } = {}) {
  withoutBrowser();
  const pose = film(new THREE.Scene(), new THREE.PerspectiveCamera(50, 9 / 16, 0.1, 600));
  const found = new Map();
  for (let i = 0; i < seconds * perSecond; i++) {
    const t = i / perSecond;
    const bodies = Object.entries(pose(t));
    bodies.forEach(([a, first], n) => {
      for (const [b, second] of bodies.slice(n + 1)) {
        if (allowed(a, b, t)) continue;
        let deep = 0;
        for (const p of first)
          for (const q of second)
            deep = Math.max(deep, p[3] + q[3] - Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
        if (deep <= 0.03) continue;
        const pair = `${a} x ${b}`;
        const old = found.get(pair) ?? { from: t, deep: 0 };
        found.set(pair, { from: old.from, to: t, deep: Math.max(old.deep, deep) });
      }
    });
  }
  return [...found].map(
    ([pair, { from, to, deep }]) =>
      `${pair}: ${from.toFixed(2)}-${to.toFixed(2)} s, ${deep.toFixed(2)} m`,
  );
}
