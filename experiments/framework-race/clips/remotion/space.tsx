import { createContext, useContext } from 'react';
import { interpolate, Easing, spring } from 'remotion';

/** A small 3D camera for SVG: components ask the nearest <Space> where a point lands on the picture. */
export const CX = 540, CY = 1250, D = 2200;
export type V = [number, number, number];
export type Pt = [number, number];
export type Space = {
  name: string; p: (x: number, y: number, z: number) => Pt; zOf: (x: number, z: number) => number;
  facing: (n: V) => number; light: (n: V) => number; k: number; up: 1 | -1; tilt: number; life: number; t: number;
};
export const SpaceContext = createContext<Space>(null as never);
export const useSpace = () => useContext(SpaceContext);

export const makeSpace = (o: {
  name: string; tilt: number; yaw?: number; scale?: number; lift?: number; mirror?: boolean; life: number; t: number;
}): Space => {
  const { name, tilt, yaw = 0, scale = 1, lift = 0, mirror = false, life, t } = o;
  const [c, s, ct, st] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)];
  const up = mirror ? -1 : 1;
  const turn = (x: number, z: number): Pt => [x * c + z * s, -x * s + z * c];
  return {
    name, tilt, k: scale, up, life, t,
    zOf: (x, z) => turn(x, z)[1],
    p: (x, y, z) => {
      const [X, Z] = turn(x * scale, z * scale);
      const Y = up * (lift + y * scale);
      const f = D / (D - Z * ct - Y * st);
      return [CX + X * f, CY - (Y * ct - Z * st) * f];
    },
    facing: ([x, y, z]) => turn(x, z)[1] * ct + up * y * st,
    light: ([x, y, z]) => {
      const [X, Z] = turn(x, z);
      return Math.max(0, Math.min(1, 0.34 - X * 0.5 + y * 0.42 + Z * 0.3));
    },
  };
};

export const n2 = (v: number) => Math.round(v * 100) / 100;
export const line = (pts: Pt[], close = true) => `M${pts.map(([x, y]) => `${n2(x)} ${n2(y)}`).join('L')}${close ? 'Z' : ''}`;
export const TAU = Math.PI * 2;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const ramp = (v: number, a: number, b: number, easing = Easing.inOut(Easing.cubic)) => interpolate(v, [a, b], [0, 1], { ...clamp, easing });
export const bump = (v: number, a: number, b: number, c: number, d: number) => ramp(v, a, b) * (1 - ramp(v, c, d));
export const pop = (life: number, delay: number, damping = 11, stiffness = 80) =>
  spring({ frame: Math.max(0, Math.min(170, life - delay)), fps: 60, config: { damping, stiffness, mass: 0.8 } });
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, f: number) => {
  const [p, q] = [rgb(a), rgb(b)];
  return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * f)).join(',')})`;
};
