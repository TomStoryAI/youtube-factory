import React from 'react';
import { random, useCurrentFrame } from 'remotion';
import { line, mix, Pt, ramp, TAU, useSpace } from './space';

const circle = (sp: ReturnType<typeof useSpace>, r: number, y = 0, n = 150) =>
  Array.from({ length: n }, (_, j) => sp.p(Math.cos((j / n) * TAU) * r, y, Math.sin((j / n) * TAU) * r));

const RINGS = [
  ...[0.93, 1.06, 1.22, 1.42, 1.68, 2.0, 2.35].map((at, i) => ({ at, r0: 30, w: 9 - i * 0.7, gold: 1 - i * 0.12 })),
  ...[3.4, 4.2, 5.0, 5.8, 6.6, 7.4].map((at) => ({ at, r0: 385, w: 4, gold: 0.25 })),
  ...[8.35, 8.65, 9.0].map((at) => ({ at, r0: 40, w: 5, gold: 0.8 })),
];
export const Rings: React.FC = () => {
  const sp = useSpace();
  return <>{RINGS.map(({ at, r0, w, gold }, i) => {
    const age = (sp.t - at + 10) % 10;
    if (age > 3.2) return null;
    const fade = ramp(age, 0, 0.18) * (1 - age / 3.2) ** 1.6;
    const r = r0 + 430 * age * (1 - age * 0.09);
    return (
      <g key={i} opacity={fade} fill="none">
        <path d={line(circle(sp, r + w * 2.4))} stroke="#020617" strokeWidth={w * 1.9} opacity={0.45} />
        <path d={line(circle(sp, r))} stroke={mix('#8fe3ff', '#ffd88a', gold)} strokeWidth={w * 2.6} opacity={0.22} />
        <path d={line(circle(sp, r))} stroke={mix('#d8f7ff', '#fff0c0', gold)} strokeWidth={w * 0.55} />
      </g>
    );
  })}</>;
};

export const Glints: React.FC<{ dawn: number }> = ({ dawn }) => {
  const sp = useSpace();
  return <>{Array.from({ length: 110 }, (_, i) => {
    const z = 640 - 2600 * random(`gz${i}`) ** 1.5;
    const x = (random(`gx${i}`) - 0.5) * (1250 - z * 0.62) + 26 * Math.sin((sp.t / 10) * TAU + i);
    const on = 0.5 + 0.5 * Math.sin((sp.t / 10) * TAU * (2 + (i % 4)) + i * 2.4);
    const [px, py] = sp.p(x, 0, z);
    const w = (24 + 46 * random(`gw${i}`)) * (0.5 + 0.5 * on) * (0.55 + 0.45 * Math.min(1, (z + 2000) / 2200));
    return <ellipse key={i} cx={px} cy={py} rx={w} ry={1.7} fill={mix('#6fc7e8', '#ffe2c2', dawn * 0.8)} opacity={0.06 + 0.34 * on * on} />;
  })}</>;
};

/** Lives in <Sequence from={55}>: crown, drops and the jet in the middle. */
const G = 1500;
export const Splash: React.FC<{ front: boolean }> = ({ front }) => {
  const s = useCurrentFrame() / 60;
  const sp = useSpace();
  const spikes = 22, n = 176;
  const life = 0.95;
  const h = s < life ? 250 * Math.sin(Math.PI * (s / life) ** 0.72) : 0;
  const r0 = 70 + 250 * (1 - Math.exp(-2.1 * s));
  const edge = (j: number, f: number): Pt => {
    const a = (j / n) * TAU;
    const spike = (0.5 + 0.5 * Math.cos(a * spikes)) ** 3 * (0.6 + 0.4 * Math.sin(a * 5 + 1));
    const y = h * (0.5 + 0.5 * spike) * f;
    const r = r0 + (y / 250) * 105 * (0.4 + s);
    return sp.p(Math.cos(a) * r, y, Math.sin(a) * r);
  };
  const from = front ? 0 : n / 2;
  const half = (f: number) => Array.from({ length: n / 2 + 1 }, (_, j) => edge(from + j, f));
  const drops = Array.from({ length: 64 }, (_, i) => {
    const a = ((i + 0.6 * random(`da${i}`)) / 64) * TAU * 3;
    const v = 330 + 560 * random(`dv${i}`) ** 1.3;
    const at = s - 0.05 - 0.16 * random(`dt${i}`);
    const y = 40 + v * at - (G / 2) * at * at;
    const r = 85 + (150 + 190 * random(`dr${i}`)) * at;
    return { i, a, y, r, at };
  }).filter((d) => d.at > 0 && d.y > -12 && Math.sin(d.a) > 0 === front);
  const j = s - 0.42;
  const jet = Math.max(0, 1050 * j - 740 * j * j);
  const [bx, by] = sp.p(0, 0, 0);
  const wJet = 34 * (1 - ramp(j, 0.7, 1.4)) + 7;
  return (
    <>
      {h > 0 && (
        <g opacity={1 - ramp(s, 0.6, life)}>
          <path d={line([...half(1), ...half(0).reverse()])} fill={front ? 'url(#crownFront)' : 'url(#crownBack)'} />
          <path d={line(half(1), false)} fill="none" stroke="#fff6d8" strokeWidth={front ? 5 : 3.5} strokeLinejoin="round" opacity={0.95} />
          {[0.35, 0.65].map((f) => <path key={f} d={line(half(f), false)} fill="none" stroke="#bff2ff" strokeWidth={2} opacity={0.35} />)}
        </g>
      )}
      {!front && jet > 0 && (
        <g>
          <circle cx={bx} cy={by - jet} r={150} fill="url(#glowGold)" opacity={ramp(j, 0, 0.3) * (1 - ramp(j, 1, 1.42))} />
          <path d={`M${bx - wJet * 3} ${by}C${bx - wJet * 0.8} ${by - jet * 0.12} ${bx - wJet * 0.35} ${by - jet * 0.6} ${bx - wJet * 0.42} ${by - jet}A${wJet * 0.42} ${wJet * 0.42} 0 0 1 ${bx + wJet * 0.42} ${by - jet}C${bx + wJet * 0.35} ${by - jet * 0.6} ${bx + wJet * 0.8} ${by - jet * 0.12} ${bx + wJet * 3} ${by}Z`} fill="url(#jet)" />
          <circle cx={bx} cy={by - jet - 10} r={wJet * 0.95} fill="url(#pearl)" />
        </g>
      )}
      {drops.map(({ i, a, y, r, at }) => {
        const [x, py] = sp.p(Math.cos(a) * r, y, Math.sin(a) * r);
        const size = (5 + 11 * random(`ds${i}`) ** 2) * Math.min(1, at * 8) * Math.min(1, (y + 12) / 24);
        const v = Math.min(0.5, Math.abs(700 - G * at) / 2200);
        return <ellipse key={i} cx={x} cy={py} rx={size * (1 - v * 0.4)} ry={size * (1 + v)} fill="url(#pearl)" />;
      })}
    </>
  );
};
