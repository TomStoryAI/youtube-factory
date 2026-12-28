// The cat and the dog, drawn in a circle of 100 and looking at the viewer.
import { TAU } from './kit.js';

export const INK = '#120B33';
/** Fur, dark parts, pale parts. */
export const COATS = {
  orange: ['#FF9A3D', '#D9661A', '#FFE3C2'],
  grey: ['#9AA7BD', '#66738C', '#E6ECF5'],
  black: ['#3B3654', '#241F3A', '#8F87B8'],
  white: ['#FFF6EA', '#E2CDB4', '#FFFFFF'],
  dog: ['#F3E3CC', '#8A5A34', '#FFFFFF'],
};

/** face(1 for the dog, radius, 'win' for an open mouth, time for the ears, coat) */
export function facer(c) {
  return function face(kind, r, mood, t, coat) {
    // Drawn in a circle of 100, looking at the viewer.
    c.save();
    c.scale(r / 100, r / 100);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const [fur, dark, pale] = coat ?? COATS[kind ? 'dog' : 'orange'];
    c.strokeStyle = INK;
    c.lineWidth = 9;
    const shape = (color, draw, edge = true) => {
      c.beginPath();
      draw();
      c.fillStyle = color;
      c.fill();
      if (edge) c.stroke();
    };
    const flap = Math.sin(t * 14) * 0.14;
    for (const s of [-1, 1]) {
      if (kind) shape(dark, () => c.ellipse(s * 88, -18, 27, 62, s * (-0.38 + flap), 0, TAU));
      else {
        shape(fur, () => {
          c.moveTo(s * 92, -36);
          c.lineTo(s * 80, -134);
          c.lineTo(s * 18, -86);
          c.closePath();
        });
        shape(
          '#FFB3C1',
          () => {
            c.moveTo(s * 76, -62);
            c.lineTo(s * 70, -108);
            c.lineTo(s * 40, -80);
            c.closePath();
          },
          false,
        );
      }
    }
    shape(fur, () => c.arc(0, 0, 96, 0, TAU));
    if (kind) shape(dark, () => c.ellipse(36, -26, 34, 40, 0.3, 0, TAU), false);
    else
      for (const x of [-24, 0, 24])
        shape(dark, () => c.roundRect(x - 6, -90, 12, x ? 26 : 38, 6), false);
    shape(pale, () => c.ellipse(0, 38, kind ? 52 : 44, 34, 0, 0, TAU), false);
    for (const s of [-1, 1]) {
      shape('#fff', () => c.ellipse(s * 36, -14, 22, 27, 0, 0, TAU), false);
      if (kind) shape(INK, () => c.arc(s * 36 + 2, -10, 14, 0, TAU), false);
      else shape('#5DBB63', () => c.ellipse(s * 36, -12, 17, 23, 0, 0, TAU), false);
      if (!kind) shape(INK, () => c.ellipse(s * 36, -12, 7, 20, 0, 0, TAU), false);
      shape('#fff', () => c.arc(s * 36 + 6, -20, 6, 0, TAU), false);
    }
    shape(
      kind ? INK : '#FF6F91',
      () => c.ellipse(0, 20, kind ? 19 : 11, kind ? 13 : 8, 0, 0, TAU),
      false,
    );
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(-26, 40);
    c.quadraticCurveTo(-12, 54, 0, 32);
    c.quadraticCurveTo(12, 54, 26, 40);
    c.stroke();
    if (kind || mood === 'win')
      shape('#FF5D7A', () => {
        c.moveTo(-14, 50);
        c.lineTo(-14, 72);
        c.arc(0, 72, 14, Math.PI, 0, true);
        c.lineTo(14, 50);
        c.closePath();
      });
    if (!kind) {
      c.lineWidth = 5;
      for (const s of [-1, 1])
        for (const k of [-1, 1]) {
          c.beginPath();
          c.moveTo(s * 54, 34 + k * 6);
          c.lineTo(s * 108, 30 + k * 16);
          c.stroke();
        }
    }
    c.restore();
  };
}
