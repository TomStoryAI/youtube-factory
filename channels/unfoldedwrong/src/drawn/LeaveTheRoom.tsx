import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { Bubble, type Cam, Say, Source, Svg, type } from './kit';
import { A, B, C, clamp, D, ease, G, type Mood, mix, Person, pop, YOU } from './people';

/** The dark hallway. open: 0 shut .. 1 wide open. loud: laughter behind the door. */
const Hall: React.FC<{
  t: number;
  open?: number;
  loud?: number;
  mood: Mood;
  look: [number, number];
  shrink?: number;
  hand?: number;
  cam?: Cam;
}> = ({ t, open = 0, loud = 0, mood, look, shrink = 0, hand = 0, cam }) => {
  const glow = 0.55 + 0.45 * loud * Math.abs(Math.sin(t * 13)) + open;
  const L = 560,
    R = 920,
    T = 740,
    F = 1490,
    e = mix(R, L + 60, open);
  return (
    <Svg cam={cam} bg={C.night}>
      <defs>
        <linearGradient id="wall" x1="0" x2="1">
          <stop offset="0" stopColor="#141733" />
          <stop offset=".7" stopColor="#262b58" />
          <stop offset="1" stopColor="#1a1d40" />
        </linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.amber} stopOpacity=".95" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="halo">
          <stop offset="0" stopColor={C.amber} stopOpacity=".5" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </radialGradient>
        <filter id="soft">
          <feGaussianBlur stdDeviation="16" />
        </filter>
      </defs>
      <rect x={-600} y={-600} width={2280} height={2090} fill="url(#wall)" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect
          key={i}
          x={-260 + i * 240}
          y={-600}
          width={3}
          height={2090}
          fill="#fff"
          opacity={0.035}
        />
      ))}
      <rect x={-600} y={1150} width={2280} height={10} fill="#0c0e22" opacity={0.6} />
      <rect x={-600} y={1450} width={2280} height={40} fill="#0f1127" />
      <rect x={-600} y={1490} width={2280} height={1200} fill="#090a19" />
      <ellipse cx={740} cy={1120} rx={620} ry={760} fill="url(#halo)" opacity={0.35 * glow} />
      <rect x={L - 34} y={T - 34} width={R - L + 68} height={F - T + 34} rx={6} fill="#0f1129" />
      <rect
        x={L - 5}
        y={T - 5}
        width={R - L + 10}
        height={F - T + 5}
        fill={C.amber}
        opacity={clamp(glow)}
      />
      {open > 0 && <rect x={L} y={T} width={R - L} height={F - T} fill="#ffe6ae" />}
      {/* the door leaf, turning on its left side */}
      <path
        d={`M${L},${T} L${e},${T - open * 46} L${e},${F - 9 + open * 46} L${L},${F - 9} Z`}
        fill={open > 0.02 ? '#4a3350' : '#3a3f78'}
      />
      {open < 0.5 &&
        [
          [T + 60, 280],
          [T + 400, 270],
        ].map(([yy, h]) => (
          <rect
            key={yy}
            x={L + 48 * (1 - open)}
            y={yy}
            width={(e - L) * 0.73}
            height={h}
            rx={8}
            fill="none"
            stroke="#23274f"
            strokeWidth={9}
          />
        ))}
      <circle cx={e - 40 * (1 - open)} cy={1130} r={17} fill={C.amber} />
      <path
        d={`M${L},${F} L${R},${F} L${R + 130 + 260 * open},${F + 330} L${L - 180 - 330 * open},${F + 330} Z`}
        fill="url(#beam)"
        opacity={clamp(0.5 * glow)}
        filter="url(#soft)"
      />
      {/* feet moving behind the door */}
      {open < 0.05 &&
        [640, 700, 800, 850].map((q, i) => (
          <rect
            key={q}
            x={q + 10 * Math.sin(t * (4 + i) + i)}
            y={F - 9}
            width={30}
            height={12}
            fill="#2a1608"
          />
        ))}
      {/* laughter pushed out under the door */}
      {loud > 0 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const k = (t * 0.9 + i / 6) % 1;
          const x = 620 + 45 * i + (i % 2 ? 90 : -120) * k;
          const y = 1440 - 560 * k;
          return (
            <text
              key={i}
              x={x}
              y={y}
              {...type}
              fontSize={52 + 44 * k}
              fill={C.amber}
              opacity={loud * Math.sin(k * Math.PI) * 0.95}
              transform={`rotate(${(i % 2 ? 1 : -1) * 13},${x},${y})`}
            >
              HA
            </text>
          );
        })}
      <Person
        t={t}
        x={330}
        y={1560}
        s={1.12}
        {...YOU}
        mood={mood}
        look={look}
        shrink={shrink}
        armR={[mix(105, 236, hand), mix(-190, -385, hand)]}
        armL={[mix(-105, -40, shrink), mix(-190, -270, shrink)]}
      />
    </Svg>
  );
};

const WORDS: [string, number, number, number, number][] = [
  ['so WEIRD', 300, 800, 4.0, -8],
  ['finally gone', 770, 890, 4.6, 7],
  ['who invited them?', 370, 1010, 5.2, 4],
  ['awkward', 830, 1120, 5.8, -9],
  ['did you HEAR that?', 365, 1125, 6.3, -5],
  ['cringe', 760, 1290, 6.8, 6],
];

const Monster: React.FC<{ t: number; x: number; y: number; s: number; i: number }> = ({
  t,
  x,
  y,
  s,
  i,
}) => {
  const j = Math.abs(Math.sin(t * 11 + i * 1.3));
  return (
    <g
      transform={`translate(${x},${y + 14 * Math.sin(t * 9 + i)}) scale(${s}) rotate(${5 * Math.sin(t * 2 + i)})`}
    >
      <path
        d="M-240,-60 C-260,-330 260,-330 240,-60 C250,190 150,300 0,310 C-150,300 -250,190 -240,-60 Z"
        fill="#160309"
      />
      <path
        d="M-190,-70 Q-110,-150 -50,-50 Q-120,-88 -190,-70 Z M190,-70 Q110,-150 50,-50 Q120,-88 190,-70 Z"
        fill={C.red}
      />
      <path
        d={`M-175,60 Q0,120 175,60 Q150,${190 + 80 * j} 0,${210 + 80 * j} Q-150,${190 + 80 * j} -175,60 Z`}
        fill={C.red}
      />
      <path d="M-158,70 Q0,126 158,70 L140,112 Q0,164 -140,112 Z" fill={C.cream} />
      {[-105, -62, -20, 22, 64, 106].map((q) => (
        <path key={q} d={`M${q},84 l1,58`} stroke="#160309" strokeWidth={6} />
      ))}
    </g>
  );
};

const Mind: React.FC<{ t: number }> = ({ t }) => {
  const near = ease(t, 3.2, 10.4);
  const jx = t > 7.2 ? 5 * Math.sin(t * 61) : 0;
  return (
    <Svg bg="#3a0512" cam={[540 + jx, 960, 1 + 0.05 * near]}>
      <defs>
        <radialGradient id="hell" cy=".62">
          <stop offset="0" stopColor="#c01c33" />
          <stop offset="1" stopColor="#26030d" />
        </radialGradient>
        <linearGradient id="spot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.cream} stopOpacity="0" />
          <stop offset="1" stopColor={C.cream} stopOpacity=".45" />
        </linearGradient>
      </defs>
      <rect x={-200} y={-200} width={1480} height={2320} fill="url(#hell)" />
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + t * 0.12;
        const p = (q: number) => `${540 + 1900 * Math.cos(q)},${1180 + 1900 * Math.sin(q)}`;
        return (
          <path key={i} d={`M540,1180 L${p(a)} L${p(a + 0.16)} Z`} fill="#000" opacity={0.14} />
        );
      })}
      <Monster
        t={t}
        x={mix(150, 200, near)}
        y={mix(760, 860, near)}
        s={mix(0.85, 1.12, near)}
        i={0}
      />
      <Monster
        t={t}
        x={mix(930, 880, near)}
        y={mix(760, 860, near)}
        s={mix(0.85, 1.12, near)}
        i={1}
      />
      <Monster t={t} x={540} y={mix(690, 770, near)} s={mix(1.05, 1.36, near)} i={2} />
      <path d="M480,900 L600,900 L800,1610 L280,1610 Z" fill="url(#spot)" />
      <ellipse cx={540} cy={1610} rx={260} ry={48} fill={C.cream} opacity={0.4} />
      <Person
        t={t}
        x={540}
        y={1615}
        s={mix(0.78, 0.46, near)}
        {...YOU}
        mood="shock"
        look={[Math.sin(t * 5), -1]}
        shrink={1}
        armL={[-96, -470]}
        armR={[96, -470]}
      />
      {WORDS.map(([w, x, y, at, r]) => {
        const k = pop(t, at);
        return (
          k > 0 && (
            <g key={w} transform={`translate(${x},${y + 60}) rotate(${r}) scale(${k})`}>
              <rect
                x={-w.length * 16 - 26}
                y={-48}
                width={w.length * 32 + 52}
                height={82}
                rx={14}
                fill={C.cream}
              />
              <text textAnchor="middle" y={12} {...type} fontSize={58} fill="#7d0c1f">
                {w}
              </text>
            </g>
          )
        );
      })}
    </Svg>
  );
};

const Dog: React.FC<{ t: number; x: number; y: number; s: number }> = ({ t, x, y, s }) => {
  const w = Math.sin(t * 16) * 22;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path
        d={`M100,-70 Q165,${-110 + w} 158,${-160 + w}`}
        stroke="#e8d3b0"
        strokeWidth={26}
        strokeLinecap="round"
        fill="none"
      />
      <path d="M-80,0 C-110,-190 110,-190 118,0 Z" fill="#f3e3c4" />
      <ellipse cx={60} cy={-60} rx={36} ry={42} fill="#b9743f" />
      {[-58, -10, 70].map((q) => (
        <ellipse key={q} cx={q} cy={-4} rx={27} ry={16} fill="#fff4dd" />
      ))}
      <g transform={`rotate(${5 * Math.sin(t * 2.4)},-40,-150)`}>
        <ellipse cx={-40} cy={-200} rx={78} ry={72} fill="#f3e3c4" />
        <path
          d="M-112,-226 q-46,30 -28,96 q38,-8 46,-66 Z M32,-226 q46,30 28,96 q-38,-8 -46,-66 Z"
          fill="#b9743f"
        />
        <circle cx={-66} cy={-206} r={9} fill={C.ink} />
        <circle cx={-14} cy={-206} r={9} fill={C.ink} />
        <ellipse cx={-40} cy={-180} rx={16} ry={11} fill={C.ink} />
        <path d="M-62,-162 q22,20 44,0" stroke={C.ink} strokeWidth={5} fill="none" />
        <path d={`M-50,-153 h20 v${20 + w * 0.2} q-10,14 -20,0 Z`} fill="#ff7d8c" />
        {/* the cake on its head */}
        <path d="M-120,-256 h160 v-62 q-80,-28 -160,0 Z" fill="#8a4a35" />
        <path
          d="M-126,-306 q86,-44 172,0 v24 q-14,26 -28,0 q-16,34 -30,2 q-16,24 -30,0 q-16,40 -32,-2 q-14,22 -26,0 q-14,24 -26,-2 Z"
          fill="#ff9fb6"
        />
        <circle cx={-40} cy={-338} r={17} fill={C.red} />
      </g>
    </g>
  );
};

const LAMPS = [682, 716, 722, 704, 660, 632, 634, 646];
const Room: React.FC<{ t: number }> = ({ t }) => {
  const doubt = ease(t, 16.7, 17.3);
  const laugh = 1 - doubt;
  const m = (at: number): Mood => (t < 16.8 ? 'laugh' : t < at ? 'calm' : 'worried');
  const inn = ease(t, 13.7, 16.7);
  const cam: Cam = [540, mix(mix(1240, 1210, inn), 960, doubt), mix(mix(1.34, 1.2, inn), 1, doubt)];
  return (
    <Svg bg="#5a2f3c" cam={cam}>
      <defs>
        <radialGradient id="lamp" cy=".45">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset=".6" stopColor="#d9825a" />
          <stop offset="1" stopColor="#7b3c4b" />
        </radialGradient>
      </defs>
      <rect x={-400} y={-400} width={1880} height={1860} fill="url(#lamp)" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect
          key={i}
          x={-200 + i * 180}
          y={-400}
          width={70}
          height={1860}
          fill="#fff"
          opacity={0.05}
        />
      ))}
      <rect x={-400} y={1450} width={1880} height={900} fill="#6b3440" />
      <ellipse cx={540} cy={1640} rx={560} ry={130} fill="#934a4d" />
      <ellipse cx={540} cy={1640} rx={450} ry={96} fill="#a95a55" />
      <path d="M-60,620 Q270,800 540,650 T1140,640" fill="none" stroke="#5a2432" strokeWidth={6} />
      {LAMPS.map((q, i) => (
        <circle
          key={q}
          cx={40 + i * 130}
          cy={q + 20}
          r={17}
          fill={i % 2 ? '#fff0b8' : '#ffd05a'}
          opacity={0.75 + 0.25 * Math.sin(t * 3 + i * 2)}
        />
      ))}
      <rect x={-400} y={-400} width={1880} height={2800} fill="#171a40" opacity={0.55 * doubt} />
      <Person
        t={t}
        x={190}
        y={1500}
        s={0.9}
        {...A}
        mood={m(17.4)}
        laugh={laugh}
        look={[doubt, 0.3]}
        armR={[mix(105, 160, laugh), mix(-190, -300, laugh)]}
      />
      <Person
        t={t}
        x={420}
        y={1470}
        s={0.9}
        {...B}
        mood={m(18.2)}
        laugh={laugh}
        look={[-doubt, 0.4]}
        armL={[mix(-105, -30, doubt), mix(-190, -290, doubt)]}
      />
      <Person
        t={t}
        x={660}
        y={1470}
        s={0.9}
        {...D}
        mood={m(19)}
        laugh={laugh}
        look={[doubt, 0.5]}
        armL={[mix(-105, -20, laugh), mix(-190, -230, laugh)]}
      />
      <Person
        t={t}
        x={890}
        y={1500}
        s={0.9}
        {...G}
        mood={m(19.8)}
        laugh={laugh}
        look={[-doubt, 0.3]}
        armR={[mix(105, 50, doubt), mix(-190, -300, doubt)]}
      />
      <Dog t={t} x={540} y={1640} s={0.98} />
      <Bubble t={t} at={17.4} x={235} y={800} lines={['Did I talk', 'too much?']} tail={-30} />
      <Bubble t={t} at={18.2} x={325} y={600} lines={['Was that', 'joke stupid?']} tail={80} />
      <Bubble t={t} at={19} x={760} y={600} lines={['Do they even', 'like me?']} tail={-70} />
      <Bubble t={t} at={19.8} x={850} y={800} lines={['Why did I', 'say that?']} tail={40} />
    </Svg>
  );
};

const cast = [A, B, D, G];
/** Everybody is alone behind a door of their own. You are in the middle. */
const House: React.FC<{ t: number }> = ({ t }) => {
  const k = ease(t, 21.4, 25.2);
  const lit = ease(t, 24.6, 26.4);
  return (
    <Svg
      bg="#0b0c1e"
      cam={[540, mix(1120, 1010, k), Math.exp(mix(Math.log(3.1), Math.log(0.78), k))]}
    >
      {Array.from({ length: 35 }, (_, i) => {
        const col = i % 5,
          row = Math.floor(i / 5),
          x = 540 + (col - 2) * 300,
          y = 1120 + (row - 3) * 430;
        const p = col === 2 && row === 3 ? YOU : cast[(col * 3 + row * 5) % 4];
        const on = clamp(lit * 1.8 - (Math.abs(col - 2) + Math.abs(row - 3)) * 0.13);
        return (
          <g key={i}>
            <rect x={x - 140} y={y - 200} width={280} height={400} rx={10} fill="#232754" />
            <rect
              x={x - 140}
              y={y - 200}
              width={280}
              height={400}
              rx={10}
              fill="#e98f4f"
              opacity={on}
            />
            <rect x={x + 34} y={y - 110} width={92} height={270} fill={C.amber} />
            <rect x={x + 38} y={y - 106} width={84} height={262} fill="#3d437f" opacity={1 - on} />
            <rect x={x - 140} y={y + 160} width={280} height={40} fill="#0f1129" />
            <Person
              t={t + i}
              x={x - 40}
              y={y + 172}
              s={0.46}
              {...p}
              seed={i + 10}
              mood={on > 0.5 ? 'smile' : 'worried'}
              look={[1 - on, 0]}
              shrink={1 - on}
            />
          </g>
        );
      })}
    </Svg>
  );
};

const Meet: React.FC<{ t: number }> = ({ t }) => {
  const glad = (i: number) => ease(t, 28.9 + i * 0.18, 29.2 + i * 0.18);
  const up = glad(3);
  return (
    <Svg bg="#14162f" cam={[540, 1150, mix(1, 1.09, ease(t, 27, 31))]}>
      <defs>
        <radialGradient id="in">
          <stop offset="0" stopColor="#ffdf95" />
          <stop offset="1" stopColor="#dc8458" />
        </radialGradient>
        <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.amber} stopOpacity=".8" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={130} y={640} width={820} height={850} fill="#0c0e22" />
      <rect x={160} y={670} width={760} height={820} fill="url(#in)" />
      <rect x={-300} y={1490} width={1680} height={900} fill="#0a0b1b" />
      <path d="M160,1490 H920 L1160,2000 H-80 Z" fill="url(#fl)" />
      {cast.map((p, i) => (
        <Person
          key={p.c}
          t={t}
          x={258 + i * 188}
          y={1475}
          s={0.86}
          {...p}
          mood={glad(i) > 0.5 ? 'smile' : 'worried'}
          look={[(1.5 - i) * 0.5, 0.6]}
          shrink={0.8 * (1 - glad(i))}
          armR={
            i === 3 ? [mix(105, 135 + 26 * Math.sin(t * 9), up), mix(-190, -500, up)] : undefined
          }
        />
      ))}
      {/* you, from behind */}
      <g transform="translate(540,1890) scale(1.12)">
        <path
          d="M-150,600 C-160,-250 -120,-352 -46,-360 L46,-360 C120,-352 160,-250 150,600 Z"
          fill="#2c3f98"
        />
        <path
          d="M-148,60 C-154,-270 -114,-350 -46,-358 M148,60 C154,-270 114,-350 46,-358"
          stroke={C.amber}
          strokeWidth={7}
          fill="none"
        />
        <rect x={-28} y={-430} width={56} height={80} fill="#b98463" />
        <ellipse cx={0} cy={-505} rx={98} ry={110} fill="#2a1c2e" />
        <path
          d="M-92,-540 C-70,-640 70,-640 92,-540"
          stroke={C.amber}
          strokeWidth={7}
          fill="none"
        />
      </g>
    </Svg>
  );
};

const HOOK = ['What do they say', 'when you', '*leave *the *room?'];

/** Film 004: what do they say when you leave the room? */
export const LeaveTheRoom: React.FC = () => {
  const t = useCurrentFrame() / 30;
  let scene: React.ReactNode;
  if (t < 3.2) {
    const z = ease(t, 2.72, 3.2),
      go = ease(t, 2.6, 2.9),
      l = ease(t, 1.45, 1.6);
    scene = (
      <Hall
        t={t}
        loud={l}
        mood={t < 1.5 ? 'worried' : 'shock'}
        look={[ease(t, 0.3, 0.45), 0.3 * (1 - ease(t, 0.3, 0.45))]}
        shrink={0.25 + 0.75 * l}
        cam={[mix(540, 382, go), mix(960, 1032, go), 1 + 0.05 * ease(t, 0, 2.7) + 24 * z * z * z]}
      />
    );
  } else if (t < 10.5) scene = <Mind t={t} />;
  else if (t < 13.7) {
    const o = ease(t, 12.5, 13.5);
    scene = (
      <Hall
        t={t}
        open={o}
        mood={t < 12.4 ? 'worried' : 'shock'}
        look={[1, 0]}
        shrink={1 - ease(t, 11.2, 12)}
        hand={ease(t, 11.6, 12.3) * (1 - ease(t, 12.6, 12.9))}
        cam={[mix(540, 740, o), mix(960, 1110, o), 1 + 0.06 * ease(t, 10.5, 12.5) + 1.6 * o * o]}
      />
    );
  } else if (t < 21.4) scene = <Room t={t} />;
  else if (t < 27) scene = <House t={t} />;
  else if (t < 31.4) scene = <Meet t={t} />;
  else scene = <Hall t={0} mood="worried" look={[0, 0.3]} shrink={0.25} />;
  const flash = t < 13.7 ? ease(t, 13.3, 13.7) : 1 - ease(t, 13.7, 14.15);
  const cut = t >= 31.4 ? 1 - ease(t, 31.4, 31.55) : 0;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {scene}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 55%, transparent 55%, rgba(5,5,18,.6) 100%), linear-gradient(rgba(5,5,18,.5), transparent 36%)',
        }}
      />
      {t >= 21.4 && t < 27 && (
        <AbsoluteFill
          style={{ background: 'linear-gradient(rgba(8,9,26,.94) 24%, transparent 40%)' }}
        />
      )}
      <AbsoluteFill style={{ background: '#fff0c9', opacity: flash }} />
      <AbsoluteFill style={{ background: '#000', opacity: cut }} />
      <Say t={t} from={0} to={2.85} still lines={HOOK} size={112} y={230} />
      <Say t={t} from={3.4} to={6.9} lines={['Your brain already', '*wrote *the *script.']} />
      <Say
        t={t}
        from={7}
        to={10.5}
        lines={['And in every version,', '*you *are *the *joke.']}
        size={90}
      />
      <Say t={t} from={10.9} to={13.2} lines={['So *open *the *door.']} />
      <Say t={t} from={14.2} to={16.7} lines={['They were laughing', '*at *the *dog.']} />
      <Say
        t={t}
        from={17.3}
        to={21.3}
        lines={['And each of them', 'is *secretly *thinking:']}
        size={88}
        y={225}
      />
      <Say t={t} from={21.7} to={24.4} lines={['Everyone is behind', '*their *own *door.']} />
      <Say
        t={t}
        from={24.5}
        to={26.95}
        lines={['People like you *more', '*than *you *think.']}
        size={90}
      />
      <Say
        t={t}
        from={27.2}
        to={31.3}
        lines={['They were wondering', 'what *YOU say', 'about *them.']}
        size={92}
      />
      {t > 24.6 && t < 26.95 && <Source>The liking gap · Psychological Science, 2018</Source>}
      <Say t={t} from={31.55} to={99} still lines={HOOK} size={112} y={230} />
    </AbsoluteFill>
  );
};
