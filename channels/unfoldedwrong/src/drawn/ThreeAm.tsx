import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { Bubble, type Cam, Say, Source, Svg, type } from './kit';
import { A, B, C, clamp, D, ease, G, type Mood, mix, Person, pop, YOU } from './people';

/** Light of an old film projector: never quite steady. */
const flicker = (t: number) => 0.86 + 0.09 * Math.sin(t * 47) + 0.05 * Math.sin(t * 83);

/** The memory, 1080 x 1000. truth: what the others were really thinking about. */
const Classroom: React.FC<{ t: number; truth?: boolean; since?: number }> = ({
  t,
  truth,
  since = 0,
}) => {
  const others: Mood = truth ? 'worried' : 'laugh';
  const laugh = truth ? 0 : 1;
  const u = t - since;
  return (
    <g>
      <rect width={1080} height={1000} fill={truth ? '#e2b577' : '#7f9d8f'} />
      <rect x={300} y={110} width={740} height={330} rx={8} fill="#6b4a36" />
      <rect x={318} y={128} width={704} height={294} fill="#23493f" />
      <text
        x={670}
        y={270}
        textAnchor="middle"
        {...type}
        fontSize={76}
        fill="#dfeee2"
        opacity={truth ? 0.25 : 0.7}
      >
        2 + 2 = 4
      </text>
      <rect y={800} width={1080} height={200} fill={truth ? '#a9683f' : '#5b6b62'} />
      <Person
        t={t}
        x={480}
        y={850}
        s={0.62}
        {...A}
        mood={others}
        laugh={laugh}
        look={truth ? [-1, -0.4] : [-1, 0]}
        armL={laugh ? [-190, -330] : undefined}
      />
      <Person
        t={t}
        x={640}
        y={850}
        s={0.62}
        {...B}
        mood={others}
        laugh={laugh}
        look={truth ? [0.3, -1] : [-1, 0]}
      />
      <Person
        t={t}
        x={890}
        y={930}
        s={0.92}
        {...G}
        mood={truth ? 'calm' : 'shock'}
        look={truth ? [0.6, -1] : [-1, 0]}
      />
      <Person
        t={t}
        x={215}
        y={940}
        s={0.86}
        {...YOU}
        mood={truth ? 'worried' : 'shock'}
        look={[1, 0]}
        shrink={truth ? 0.2 : ease(u, 0.6, 0.9)}
      />
      <Person
        t={t}
        x={745}
        y={990}
        s={0.62}
        {...D}
        mood={others}
        laugh={laugh}
        look={truth ? [-0.4, 1] : [-1, 0]}
        armL={laugh ? [-190, -330] : undefined}
      />
      {!truth && (
        <Bubble t={u} at={0.1} x={255} y={260} lines={['Thanks,', 'MOM.']} tail={-20} said />
      )}
      {truth && (
        <g>
          <Bubble t={t} at={22} x={330} y={330} lines={["I'm hungry."]} tail={100} />
          <Bubble t={t} at={22.6} x={620} y={200} lines={['Is my hair', 'weird?']} tail={10} />
          <Bubble t={t} at={23.2} x={900} y={290} lines={['Did I lock', 'my car?']} tail={0} />
        </g>
      )}
    </g>
  );
};

/** Your bed from above. film: the blanket becomes a cinema screen. */
const Bed: React.FC<{
  t: number;
  mood: Mood;
  look?: [number, number];
  film?: number;
  clock: string;
  cam?: Cam;
}> = ({ t, mood, look = [0, 0], film = 0, clock, cam }) => (
  <Svg cam={cam} bg="#0b0d22">
    <defs>
      <radialGradient id="moon" cx=".5" cy=".42">
        <stop offset="0" stopColor="#2f3778" />
        <stop offset="1" stopColor="#0d0f26" />
      </radialGradient>
      <linearGradient id="quilt" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a4f9c" />
        <stop offset="1" stopColor="#23265a" />
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="40" />
      </filter>
      <clipPath id="onquilt">
        <rect width={1080} height={1000} rx={36} />
      </clipPath>
    </defs>
    <rect x={-400} y={-400} width={1880} height={2800} fill="url(#moon)" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      <rect
        key={i}
        x={-300 + i * 230}
        y={-400}
        width={4}
        height={2800}
        fill="#000"
        opacity={0.22}
      />
    ))}
    <rect x={150} y={650} width={680} height={1500} rx={44} fill="#070818" opacity={0.6} />
    <rect x={130} y={630} width={680} height={1500} rx={44} fill="#5a3b4c" />
    <rect x={160} y={690} width={620} height={1500} rx={30} fill="#aab1dd" />
    <rect x={215} y={735} width={510} height={280} rx={90} fill="#dfe4ff" />
    <rect x={245} y={760} width={450} height={225} rx={80} fill="#c5ccf2" />
    <Person t={t} x={470} y={1510} s={1.22} {...YOU} mood={mood} look={look} />
    <path d="M140,1090 Q300,1050 470,1086 T800,1080 V2300 H140 Z" fill="url(#quilt)" />
    <path
      d="M140,1090 Q300,1050 470,1086 T800,1080 V1146 Q640,1112 470,1150 T140,1156 Z"
      fill="#7d83cf"
    />
    {[355, 585].map((x) => (
      <g key={x}>
        <circle cx={x} cy={1112} r={34} fill={YOU.skin} />
        <path
          d={`M${x - 12},1100 v28 M${x + 6},1098 v30`}
          stroke="#000"
          opacity={0.2}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </g>
    ))}
    {/* bedside table with the clock */}
    <rect x={826} y={760} width={300} height={300} rx={20} fill="#4a3040" />
    <rect x={842} y={820} width={176} height={104} rx={20} fill="#0a0a14" />
    <text x={930} y={894} textAnchor="middle" {...type} fontSize={66} fill={C.red}>
      {clock}
    </text>
    <circle cx={930} cy={876} r={170} fill={C.red} opacity={0.12} filter="url(#glow)" />
    {film > 0 && (
      <g opacity={film * flicker(t)}>
        <rect
          x={110}
          y={1150}
          width={720}
          height={640}
          rx={40}
          fill="#fff3cf"
          opacity={0.6}
          filter="url(#glow)"
        />
        <ellipse
          cx={470}
          cy={900}
          rx={260}
          ry={200}
          fill="#fff3cf"
          opacity={0.28}
          filter="url(#glow)"
        />
        <g transform="translate(168,1190) scale(.56)">
          <g clipPath="url(#onquilt)">
            <Classroom t={t} since={t < 10 ? 0.75 : 28.6} />
          </g>
        </g>
      </g>
    )}
  </Svg>
);

const Seat: React.FC<{ x: number; y: number; s: number; back?: boolean }> = ({ x, y, s, back }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-92} y={-220} width={184} height={250} rx={46} fill={back ? '#2a0912' : '#a32338'} />
    {!back && <rect x={-70} y={-200} width={140} height={190} rx={34} fill="#c33a4c" />}
    <rect x={-104} y={-50} width={208} height={90} rx={26} fill={back ? '#1d060d' : '#7d182b'} />
  </g>
);

/** The film plays, rewinds and plays again, closer every time. */
const PLAYS = [
  [3.2, 5.7],
  [6.1, 7.5],
  [7.8, 8.7],
  [8.9, 12.5],
];
const Screen: React.FC<{ t: number }> = ({ t }) => {
  let n = 0;
  while (n < 3 && t >= PLAYS[n + 1][0]) n++;
  const [from, to] = PLAYS[n];
  const rewind = t > to;
  const local = rewind ? (1 - (t - to) / 0.4) * 1.5 : t - from;
  const zoom = [1, 1.45, 2, 1][n];
  const back = ease(t, 9.5, 11.6);
  const count = Math.round(Math.exp(mix(0, Math.log(4812), ease(t, 3.2, 9.3))));
  return (
    <Svg bg="#0a0409" cam={[540, mix(1060, 1230, back), mix(1, 0.7, back)]}>
      <defs>
        <clipPath id="screen">
          <rect x={50} y={650} width={980} height={908} rx={14} />
        </clipPath>
        <filter id="g2">
          <feGaussianBlur stdDeviation="60" />
        </filter>
      </defs>
      <rect
        x={20}
        y={620}
        width={1040}
        height={980}
        fill="#ffe9b8"
        opacity={0.35 * flicker(t)}
        filter="url(#g2)"
      />
      <g clipPath="url(#screen)">
        <g
          opacity={flicker(t)}
          transform={`translate(50,650) scale(.9074) translate(230,300) scale(${zoom}) translate(-230,${n === 0 || n === 3 ? -300 : -420})`}
        >
          <Classroom t={local + 4} since={4} />
        </g>
        <rect x={50} y={650} width={980} height={908} fill="#c98a3a" opacity={0.13} />
        {rewind &&
          [0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              x={50}
              y={650 + ((i * 197 + t * 2600) % 908)}
              width={980}
              height={26}
              fill="#fff"
              opacity={0.55}
            />
          ))}
        {rewind && (
          <text
            x={540}
            y={1150}
            textAnchor="middle"
            {...type}
            fontSize={210}
            fill="#fff"
            opacity={0.9}
          >
            ◀◀
          </text>
        )}
        <rect x={50 + ((t * 311) % 980)} y={650} width={3} height={908} fill="#fff" opacity={0.3} />
      </g>
      {/* curtains */}
      {[-1, 1].map((k) =>
        [0, 1, 2, 3, 4].map((i) => (
          <rect
            key={`${k}${i}`}
            x={540 + k * (560 + i * 90) - 48}
            y={300}
            width={96}
            height={1500}
            rx={40}
            fill={i % 2 ? '#5d1020' : '#7a1629'}
          />
        )),
      )}
      <text
        x={540}
        y={1650}
        textAnchor="middle"
        {...type}
        fontSize={58}
        fill={C.amber}
        opacity={1 - back}
      >{`REPLAY ${count.toLocaleString('en-US')}`}</text>
      {/* seats from behind, you in the middle */}
      {back > 0 &&
        [0, 1, 2].map((r) => (
          <g key={r}>
            {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((c) => (
              <Seat
                key={c}
                back
                x={540 + c * (190 + r * 24)}
                y={1890 + r * 190}
                s={0.9 + r * 0.12}
              />
            ))}
            {r === 1 && (
              <g>
                <ellipse cx={540} cy={1820} rx={74} ry={84} fill="#1b1020" />
                <path
                  d="M472,1800 C486,1716 594,1716 608,1800"
                  stroke="#ffe3a4"
                  strokeWidth={6}
                  fill="none"
                  opacity={flicker(t)}
                />
              </g>
            )}
          </g>
        ))}
    </Svg>
  );
};

/** The audience, seen from the screen. Everybody else stayed away. */
const Empty: React.FC<{ t: number }> = ({ t }) => {
  const k = ease(t, 12.9, 15.6);
  const light = flicker(t);
  const look = t < 13.6 ? 0 : t < 14.3 ? -1 : t < 15 ? 1 : 0;
  return (
    <Svg
      bg="#12060c"
      cam={[540, mix(1105, 1060, k), Math.exp(mix(Math.log(2.6), Math.log(0.86), k))]}
    >
      <defs>
        <radialGradient id="room2" cy=".55">
          <stop offset="0" stopColor="#5b1a2a" />
          <stop offset="1" stopColor="#12060c" />
        </radialGradient>
      </defs>
      <rect x={-400} y={-300} width={1880} height={2600} fill="url(#room2)" />
      <path d="M540,560 L-500,2300 H1580 Z" fill="#ffe9b8" opacity={0.1 * light} />
      <circle cx={540} cy={560} r={26} fill="#fff3cf" opacity={light} />
      {[0, 1, 2, 3, 4, 5].map((r) => {
        const s = 0.62 + r * 0.12;
        const y = 860 + r * 185;
        return (
          <g key={r}>
            {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((c) => (
              <Seat key={c} x={540 + c * 235 * s} y={y} s={s} />
            ))}
            {r === 2 && (
              <Person
                t={t}
                x={540}
                y={y + 178}
                s={0.6}
                {...YOU}
                mood="worried"
                look={[look, -0.2]}
                shrink={0.6}
                armL={[-60, -230]}
                armR={[60, -230]}
              />
            )}
            {r === 2 && (
              <rect
                x={540 - 104 * s}
                y={y - 22 * s}
                width={208 * s}
                height={170}
                rx={20}
                fill="#7d182b"
              />
            )}
          </g>
        );
      })}
      <rect
        x={-400}
        y={-300}
        width={1880}
        height={2600}
        fill="#0a0414"
        opacity={0.3 * (1.15 - light)}
      />
    </Svg>
  );
};

const FILMS = [
  '“You too!”',
  'Reply ALL',
  'Wrong name',
  'Waved at nobody',
  'Voice crack',
  'Pushed. Said PULL.',
];
const cast = [A, B, D, G];
/** A whole street awake at 3 AM, every window with its own film. */
const Street: React.FC<{ t: number }> = ({ t }) => {
  const k = ease(t, 17.4, 20.8);
  return (
    <Svg
      bg="#0a0c22"
      cam={[540, mix(1190, 1120, k), Math.exp(mix(Math.log(1.75), Math.log(0.72), k))]}
    >
      {Array.from({ length: 28 }, (_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = 540 + (col - 1.5) * 390;
        const y = 1190 + (row - 3) * 430;
        const f = flicker(t + i * 1.7);
        const word = FILMS[(i * 5 + row) % 6];
        return (
          <g key={i}>
            <rect
              x={x - 195}
              y={y - 215}
              width={390}
              height={430}
              fill={(col + row) % 2 ? '#1c2150' : '#20265a'}
            />
            <rect x={x - 168} y={y - 180} width={336} height={350} rx={12} fill="#0d0f28" />
            <rect x={x - 156} y={y - 168} width={312} height={326} rx={6} fill="#43407c" />
            <path
              d={`M${x - 140},${y - 96} L${x + 140},${y - 96} L${x + 56},${y + 60} L${x - 56},${y + 60} Z`}
              fill="#fff1c4"
              opacity={0.3 * f}
            />
            <svg x={x - 156} y={y - 168} width={312} height={326} viewBox="0 0 312 326">
              <title>window</title>
              <Person
                t={t + i}
                x={156}
                y={522}
                s={0.56}
                {...cast[(col + row * 3) % 4]}
                seed={i + 5}
                mood="worried"
                look={[0, -1]}
                shrink={0.5}
              />
            </svg>
            <rect
              x={x - 146}
              y={y - 160}
              width={292}
              height={72}
              rx={8}
              fill="#ffeec2"
              opacity={f}
            />
            <text
              x={x}
              y={y - 112}
              textAnchor="middle"
              {...type}
              fontSize={Math.min(44, 480 / word.length)}
              fill="#4a2030"
            >
              {word}
            </text>
          </g>
        );
      })}
    </Svg>
  );
};

const Truth: React.FC<{ t: number }> = ({ t }) => (
  <Svg
    bg="#2a1712"
    cam={[
      540,
      960 + 90 * (1 - 1 / mix(1, 1.05, ease(t, 21.4, 26))),
      mix(1, 1.05, ease(t, 21.4, 26)),
    ]}
  >
    <defs>
      <clipPath id="s3">
        <rect x={-10} y={600} width={1100} height={1000} />
      </clipPath>
    </defs>
    <rect x={-100} y={-100} width={1280} height={2200} fill="#3a2018" />
    <g clipPath="url(#s3)">
      <g transform="translate(0,600)">
        <Classroom t={t} truth />
      </g>
    </g>
  </Svg>
);

const HOOK = ['Why does your', 'brain show you', '*THIS *at *3 *AM?'];

/** Film 005: the embarrassing memory at three in the morning. */
export const ThreeAm: React.FC = () => {
  const t = useCurrentFrame() / 30;
  let scene: React.ReactNode;
  if (t < 3.2) {
    const z = ease(t, 2.72, 3.2);
    const go = ease(t, 2.6, 2.9);
    scene = (
      <Bed
        t={t}
        clock="3:00"
        mood="shock"
        film={ease(t, 0.6, 0.7)}
        look={[0, ease(t, 0.65, 0.8) * 0.9]}
        cam={[mix(540, 514, go), mix(960, 900, go), 1 + 0.05 * ease(t, 0, 2.7) + 26 * z ** 3]}
      />
    );
  } else if (t < 12.5) scene = <Screen t={t} />;
  else if (t < 17.2) scene = <Empty t={t} />;
  else if (t < 21.4) scene = <Street t={t} />;
  else if (t < 26) scene = <Truth t={t} />;
  else if (t < 29.75) {
    const on = ease(t, 28.6, 28.68);
    scene = (
      <Bed
        t={t}
        clock={t < 28.4 ? '3:00' : '3:01'}
        mood={t < 27 ? 'smile' : t < 28.62 ? 'sleep' : 'shock'}
        film={on}
        look={[0, on]}
        cam={[540, 960, mix(1.06, 1.05, ease(t, 26, 28.6))]}
      />
    );
  } else scene = <Bed t={0} clock="3:00" mood="shock" />;
  const dark = t >= 17.2 && t < 21.4;
  const flash = t < 3.2 || t >= 26 ? 0 : t < 21.4 ? 1 - ease(t, 3.2, 3.5) : 1 - ease(t, 21.4, 21.9);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {scene}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 55%, transparent 55%, rgba(5,5,18,.6) 100%), linear-gradient(rgba(5,5,18,${dark ? 0.96 : 0.6}) ${dark ? 24 : 0}%, transparent 38%)`,
        }}
      />
      <AbsoluteFill style={{ background: '#fff0c9', opacity: clamp(flash) }} />
      <Say t={t} from={0} to={2.85} still lines={HOOK} size={100} y={225} />
      <Say t={t} from={3.6} to={6.4} lines={['The *worst *second', 'of your life.']} />
      <Say t={t} from={6.6} to={9.4} lines={['On repeat.', '*For *years.']} />
      <Say t={t} from={10} to={12.4} lines={['So *who *else', 'is watching?']} />
      <Say t={t} from={14.5} to={17.1} lines={['*Nobody.', 'Just you.']} size={120} />
      <Say
        t={t}
        from={17.6}
        to={21.2}
        lines={['Everyone else is stuck', '*in *their *own *film.']}
        size={86}
      />
      <Say
        t={t}
        from={21.7}
        to={25.9}
        lines={['People notice your', 'mistakes *less', '*than *you *think.']}
        size={92}
        y={205}
      />
      {t > 22.6 && t < 25.9 && (
        <Source bottom={225}>The spotlight effect · Gilovich et al., 2000</Source>
      )}
      <Say t={t} from={26.3} to={28.4} lines={['You can', '*let *it *go *now.']} />
      <Say t={t} from={28.7} to={29.75} still lines={['Your brain:', '*“One *more *time.”']} />
      <Say t={t} from={29.75} to={99} still lines={HOOK} size={100} y={225} />
      {t > 0.55 && t < 1.15 && (
        <div
          style={{
            position: 'absolute',
            left: 640,
            top: 1040,
            ...type,
            fontSize: 70,
            color: C.amber,
            transform: `rotate(-9deg) scale(${pop(t, 0.55)})`,
          }}
        >
          CLICK
        </div>
      )}
    </AbsoluteFill>
  );
};
