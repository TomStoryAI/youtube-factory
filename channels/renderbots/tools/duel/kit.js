/** Small helpers both duels share. */
export const TAU = Math.PI * 2;
export const FPS = 60;
export const ease = (x) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};
/** Overshoots a little, for things that pop up. */
export const pop = (x) => {
  const k = Math.max(0, Math.min(1, x));
  return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
};
/** The same "random" number for the same place in the film. */
export const hash = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

export function writer(c, family) {
  const font = (size) => `900 ${size}px ${family}`;
  return function write(text, x, y, size, color, { width, edge, edgeWidth = 0.2, align } = {}) {
    c.font = font(size);
    const wide = c.measureText(text).width;
    const fits = width && wide > width ? (size * width) / wide : size;
    c.font = font(fits);
    c.textAlign = align ?? 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    if (edge) {
      c.lineWidth = fits * edgeWidth;
      c.strokeStyle = edge;
      c.strokeText(text, x, y);
    }
    c.fillStyle = color;
    c.fillText(text, x, y);
  };
}

/** The state between two pictures of the physics. */
export function frameAt(show, t) {
  return show.frames[Math.max(0, Math.min(show.frames.length - 1, Math.round(t * FPS)))];
}
