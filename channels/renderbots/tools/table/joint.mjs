/** The shape of the cat's front leg and where it bends. Points are Three.js vectors. */
export const near = (a, b, k) => {
  const u = Math.min(1, Math.max(0, (k - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Upper and lower leg, in the cat's own units. */
export const UPPER = 0.52;
export const LOWER = 0.56;

/** Half the thickness from the shoulder (0) to the paw (1). The round start disappears in the chest. */
export function thickness(s) {
  const round = s < 0.13 ? Math.sqrt(Math.max(0, 1 - ((0.13 - s) / 0.13) ** 2)) : 1;
  return round * (0.182 - 0.057 * near(0.12, 0.6, s) - 0.012 * near(0.6, 0.86, s));
}

/** Where the elbow is, so that both halves keep their length. A leg that has to reach further gets longer. */
export function elbow(shoulder, wrist, bend, length = 1) {
  const way = wrist.clone().sub(shoulder);
  const far = Math.max(1e-4, way.length());
  const along = way.divideScalar(far);
  const more = Math.max(length, far / (0.985 * (UPPER + LOWER)));
  const [a, b] = [UPPER * more, LOWER * more];
  const x = Math.min(a, Math.max(-a, (a * a - b * b + far * far) / (2 * far)));
  const out = bend.clone().addScaledVector(along, -bend.dot(along)).normalize();
  return shoulder
    .clone()
    .addScaledVector(along, x)
    .addScaledVector(out, Math.sqrt(Math.max(0, a * a - x * x)));
}
