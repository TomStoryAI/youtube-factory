import React from 'react';
import { random } from 'remotion';
import { line, mix, pop, Pt, TAU, useSpace, V } from './space';

const LEVELS = [
  { r: 392, h: 50, top: '#2f8f86', edge: '#7fe0c0', side: '#2b6f86' },
  { r: 322, h: 70, top: '#3fae7e', edge: '#b4f0a8', side: '#2f7f7c' },
  { r: 252, h: 76, top: '#7cc76a', edge: '#e2f59a', side: '#4b8f6a' },
  { r: 184, h: 84, top: '#c3d862', edge: '#fff3a6', side: '#8a9a58' },
  { r: 112, h: 80, top: '#ffdf7e', edge: '#fff7cf', side: '#c98f5c' },
];
const wobble = (a: number, i: number) => 1 + 0.045 * Math.sin(3 * a + 0.6 + i * 0.25) + 0.028 * Math.sin(5 * a + 2 + i * 0.5);
const levelDelay = (i: number) => 120 + i * 13;
const FALLS = [0.95, 0.95 + Math.PI * 0.98];

type Item = { kind: 'house' | 'pine' | 'round'; a: number; r: number; size: number; delay: number; seed: number };
const ITEMS: Item[][] = [23, 19, 14, 9].map((count, i) =>
  Array.from({ length: count }, (_, j) => {
    const seed = random(`s${i}-${j}`);
    const a = ((j + 0.5 * (i % 2) + (seed - 0.5) * 0.35) / count) * TAU;
    const middle = LEVELS[i].r * 0.45 + LEVELS[i + 1].r * 0.55;
    const kind = j % 5 === 1 || j % 5 === 3 ? 'house' : seed > 0.45 ? 'pine' : 'round';
    return {
      kind, a, r: middle * wobble(a, i) + 3, size: 1.02 + 0.4 * random(`z${i}-${j}`), seed,
      delay: levelDelay(i) + 26 + ((j * 7) % count) * 2.6,
    } as Item;
  }).filter((it) => FALLS.every((f) => Math.abs(Math.sin((it.a - f) / 2)) > 0.09)));

const Face: React.FC<{ pts: V[]; n: V; color: string; dark?: string }> = ({ pts, n, color, dark = '#2c2a63' }) => {
  const sp = useSpace();
  if (sp.facing(n) <= 0) return null;
  const fill = mix(dark, color, 0.28 + 0.72 * sp.light(n));
  return <path d={line(pts.map((q) => sp.p(...q)))} fill={fill} stroke={fill} strokeWidth={0.7 * sp.k} strokeLinejoin="round" />;
};

const House: React.FC<{ it: Item; y: number; r: number; g: number }> = ({ it, y, r, g }) => {
  const sp = useSpace();
  const [c, s] = [Math.cos(it.a), Math.sin(it.a)];
  const q = (u: number, h: number, n: number): V => [c * (r + n) - s * u, y + h, s * (r + n) + c * u];
  const m = it.size * g;
  const tall = it.seed > 0.5 ? 1.35 : 1;
  const [w, d, h, top] = [21 * m, 15 * m, 32 * m * tall * g, (32 * tall * g + 22) * m];
  const roof = ['#ff6b5e', '#ff9455', '#e8527c', '#5b7be0'][Math.floor(it.seed * 97) % 4];
  const out: V = [c, 0, s], side: V = [-s, 0, c];
  const slope = Math.hypot(15, 22);
  const tilt = (k: number): V => [(c * 22 * k) / slope, 15 / slope, (s * 22 * k) / slope];
  const wall = '#fff0d8';
  const pane = (k: number, u: number, v: number) => (
    <path key={`${k}${u}${v}`} fill={sp.facing([c * k, 0, s * k]) > 0 ? '#ffc94f' : 'none'}
      d={line(([[-5, 0], [5, 0], [5, 11], [-5, 11]] as Pt[]).map(([a, b]) => sp.p(...q((u + a) * m, (v + b) * m * g, d * k * 1.01))))} />
  );
  return (
    <g>
      <Face n={out} color={wall} pts={[q(-w, 0, d), q(w, 0, d), q(w, h, d), q(-w, h, d)]} />
      <Face n={[-c, 0, -s]} color={wall} pts={[q(-w, 0, -d), q(w, 0, -d), q(w, h, -d), q(-w, h, -d)]} />
      {[1, -1].map((k) => (
        <Face key={k} n={[side[0] * k, 0, side[2] * k]} color={wall} pts={[q(w * k, 0, -d), q(w * k, 0, d), q(w * k, h, d), q(w * k, top, 0), q(w * k, h, -d)]} />
      ))}
      {[1, -1].flatMap((k) => (tall > 1 ? [[-10, 6], [10, 6], [-10, 25], [10, 25]] : [[-10, 11], [10, 11]]).map(([u, v]) => pane(k, u, v)))}
      {[1, -1].map((k) => (
        <Face key={k} n={tilt(k)} color={roof} pts={[q(-w * 1.12, h - 3 * m, d * 1.14 * k), q(w * 1.12, h - 3 * m, d * 1.14 * k), q(w * 1.12, top, 0), q(-w * 1.12, top, 0)]} />
      ))}
    </g>
  );
};

const Plant: React.FC<{ it: Item; at: Pt; g: number }> = ({ it, at, g }) => {
  const sp = useSpace();
  const m = it.size * sp.k;
  const sway = 3.2 * Math.sin((sp.t / 10) * TAU * 3 + it.a * 3);
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${m * g} ${m * g * sp.up}) skewX(${sway})`}>
      <rect x={-3} y={-16} width={6} height={18} fill="#5a3b55" />
      {it.kind === 'pine' ? [0, 1, 2].map((k) => {
        const [w, y] = [23 - k * 5.5, -10 - k * 17];
        return (
          <g key={k}>
            <path d={`M${-w} ${y}Q0 ${y + 9} ${w} ${y}L0 ${y - 32}Z`} fill={['#1c7a70', '#259079', '#36a985'][k]} />
            <path d={`M${w * 0.1} ${y + 4.4}Q${w * 0.6} ${y + 3.6} ${w} ${y}L0 ${y - 32}Z`} fill="#123f63" opacity={0.42} />
          </g>
        );
      }) : (
        <>
          <circle cy={-34} r={23} fill={`url(#leaf${Math.floor(it.seed * 31) % 3})`} />
          <circle cx={13} cy={-22} r={13} fill={`url(#leaf${Math.floor(it.seed * 31) % 3})`} />
        </>
      )}
    </g>
  );
};

const Lighthouse: React.FC<{ y: number }> = ({ y }) => {
  const sp = useSpace();
  const g = pop(sp.life, 205, 12, 60);
  if (g < 0.002) return null;
  const [x, py] = sp.p(0, y, 0);
  const e = Math.sin(sp.tilt) * 0.95;
  const w = (v: number) => 36 - 15 * v + 6 * (1 - v) ** 4;
  const H = 178;
  const band = (a: number, b: number, wa: number, wb: number) =>
    `M${-wa} ${-a}A${wa} ${wa * e} 0 0 0 ${wa} ${-a}L${wb} ${-b}A${wb} ${wb * e} 0 0 1 ${-wb} ${-b}Z`;
  const lamp = 0.8 + 0.2 * Math.sin((sp.t / 10) * TAU * 8);
  const beams = [0, 1].map((k) => {
    const a = (sp.t / 10) * TAU * 2 + k * Math.PI;
    const [L, E] = [sp.p(0, y + H + 30, 0), [0, 0]];
    // The beam lives in the still room, not on the turning island.
    E[0] = L[0] + Math.cos(a) * 760 * sp.k; E[1] = L[1] + (Math.sin(a) * 760 * Math.sin(sp.tilt) * 0.9 + 26) * sp.k * sp.up;
    const len = Math.hypot(E[0] - L[0], E[1] - L[1]) || 1;
    const [nx, ny] = [(-(E[1] - L[1]) / len) * 74 * sp.k, ((E[0] - L[0]) / len) * 74 * sp.k];
    const id = `beam${sp.name}${k}`;
    return { front: Math.sin(a) > 0, node: (
      <g key={k} opacity={g * g > 1 ? 1 : g * g}>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={L[0]} y1={L[1]} x2={E[0]} y2={E[1]}>
          <stop offset="0" stopColor="#fff3b8" stopOpacity={0.75} /><stop offset="0.35" stopColor="#ffe08a" stopOpacity={0.28} /><stop offset="1" stopColor="#ffd27a" stopOpacity={0} />
        </linearGradient>
        {[1, 0.5].map((f) => (
          <path key={f} fill={`url(#${id})`} opacity={0.62} d={line([[L[0] + nx * 0.03, L[1] + ny * 0.03], [E[0] + nx * f, E[1] + ny * f], [E[0] - nx * f, E[1] - ny * f], [L[0] - nx * 0.03, L[1] - ny * 0.03]])} />
        ))}
      </g>
    ) };
  });
  return (
    <>
      {beams.filter((b) => !b.front).map((b) => b.node)}
      <g transform={`translate(${x} ${py}) scale(${sp.k * Math.min(1.1, 0.5 + g * 0.5)} ${sp.k * g * sp.up})`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={band((i * H) / 5, ((i + 1) * H) / 5, w(i / 5), w((i + 1) / 5))} fill={i % 2 ? 'url(#towerWhite)' : 'url(#towerRed)'} />
        ))}
        <path d={band(H - 2, H + 7, 31, 31)} fill="#3a2f63" /><ellipse cy={-H - 7} rx={31} ry={31 * e} fill="#6b5a94" />
        <path d={band(H + 7, H + 44, 15, 15)} fill="#fff2b0" />
        <path d={`M-22 ${-H - 42}A22 ${22 * e} 0 0 0 22 ${-H - 42}Q14 ${-H - 66} 0 ${-H - 76}Q-14 ${-H - 66} -22 ${-H - 42}Z`} fill="url(#towerRed)" />
        <circle cy={-H - 26} r={150 * lamp} fill="url(#glowGold)" opacity={0.85} />
        <circle cy={-H - 26} r={34} fill="url(#glowWhite)" />
      </g>
      {beams.filter((b) => b.front).map((b) => b.node)}
    </>
  );
};

/** One terrace of the island. It carries its things and, inside itself, the next terrace. */
const N = 72;
const Terrace: React.FC<{ level: number; base: number }> = ({ level, base }) => {
  const sp = useSpace();
  const g = pop(sp.life, levelDelay(level), 12, 70);
  if (g < 0.004) return null;
  const L = LEVELS[level];
  const top = base + L.h * g * g;
  const grown = 1 - (1 - Math.min(1, g)) ** 1.6 + Math.max(0, g - 1) * 0.5;
  const ring = (y: number, f = 1) => Array.from({ length: N }, (_, j) => {
    const a = (j / N) * TAU;
    const r = L.r * grown * f * wobble(a, level);
    return sp.p(Math.cos(a) * r, y, Math.sin(a) * r);
  });
  const [low, high] = [ring(base, 1.03), ring(top)];
  const side = high.map((q, j) => {
    const k = (j + 1) % N;
    return high[k][0] < q[0] ? line([q, high[k], low[k], low[j]]) : '';
  }).join('');
  const xs = high.map((q) => q[0]);
  const id = `side${sp.name}${level}`;
  const young = 1 - Math.min(1, Math.max(0, (sp.life - levelDelay(level)) / 70));
  const items = (ITEMS[level] ?? []).map((it) => {
    const r = it.r * grown;
    const [x, z] = [Math.cos(it.a) * r, Math.sin(it.a) * r];
    return { it, r, x, z, depth: sp.zOf(x, z), grow: pop(sp.life, it.delay, 9, 95) };
  }).filter((q) => q.grow > 0.01 && (sp.up > 0 || q.depth > 0)).sort((p, q) => p.depth - q.depth)
    .map((q) => ({ front: q.depth > 0, node: q.it.kind === 'house'
      ? <House key={q.it.a} it={q.it} y={top} r={q.r} g={q.grow} />
      : <Plant key={q.it.a} it={q.it} at={sp.p(q.x, top, q.z)} g={q.grow} /> }));
  const flow = Math.min(1, Math.max(0, (sp.life - 245 - (4 - level) * 9) / 30));
  const falls = flow > 0 && FALLS.map((a, i) => {
    const inner = level < 4 ? LEVELS[level + 1].r * 1.03 * wobble(a, level + 1) : 40;
    const outer = L.r * wobble(a, level);
    if (sp.zOf(Math.cos(a), Math.sin(a)) < -0.05) return null;
    const at = (r: number, y: number, off: number): Pt => sp.p(Math.cos(a) * r - Math.sin(a) * off, y, Math.sin(a) * r + Math.cos(a) * off);
    const wd = 13;
    const mid = (o: number) => line([at(inner, top, o), at(outer, top, o), at(outer * 1.015, base, o * 1.2)], false);
    return (
      <g key={i} opacity={flow}>
        <path d={line([at(inner, top, -wd), at(outer, top, -wd), at(outer * 1.015, base, -wd * 1.2), at(outer * 1.015, base, wd * 1.2), at(outer, top, wd), at(inner, top, wd)])} fill="#6fd6f5" />
        {[-8, -1, 6].map((o, k) => <path key={o} d={mid(o)} fill="none" stroke="#fff" strokeWidth={3.4 * sp.k} strokeLinecap="round" strokeDasharray={`${[34, 22, 40][k] * sp.k} ${[16, 18, 10][k] * sp.k}`} strokeDashoffset={(-sp.t * [130, 160, 145][k] - k * 13) * sp.k} opacity={0.85} />)}
        <ellipse cx={at(outer * 1.03, base, 0)[0]} cy={at(outer * 1.03, base, 0)[1]} rx={26 * sp.k} ry={9 * sp.k} fill="#fff" opacity={0.65} />
      </g>
    );
  });
  const ground = (
    <g key="ground">
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={Math.min(...xs)} x2={Math.max(...xs)} y1="0" y2="0">
        <stop offset="0" stopColor={mix(L.side, '#ffb27a', 0.55)} /><stop offset="0.3" stopColor={L.side} /><stop offset="1" stopColor={mix(L.side, '#231a55', 0.72)} />
      </linearGradient>
      <linearGradient id={`${id}t`} gradientUnits="userSpaceOnUse" x1={Math.min(...xs)} x2={Math.max(...xs)} y1="0" y2="0">
        <stop offset="0" stopColor={mix(L.top, '#ffe9a8', 0.4)} /><stop offset="0.5" stopColor={L.top} /><stop offset="1" stopColor={mix(L.top, '#2a3f86', 0.45)} />
      </linearGradient>
      <path d={side} fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth={0.6 * sp.k} />
      <path d={line(sp.up > 0 ? high : low)} fill={sp.up > 0 ? `url(#${id}t)` : mix(L.side, '#231a55', 0.6)} stroke={L.edge} strokeWidth={2.6 * sp.k} strokeLinejoin="round" />
      {young > 0 && <path d={line(high)} fill="#ffe9a0" fillOpacity={young * 0.55} stroke="#fff3c4" strokeWidth={9 * young} opacity={young} />}
    </g>
  );
  const inside = level < 4 ? <Terrace key="next" level={level + 1} base={top} /> : <Lighthouse key="light" y={top} />;
  const back = items.filter((q) => !q.front).map((q) => q.node), front = items.filter((q) => q.front).map((q) => q.node);
  return sp.up > 0 ? <>{ground}{back}{falls}{inside}{front}</> : <>{inside}{front}{ground}</>;
};

export const Island: React.FC = () => <Terrace level={0} base={0} />;
