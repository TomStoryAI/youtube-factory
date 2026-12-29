import React from 'react';
import { random, useCurrentFrame, interpolate } from 'remotion';
import { line, mix, pop, Pt, TAU, useSpace, V } from './space';

/** Things that circle the island. `front` picks the half before or behind it. */
export const Boats: React.FC<{ front: boolean; pull: number }> = ({ front, pull }) => {
  const sp = useSpace();
  return <>{Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU + (sp.t / 10) * TAU + 0.3 * random(`b${i}`);
    const r = 462 + 34 * (i % 2);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    if (sp.zOf(c, s) > 0 !== front) return null;
    const g = pop(sp.life, 215 + i * 11, 10, 70) * (1 - pull);
    if (g < 0.01) return null;
    const m = 1.25 * g;
    const bob = 3 * Math.sin((sp.t / 10) * TAU * 5 + i * 2);
    const roll = 0.1 * Math.sin((sp.t / 10) * TAU * 4 + i);
    // u: ahead, h: up, n: outwards
    const q = (u: number, h: number, n: number): V => [c * (r + (n + h * roll) * m) - s * u * m, Math.max(0, h * m + bob), s * (r + (n + h * roll) * m) + c * u * m];
    const P = (u: number, h: number, n: number) => sp.p(...q(u, h, n));
    const outside = sp.facing([c, 0, s]) > 0;
    const lit = sp.light([c * (outside ? 1 : -1), 0, s * (outside ? 1 : -1)]);
    const sail = mix('#b05a8c', ['#fff4e0', '#ffd27a', '#ff9d86'][i % 3], 0.35 + 0.65 * lit);
    const wake = (o: number) => line(Array.from({ length: 9 }, (_, j) => {
      const b = a - 0.05 - j * 0.035;
      return sp.p(Math.cos(b) * (r + o * j * 3.2), 0, Math.sin(b) * (r + o * j * 3.2));
    }), false);
    return (
      <g key={i}>
        {[-1, 1].map((o) => <path key={o} d={wake(o)} fill="none" stroke="#e9fbff" strokeWidth={2.2} strokeLinecap="round" opacity={0.4 * Math.min(1, g)} />)}
        <path d={line([P(-26, 14, 0), P(34, 18, 0), P(20, 0, outside ? 5 : -5), P(-20, 0, outside ? 5 : -5)])} fill={mix('#3a1f56', '#ff7a5c', 0.3 + 0.7 * lit)} stroke="#ffd9a0" strokeWidth={1.4} strokeLinejoin="round" />
        <path d={line([P(2, 20, 0), P(2, 84, 0), P(-26, 24, 9)])} fill={sail} />
        <path d={line([P(6, 22, 0), P(5, 76, 0), P(30, 24, 7)])} fill={mix('#8d4a86', '#ffffff', 0.35 + 0.6 * lit)} />
        <circle cx={P(-24, 22, 0)[0]} cy={P(-24, 22, 0)[1]} r={20} fill="url(#glowGold)" />
      </g>
    );
  })}</>;
};

const profile = (v: number) => (v < 0.42 ? Math.sqrt(1 - (1 - v / 0.42) ** 2) : 0.3 + 0.7 * (0.5 + 0.5 * Math.cos(Math.PI * ((v - 0.42) / 0.58) ** 1.25)) ** 0.85);
// Rows close to the top are packed, where the outline turns fastest.
const rows = Array.from({ length: 21 }, (_, j) => (j / 20) ** 1.6);
const COLORS = [['#ff6b5e', '#fff0d8'], ['#ffc24f', '#e8527c'], ['#5fd4d0', '#fff0d8'], ['#a06be8', '#ffd27a']];
export const Balloons: React.FC<{ front: boolean; pull: number }> = ({ front, pull }) => {
  const sp = useSpace();
  return <>{COLORS.map((colors, i) => {
    const a = (i / 4) * TAU + 0.7 - (sp.t / 10) * TAU;
    const s = Math.sin(a);
    if (s > 0 !== front) return null;
    const g = pop(sp.life, 235 + i * 13, 14, 34);
    const size = Math.min(g, 1.05) * (1 - pull);
    if (size < 0.01) return null;
    const r = (300 + 60 * (i % 2)) * (1 - pull * 0.8);
    const y = (560 + [90, 270, 10, 190][i] + 22 * Math.sin((sp.t / 10) * TAU * 2 + i * 1.7)) * (0.1 + 0.9 * g) * (1 - pull * 0.55);
    const [x, py] = sp.p(Math.cos(a) * r, y, s * r);
    const m = sp.k * size * (0.98 + 0.22 * s) * [1.12, 0.92, 1, 1.06][i];
    const spin = (sp.t / 10) * TAU + i;
    const gore = (k: number) => {
      const [l0, l1] = [0, 1].map((o) => ((((k + o) / 12) * TAU + spin + Math.PI) % TAU + TAU) % TAU - Math.PI);
      let [p, q] = [l0, l1];
      if (q < p) { if (p > Math.PI / 2 && q < -Math.PI / 2) return null; q += TAU; }
      if (q < -Math.PI / 2 || p > Math.PI / 2) return null;
      p = Math.max(-Math.PI / 2, p); q = Math.min(Math.PI / 2, q);
      const edge = (l: number): Pt[] => rows.map((v): Pt => [66 * profile(v) * Math.sin(l), -150 + 142 * v]);
      return <path key={k} d={line([...edge(p), ...edge(q).reverse()])} fill={colors[k % 2]} />;
    };
    const flame = 0.75 + 0.25 * Math.sin((sp.t / 10) * TAU * 16 + i * 2);
    return (
      <g key={i} transform={`translate(${x} ${py}) scale(${m}) rotate(${3 * Math.sin((sp.t / 10) * TAU * 2 + i)})`}>
        <circle cy={-70} r={135} fill="url(#glowGold)" opacity={0.4 * flame} />
        <path d="M-20 -14L-11 22M20 -14L11 22" stroke="#4a3568" strokeWidth={1.8} />
        {Array.from({ length: 12 }, (_, k) => gore(k))}
        <path d={line([...rows.map((v): Pt => [-66 * profile(v), -150 + 142 * v]), ...[...rows].reverse().map((v): Pt => [66 * profile(v), -150 + 142 * v])])} fill="url(#balloonShade)" />
        <circle cy={0} r={26 * flame} fill="url(#glowWhite)" />
        <path d="M-13 20H13L10 40Q0 44 -10 40Z" fill="#8a4b52" /><rect x={-14} y={18} width={28} height={5} rx={2.5} fill="#e3a06a" />
      </g>
    );
  })}</>;
};

export const Clouds: React.FC<{ front: boolean; pull: number }> = ({ front, pull }) => {
  const sp = useSpace();
  return <>{Array.from({ length: 6 }, (_, i) => {
    // They drift to and fro in the half behind the island.
    const a = Math.PI * (1.04 + 0.184 * i) + 0.13 * Math.sin((sp.t / 10) * TAU + i * 1.3);
    const s = Math.sin(a);
    if (s > 0 !== front) return null;
    const g = pop(sp.life, 225 + i * 9, 15, 40) * (1 - pull);
    if (g < 0.01) return null;
    const r = (560 + 90 * (i % 3)) * (1 - pull * 0.8);
    const [x, y] = sp.p(Math.cos(a) * r, (250 + 95 * ((i * 2) % 3) + 8 * Math.sin((sp.t / 10) * TAU * 3 + i)) * (1 - pull * 0.6), s * r);
    const m = sp.k * g * (0.85 + 0.25 * s) * (0.8 + 0.35 * random(`c${i}`));
    return (
      <g key={i} transform={`translate(${x} ${y}) scale(${m})`} opacity={0.9}>
        <path d="M-78 18a24 24 0 0 1 4-47a34 34 0 0 1 58-20a42 42 0 0 1 70 18a26 26 0 0 1 24 49Z" fill="url(#cloud)" />
      </g>
    );
  })}</>;
};

/** Lives in its own <Sequence>: frame 0 is the take-off. */
export const Birds: React.FC = () => {
  const frame = useCurrentFrame();
  const sp = useSpace();
  return <>{Array.from({ length: 15 }, (_, i) => {
    const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    const f = frame - Math.abs(row) * 5;
    const u = f / 170;
    const a = -2.6 + u * 4.6 + row * 0.012;
    const r = 250 + 210 * u + row * 15;
    const y = 250 + 640 * Math.sin(Math.min(1, Math.max(0, u)) * 1.75) + 9 * Math.sin(f / 14 + i);
    const [x, py] = sp.p(Math.cos(a) * r, y, Math.sin(a) * r);
    const show = interpolate(f, [0, 25, 150, 185], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    if (!show) return null;
    const flap = Math.sin(f / 3.6 + i * 0.8) * 11;
    return <path key={i} transform={`translate(${x} ${py}) scale(${1.15 * show * (1 + 0.3 * Math.sin(a))}) rotate(${-10 * Math.sin(a)})`}
      d={`M0 0Q-9 ${-9 - flap * 0.5} -25 ${-flap}Q-10 ${-3 - flap * 0.4} 0 5Q10 ${-3 - flap * 0.4} 25 ${-flap}Q9 ${-9 - flap * 0.5} 0 0Z`} fill="#fffaf0" opacity={show} />;
  })}</>;
};
