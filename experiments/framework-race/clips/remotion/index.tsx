import React from 'react';
import { AbsoluteFill, Composition, random, registerRoot, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { CX, CY, D, bump, line, makeSpace, mix, Pt, ramp, Space, SpaceContext, TAU } from './space';
import { Island } from './island';
import { Balloons, Birds, Boats, Clouds } from './life';
import { Glints, Rings, Splash } from './water';

const MINI = 0.245, R = 165, H = 600;
const In: React.FC<{ space: Space; children: React.ReactNode }> = ({ space, children }) => <SpaceContext.Provider value={space}>{children}</SpaceContext.Provider>;

const Stops: React.FC<{ s: [number, string, number?][] }> = ({ s }) => <>{s.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</>;
const Paints: React.FC = () => (
  <defs>
    <radialGradient id="glowGold"><Stops s={[[0, '#ffe7a0', 0.8], [0.25, '#ffc766', 0.36], [0.6, '#ff9d5c', 0.09], [1, '#ff8a5c', 0]]} /></radialGradient>
    <radialGradient id="glowWhite"><Stops s={[[0, '#ffffff'], [0.3, '#fff6cf', 0.85], [1, '#ffd98a', 0]]} /></radialGradient>
    <radialGradient id="streak"><Stops s={[[0, '#ffdf9e', 0.85], [0.45, '#ff9f78', 0.55], [1, '#c65f8d', 0]]} /></radialGradient>
    <radialGradient id="pearl" cx="0.38" cy="0.32" r="0.75"><Stops s={[[0, '#ffffff'], [0.35, '#ffeebd'], [0.8, '#f6a95c'], [1, '#c46a6a']]} /></radialGradient>
    <linearGradient id="jet" x1="0" y1="0" x2="0" y2="1"><Stops s={[[0, '#ffeebd', 0.95], [0.5, '#ffc27a', 0.7], [1, '#6fd3ee', 0.35]]} /></linearGradient>
    <linearGradient id="crownFront" x1="0" y1="0" x2="0" y2="1"><Stops s={[[0, '#fff0c4', 0.8], [0.5, '#7fdcf5', 0.42], [1, '#2a87b5', 0.12]]} /></linearGradient>
    <linearGradient id="crownBack" x1="0" y1="0" x2="0" y2="1"><Stops s={[[0, '#ffd98f', 0.65], [1, '#ff9d5c', 0.3]]} /></linearGradient>
    <linearGradient id="towerRed"><Stops s={[[0, '#ff9a78'], [0.35, '#f4544f'], [1, '#7c2358']]} /></linearGradient>
    <linearGradient id="towerWhite"><Stops s={[[0, '#ffffff'], [0.4, '#ffeeda'], [1, '#8f78b0']]} /></linearGradient>
    <linearGradient id="cloud" x1="0" y1="0" x2="0.35" y2="1"><Stops s={[[0, '#ffffff'], [0.55, '#ffdccb'], [1, '#c98fc0']]} /></linearGradient>
    <radialGradient id="balloonShade" cx="0.33" cy="0.3" r="0.8"><Stops s={[[0, '#ffffff', 0.45], [0.35, '#ffffff', 0], [0.6, '#3a1c66', 0.12], [1, '#2a1560', 0.72]]} /></radialGradient>
    {[['#ffd0dc', '#f27aa6', '#8d3b86'], ['#ffe39a', '#f9a24c', '#a4455e'], ['#d6f79a', '#5fbf78', '#1c6a78']].map((c, i) => (
      <radialGradient key={i} id={`leaf${i}`} cx="0.32" cy="0.28" r="0.85"><Stops s={[[0, c[0]], [0.45, c[1]], [1, c[2]]]} /></radialGradient>
    ))}
    <radialGradient id="glass" cx="0.5" cy="0.5" r="0.5"><Stops s={[[0, '#ffcf80', 0], [0.68, '#ffcf80', 0.04], [0.88, '#ffd590', 0.38], [1, '#fff3cf', 0.95]]} /></radialGradient>
    <linearGradient id="glassSky" x1="0" y1="0" x2="0" y2="1"><Stops s={[[0, '#2b2f7a'], [0.5, '#c65f8d'], [0.72, '#ffb880'], [0.73, '#3aa0b5'], [1, '#0d3a66']]} /></linearGradient>
    <linearGradient id="fadeDown" x1="0" y1="0" x2="0" y2="1"><Stops s={[[0, '#ffb68a', 0.55], [1, '#ffb68a', 0]]} /></linearGradient>
  </defs>
);

const Sky: React.FC<{ horizon: number; dawn: number; t: number }> = ({ horizon, dawn, t }) => {
  const hills = (seed: number, height: number) => {
    const pts: Pt[] = Array.from({ length: 61 }, (_, i) => {
      const x = (i / 60) * 1120 - 20;
      const u = x / 1080;
      return [x, horizon - height * (0.62 + 0.35 * Math.sin(u * 7 + seed) + 0.2 * Math.sin(u * 17 + seed * 3) + 0.25 * Math.abs(u - 0.5) * 3)];
    });
    return line([...pts, [1100, horizon + 1], [-20, horizon + 1]]);
  };
  return (
    <>
      <AbsoluteFill style={{ background: '#050920' }} />
      <AbsoluteFill style={{ height: horizon + 2, background: 'linear-gradient(#050822, #0d1a48 62%, #1e4a7a)' }} />
      <AbsoluteFill style={{ height: horizon + 2, opacity: dawn, background: 'linear-gradient(#2a2470, #8a4596 48%, #f2788a 78%, #ffc48a)' }} />
      <AbsoluteFill style={{ top: horizon, height: 1920 - horizon, background: 'linear-gradient(#1b4a75, #0a2450 24%, #061338 55%, #030818)' }} />
      <AbsoluteFill style={{ top: horizon, height: 1920 - horizon, opacity: dawn, background: 'linear-gradient(#ffbe90, #d9748f 16%, #5b5a9c 38%, #1f5c8c 62%, #0e2c62)' }} />
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        {Array.from({ length: 90 }, (_, i) => {
          const y = random(`y${i}`) * 760;
          return <circle key={i} cx={random(`x${i}`) * 1080} cy={y} r={1 + 2.2 * random(`r${i}`) ** 3} fill="#dff1ff"
            opacity={(0.35 + 0.65 * (0.5 + 0.5 * Math.sin((t / 10) * TAU * (1 + (i % 3)) + i))) * (1 - dawn * 0.75) * Math.max(0, Math.min(1, (horizon - 30 - y) / 90))} />;
        })}
        <ellipse cx={540} cy={horizon} rx={760} ry={330} fill="url(#glowGold)" opacity={0.25 + 0.6 * dawn} />
        <path d={hills(1.2, 105)} fill={mix('#142c5c', '#b4608f', dawn)} />
        <path d={hills(4.1, 62)} fill={mix('#0c1f48', '#6d4488', dawn)} />
        <rect x={0} y={horizon} width={1080} height={90} fill="url(#fadeDown)" opacity={0.12 + 0.6 * dawn} />
      </svg>
    </>
  );
};

/** The drop is a glass ball with the whole island inside: the same component, five times smaller. */
const Drop: React.FC<{ at: Pt; r: number; stretch: number; t: number; opacity: number; children: React.ReactNode }> = ({ at, r, stretch, t, opacity, children }) => {
  const q = Math.abs(stretch), dir = Math.sign(stretch) || 1;
  const wob = 0.022 * Math.sin((t / 10) * TAU * 6);
  const d = line(Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * TAU;
    const tail = Math.max(0, Math.cos(a)) ** 7 * q;
    return [at[0] + Math.sin(a) * r * (1 - 0.1 * q + wob), at[1] - dir * Math.cos(a) * r * (1 + 0.75 * tail + 0.05 * q - wob)] as Pt;
  }));
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={r * 3.3} fill="url(#glowGold)" opacity={0.8 * opacity} />
      <clipPath id="ball"><path d={d} /></clipPath>
      <g clipPath="url(#ball)">
        <rect x={at[0] - r * 1.2} y={at[1] - r * 1.9} width={r * 2.4} height={r * 3.1} fill="url(#glassSky)" opacity={ramp(opacity, 0.1, 1)} />
        {children}
      </g>
      <g opacity={opacity}>
      <path d={d} fill="url(#glass)" stroke="#fff4d2" strokeWidth={3} />
      <path d={`M${at[0] - r * 0.74} ${at[1] - r * 0.12}A${r * 0.76} ${r * 0.76} 0 0 1 ${at[0] - r * 0.2} ${at[1] - r * 0.73}`} fill="none" stroke="#fff" strokeWidth={r * 0.085} strokeLinecap="round" opacity={0.9} />
      <circle cx={at[0] - r * 0.02} cy={at[1] - r * 0.77} r={r * 0.04} fill="#fff" opacity={0.9} />
      <path d={`M${at[0] + r * 0.8} ${at[1] + r * 0.2}A${r * 0.83} ${r * 0.83} 0 0 1 ${at[0] + r * 0.25} ${at[1] + r * 0.79}`} fill="none" stroke="#9ff0ff" strokeWidth={r * 0.045} strokeLinecap="round" opacity={0.65} />
      </g>
    </g>
  );
};

const Clip: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const falling = t < 1.3;
  const dawn = bump(t, 2.3, 4.8, 7.2, 9.3);
  const tilt = ((12 + 8 * bump(t, 1.2, 4.6, 7, 9.6)) * Math.PI) / 180;
  const horizon = CY - D * Math.tan(tilt);
  const fold = ramp(t, 7.1, 8.95);
  const scale = falling ? MINI : MINI ** fold;
  const ball = (R / MINI) * scale;
  const rise = ramp(t, 8.15, 10);
  const lift = falling ? H * (1 - t * t) - 0.4 * R : (H - 0.4 * R) * rise;
  const centre = lift + 0.4 * ball;
  const yaw = (t / 10) * TAU + TAU * ramp(t, 6.9, 9.4);
  const life = falling ? 999 : frame;
  const base = { tilt, t, life };
  const world = makeSpace({ ...base, name: 'w', yaw, scale, lift });
  const still = makeSpace({ ...base, name: 's', scale, lift });
  const water = makeSpace({ ...base, name: 'q' });
  const glass = falling ? 1 : ramp(t, 7.35, 8.6);
  const at = water.p(0, centre, 0);
  const zoom = D / (D - centre * Math.sin(tilt));
  const inBall = falling || t > 7.35;
  const alive = !falling && t > 2.05;
  const pull = ramp(t, 6.8, 8.1);
  const flash = t > 0.88 && t < 4 ? ramp(t, 0.88, 1.08) * (1 - ramp(t, 1.3, 3.9)) : 0;
  const stretch = falling ? 0.75 * ramp(t, 0.1, 0.75) * (1 - ramp(t, 0.8, 1.08)) : -0.5 * Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 8.2) / 1.8))) ** 2;
  const circling = (front: boolean) => alive && t < 8.9 && (
    <>
      <In space={still}><Boats front={front} pull={pull} /></In>
      <In space={still}><Clouds front={front} pull={pull} /><Balloons front={front} pull={pull} /></In>
    </>
  );
  const island = <In space={world}><Island /></In>;
  const everything = <>{circling(false)}{island}{circling(true)}</>;
  const poolSize = 1 - Math.min(1, Math.max(0, centre) / 900);

  return (
    <AbsoluteFill>
      <Sky horizon={horizon} dawn={dawn} t={t} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute' }}>
        <Paints />
        <In space={water}>
          <Glints dawn={dawn} />
          {/* Light on the water: below the drop, and where it went in. */}
          <ellipse cx={CX} cy={CY + 10} rx={330 + 260 * poolSize} ry={(330 + 260 * poolSize) * 0.26} fill="url(#glowGold)" opacity={(falling ? 1 - ramp(t, 1, 1.3) : glass) * 0.75} />
          {flash > 0 && <ellipse cx={CX} cy={CY} rx={260 + 620 * ramp(t, 0.88, 2.4)} ry={(260 + 620 * ramp(t, 0.88, 2.4)) * 0.42} fill="url(#glowGold)" opacity={flash} />}
          {(falling || t > 8.2) && Array.from({ length: 13 }, (_, i) => {
            const y = water.p(0, -centre - (i - 6) * 27, 0)[1];
            return y > CY && <ellipse key={i} cx={CX + 7 * Math.sin((t / 10) * TAU * 5 + i * 1.9)} cy={y} rx={R * Math.sqrt(Math.max(0, 1 - ((i - 6) / 6.6) ** 2)) * (1.12 + 0.22 * Math.sin((t / 10) * TAU * 7 + i * 2.3))} ry={15} fill="url(#streak)"
              opacity={0.8 * (falling ? 1 : ramp(t, 8.2, 9.2)) * Math.min(1, (y - CY) / 60)} />;
          })}
        </In>
        {alive && t < 8.7 && (
          <g opacity={0.42 * (1 - ramp(t, 7.4, 8.6))}>
            <In space={makeSpace({ ...base, name: 'm', yaw, scale, lift, mirror: true })}><Island /></In>
          </g>
        )}
        {/* The water draws calm lines through the mirror picture. */}
        {alive && Array.from({ length: 26 }, (_, i) => {
          const u = (i + (t / 10) * 4) / 26 % 1;
          const y = CY + 70 + 590 * u;
          const w = (150 + 170 * random(`mw${i}`)) * (1 - 0.45 * u);
          return <ellipse key={i} cx={CX + 120 * (random(`mx${i}`) - 0.5) + 22 * Math.sin((t / 10) * TAU * 3 + i * 1.7)} cy={y} rx={w} ry={2 + 4.5 * u} fill={mix('#0a2450', '#2a6a9c', dawn)} opacity={0.6 * Math.sin(Math.PI * u) * (1 - fold)} />;
        })}
        <In space={water}>
          <Rings />
          <Sequence from={55} durationInFrames={118} layout="none"><Splash front={false} /></Sequence>
        </In>
        {alive && !inBall && everything}
        {alive && <In space={water}><Sequence from={270} durationInFrames={215} layout="none"><Birds /></Sequence></In>}
        {glass > 0 && (t < 1.15 || t > 7.35) ? (
          <g clipPath={falling ? 'url(#above)' : undefined}>
            <clipPath id="above"><rect x={0} y={-400} width={1080} height={CY + 400} /></clipPath>
            <Drop at={at} r={ball * zoom} stretch={stretch} t={t} opacity={glass}>{inBall ? everything : null}</Drop>
          </g>
        ) : null}
        <In space={water}>
          <Sequence from={55} durationInFrames={118} layout="none"><Splash front /></Sequence>
          {/* Sparks that never stop: they rise from the water in every second. */}
          {Array.from({ length: 46 }, (_, i) => {
            const u = (t / 10 * (1 + (i % 3)) + random(`e${i}`)) % 1;
            const a = random(`ea${i}`) * TAU + u * 2.4;
            const [x, y] = water.p(Math.cos(a) * (180 + 380 * random(`er${i}`)), u * 1050, Math.sin(a) * 420);
            return <circle key={i} cx={x} cy={y} r={(7 + 9 * random(`es${i}`))} fill="url(#glowWhite)" opacity={Math.sin(Math.PI * u) * (0.3 + 0.55 * dawn)} />;
          })}
        </In>
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 78% 68% at 50% 52%, transparent 60%, rgba(4,4,28,.55))' }} />
    </AbsoluteFill>
  );
};

registerRoot(() => <Composition id="clip" component={Clip} width={1080} height={1920} fps={60} durationInFrames={600} />);
