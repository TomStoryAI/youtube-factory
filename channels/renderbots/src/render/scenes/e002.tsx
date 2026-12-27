import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import film from '../../data/e002.json';
import { Headline, Paper, ramp, Source, useFilmPicture, usePop } from '../kit';
import { DISPLAY, MONO, PALETTE } from '../theme';

const LANES = [
  { name: 'Haiku', size: 'small', colour: PALETTE.yellow, ink: PALETTE.ink },
  { name: 'Opus', size: 'big', colour: PALETTE.red, ink: PALETTE.cream },
  { name: 'Sonnet', size: 'in between', colour: PALETTE.blue, ink: PALETTE.cream },
];
type ShotId = keyof typeof film.shots;

/** Race time in seconds at a moment of the shot; the same table drives the Blender camera. */
export function raceTime(shot: ShotId, seconds: number): number {
  const keys = film.shots[shot].race;
  if (seconds <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t0, v0] = keys[i - 1];
    const [t1, v1] = keys[i];
    if (seconds <= t1) return v0 + ((v1 - v0) * (seconds - t0)) / (t1 - t0);
  }
  return keys[keys.length - 1][1];
}

const Film: React.FC<{ shot: ShotId; length: number }> = ({ shot, length }) => {
  const picture = useFilmPicture(length);
  return (
    <Img
      src={staticFile(`clips/002/${shot}/${picture}`)}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    />
  );
};

/** Race clock. It stops at `stop`, the measured time of the marble in the picture. */
const Clock: React.FC<{ shot: ShotId; note: string; stop?: number; colour?: string }> = ({
  shot,
  note,
  stop = Number.POSITIVE_INFINITY,
  colour = PALETTE.cream,
}) => {
  const now = raceTime(shot, useCurrentFrame() / 30);
  const stopped = now >= stop;
  return (
    <div style={{ position: 'absolute', top: 290, left: 70, display: 'flex', gap: 20 }}>
      <span
        style={{
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 92,
          lineHeight: 1,
          width: 370,
          textAlign: 'center',
          color: stopped ? PALETTE.ink : PALETTE.cream,
          background: stopped ? colour : PALETTE.ink,
          borderRadius: 22,
          padding: '14px 0 20px',
        }}
      >
        {Math.min(now, stop).toFixed(1)} s
      </span>
      <span
        style={{
          alignSelf: 'center',
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 36,
          color: PALETTE.cream,
          background: 'rgba(27,33,64,0.78)',
          borderRadius: 12,
          padding: '7px 16px',
        }}
      >
        {note}
      </span>
    </div>
  );
};

export const Stamp: React.FC<{
  text: string;
  at: number;
  top: number;
  left: number;
  colour?: string;
}> = ({ text, at, top, left, colour = PALETTE.red }) => {
  const pop = ramp(useCurrentFrame(), at - 1, at + 6);
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left,
        opacity: pop,
        transform: `rotate(-4deg) scale(${1.7 - 0.7 * pop})`,
        fontFamily: DISPLAY,
        fontWeight: 900,
        fontSize: 150,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color: PALETTE.cream,
        background: colour,
        borderRadius: 30,
        padding: '10px 40px 22px',
      }}
    >
      {text}
    </div>
  );
};

/** Name plates under the three boards. `from` is the frame at which each one lands. */
const Names: React.FC<{ from?: number[]; sizes?: number[] }> = ({
  from = [-20, -20, -20],
  sizes,
}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {LANES.map((lane, index) => {
        const pop = ramp(frame, from[index], from[index] + 7);
        const second = sizes ? ramp(frame, sizes[index], sizes[index] + 6) : 0;
        return (
          <div
            key={lane.name}
            style={{
              position: 'absolute',
              top: 350,
              left: 40 + index * 340,
              width: 320,
              textAlign: 'center',
              opacity: pop,
              transform: `translateY(${(1 - pop) * -60}px)`,
              fontFamily: DISPLAY,
              fontWeight: 900,
            }}
          >
            <span
              style={{
                display: 'inline-block',
                fontSize: 62,
                lineHeight: 1,
                color: lane.ink,
                background: lane.colour,
                borderRadius: 18,
                padding: '8px 22px 14px',
              }}
            >
              {lane.name}
            </span>
            {sizes ? (
              <div
                style={{
                  marginTop: 130,
                  fontSize: 50,
                  color: PALETTE.ink,
                  opacity: second,
                  transform: `scale(${0.7 + 0.3 * second})`,
                }}
              >
                {lane.size}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
};

const HookTitle: React.FC = () => (
  <Headline lines={['Opus lost.']} mark={0} colour={PALETTE.red} still size={150} top={150} />
);

/** Last shot: the result, then the rewound race runs into the first picture. */
const Closing: React.FC<{ length: number }> = ({ length }) => {
  const frame = useCurrentFrame();
  const swap = frame >= length - 8;
  const why = frame >= length - 49;
  const pop = usePop(0);
  return (
    <>
      <Film shot="11" length={length} />
      {swap ? <HookTitle /> : null}
      {why && !swap ? (
        <Headline
          lines={['This is why...']}
          mark={0}
          colour={PALETTE.green}
          still
          size={118}
          top={165}
        />
      ) : null}
      {why ? (
        <Names />
      ) : (
        <AbsoluteFill style={{ background: 'rgba(27,33,64,0.8)' }}>
          <Headline lines={['Slowest', 'wins.']} mark={1} />
          {[
            { lane: LANES[2], time: film.seconds.sonnet },
            { lane: LANES[1], time: film.seconds.opus },
          ].map(({ lane, time }, index) => (
            <div
              key={lane.name}
              style={{
                position: 'absolute',
                left: 70,
                top: 600 + index * 330,
                width: 880 * (time / film.seconds.sonnet) * pop,
                height: 270,
                boxSizing: 'border-box',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                background: lane.colour,
                borderRadius: 40,
                padding: '26px 44px',
                fontFamily: DISPLAY,
                fontWeight: 900,
                color: lane.ink,
              }}
            >
              <div style={{ fontSize: 64, lineHeight: 1.1 }}>{lane.name}</div>
              <div style={{ fontSize: 130, lineHeight: 1.05 }}>{time.toFixed(1)} s</div>
            </div>
          ))}
          <div
            style={{
              position: 'absolute',
              left: 70,
              top: 1270,
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 36,
              color: PALETTE.cream,
            }}
          >
            best of 3 tries each
          </div>
        </AbsoluteFill>
      )}
    </>
  );
};

export function e002(id: string, length: number): React.ReactNode {
  const shot = id as ShotId;
  const picture = <Film shot={shot} length={length} />;
  const on = (children: React.ReactNode) => (
    <Paper colour={PALETTE.sky}>
      {picture}
      {children}
    </Paper>
  );
  switch (id) {
    case '01':
      return on(
        <>
          <HookTitle />
          <Names />
        </>,
      );
    case '02':
      return on(
        <>
          <Stamp text="BUT..." at={1} top={170} left={90} />
          <Stamp text="Too fast!" at={62} top={400} left={90} colour={PALETTE.ink} />
        </>,
      );
    case '03':
      return on(
        <>
          <Headline lines={['Who is who']} size={118} top={165} />
          <Names from={[0, 27, 47]} sizes={[76, 100, 111]} />
        </>,
      );
    case '04':
      return on(
        <>
          <Headline lines={['Slowest wins']} mark={0} size={118} top={165} />
          <Names />
        </>,
      );
    case '05':
      return on(
        <>
          <Headline lines={['Reach the cup']} mark={0} size={110} top={165} />
          <Stamp text="No testing!" at={54} top={390} left={70} />
        </>,
      );
    case '06':
      return on(
        <>
          <Stamp text="GO!" at={0} top={150} left={70} colour={PALETTE.green} />
          <Names />
        </>,
      );
    case '07':
      return on(
        <>
          <Source>Haiku · real speed</Source>
          <Stamp text="STUCK" at={33} top={230} left={90} />
        </>,
      );
    case '08':
      return on(
        <>
          <Clock shot={shot} note="6x speed" />
          <Headline lines={['Same idea?']} size={90} top={165} />
          <Lanes />
        </>,
      );
    case '09':
      return on(
        <>
          <Headline lines={['Opus is in']} mark={0} colour={PALETTE.red} size={104} top={150} />
          <Clock shot={shot} note="slow motion" stop={film.seconds.opus} colour={PALETTE.red} />
        </>,
      );
    case '10':
      return on(
        <>
          <Rolling />
          <Clock
            shot={shot}
            note="slow motion"
            stop={film.seconds.sonnet}
            colour={PALETTE.yellow}
          />
          <Stamp text="WINNER!" at={78} top={470} left={90} colour={PALETTE.green} />
        </>,
      );
    case '11':
      return <Closing length={length} />;
    default:
      throw new Error(`episode 002 has no picture for shot ${id}`);
  }
}

/** Small lane dots for the shot in which the clock needs the room of the name plates. */
const Lanes: React.FC = () => (
  <>
    {LANES.map((lane, index) => (
      <div
        key={lane.name}
        style={{
          position: 'absolute',
          top: 1400,
          left: 40 + index * 340,
          width: 320,
          textAlign: 'center',
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize: 44,
        }}
      >
        <span
          style={{
            color: lane.ink,
            background: lane.colour,
            borderRadius: 14,
            padding: '4px 18px 8px',
          }}
        >
          {lane.name}
        </span>
      </div>
    ))}
  </>
);

/** Changes with the arrival, in the same frame in which the clock stops. */
const Rolling: React.FC = () => {
  const home = raceTime('10', useCurrentFrame() / 30) >= film.seconds.sonnet;
  return (
    <Headline
      lines={[home ? 'Sonnet wins' : 'Still rolling...']}
      mark={0}
      colour={home ? PALETTE.yellow : PALETTE.blue}
      still={home}
      size={104}
      top={150}
    />
  );
};
