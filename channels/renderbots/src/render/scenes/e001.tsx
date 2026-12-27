import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { E001 } from '../../data/e001';
import { Clip, Headline, Paper, ramp, Source, usePop } from '../kit';
import { DISPLAY, MONO, PALETTE } from '../theme';

const EPISODE = '001';
const seconds = (value: number) => `${Math.round(value)} s`;

/**
 * Opening. `frame` is given from outside: the closing shot counts up to -1, so
 * the last picture of the video is the one right before the first. "BUT..."
 * lands on the spoken word at `butAt`.
 */
export const Hook: React.FC<{ frame: number; butAt?: number; title?: number }> = ({
  frame,
  butAt = Number.POSITIVE_INFINITY,
  title = 1,
}) => {
  const but = Number.isFinite(butAt) ? ramp(frame, butAt - 1, butAt + 6) : 0;
  return (
    <Paper colour={PALETTE.sky}>
      <Clip name="hero" episode={EPISODE} frame={frame} zoom={1 + 0.05 * but} />
      <div style={{ opacity: title }}>
        <Headline lines={['Sculta beat', 'Blender.']} mark={1} still size={138} top={170} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 330,
          top: 455,
          opacity: but,
          transform: `rotate(-4deg) scale(${1.7 - 0.7 * but})`,
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize: 170,
          lineHeight: 1,
          color: PALETTE.cream,
          background: PALETTE.red,
          borderRadius: 30,
          padding: '10px 40px 22px',
        }}
      >
        BUT...
      </div>
    </Paper>
  );
};

/** Last shot: "This is why..." hands over to the opening headline. */
export const Closing: React.FC<{ length: number }> = ({ length }) => {
  const frame = useCurrentFrame();
  const swap = frame >= length - 8 ? 1 : 0;
  return (
    <>
      <Hook frame={frame - length} title={swap} />
      <div style={{ opacity: 1 - swap }}>
        <Headline
          lines={['And this', 'is why...']}
          mark={1}
          colour={PALETTE.green}
          size={138}
          top={170}
        />
      </div>
    </>
  );
};

/** Who is who: the giant first, then the tiny one. Areas are true to scale. */
export const Sizes: React.FC<{ tiny?: boolean }> = ({ tiny = false }) => {
  const frame = useCurrentFrame();
  const big = 800;
  const small = big * Math.sqrt(E001.size.scultaMb / E001.size.blenderMb);
  const pop = usePop(2);
  const grow = tiny ? 1 : pop;
  const drop = ramp(frame, 4, 14);
  const label = ramp(frame, 12, 20);
  return (
    <Paper colour={PALETTE.ink}>
      <Source>Disk space, measured · to scale</Source>
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 270,
          width: big,
          height: big,
          borderRadius: 60,
          background: PALETTE.blue,
          transform: `scale(${grow})`,
          transformOrigin: '50% 100%',
          padding: 60,
          boxSizing: 'border-box',
          color: PALETTE.cream,
          fontFamily: DISPLAY,
          fontWeight: 900,
          opacity: tiny ? 0.55 : 1,
        }}
      >
        <div style={{ fontSize: 100 }}>Blender</div>
        <div style={{ fontSize: 54, fontWeight: 700, marginTop: 6 }}>the giant of 3D</div>
        <div style={{ fontSize: 180, letterSpacing: '-0.04em', lineHeight: 1.5 }}>940 MB</div>
      </div>
      {tiny ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: 110,
              top: 1150 - (1 - drop) * 900,
              width: small,
              height: small,
              borderRadius: 7,
              background: PALETTE.yellow,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 110 + small + 40,
              top: 1104,
              opacity: label,
              fontFamily: DISPLAY,
              fontWeight: 900,
              fontSize: 100,
              lineHeight: 1.1,
              color: PALETTE.yellow,
            }}
          >
            Sculta 1.7 MB
            <div style={{ fontSize: 54, fontWeight: 700, color: PALETTE.cream }}>
              a 3D tool made for AI bots
            </div>
          </div>
        </>
      ) : null}
    </Paper>
  );
};

const PROMPT = 'Build this marble machine. 11 parts. Check your own work.';

export const Prompt: React.FC = () => {
  const frame = useCurrentFrame();
  const typed = PROMPT.slice(0, Math.round(ramp(frame, 4, 48) * PROMPT.length));
  const left = usePop(30);
  const right = usePop(36);
  const chip = (name: string, colour: string, pop: number) => (
    <div
      style={{
        flex: 1,
        transform: `translateY(${(1 - pop) * 160}px) scale(${pop})`,
        background: colour,
        color: PALETTE.ink,
        borderRadius: 40,
        padding: '46px 0',
        textAlign: 'center',
        fontFamily: DISPLAY,
        fontWeight: 900,
        fontSize: 84,
      }}
    >
      {name}
    </div>
  );
  return (
    <Paper colour={PALETTE.red}>
      <Headline lines={['Same AI.', 'Same prompt.']} mark={1} colour={PALETTE.cream} />
      <div
        style={{
          position: 'absolute',
          left: 70,
          right: 70,
          top: 580,
          minHeight: 330,
          background: PALETTE.ink,
          borderRadius: 40,
          padding: 52,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 56,
          lineHeight: 1.35,
          color: PALETTE.cream,
        }}
      >
        <span style={{ color: PALETTE.yellow }}>&gt; </span>
        {typed}
        <span style={{ opacity: frame % 16 < 8 ? 1 : 0, color: PALETTE.yellow }}>▌</span>
      </div>
      <div
        style={{ position: 'absolute', left: 70, right: 70, top: 1070, display: 'flex', gap: 34 }}
      >
        {chip('Blender', PALETTE.sky, left)}
        {chip('Sculta', PALETTE.yellow, right)}
      </div>
    </Paper>
  );
};

/** Both real results, untouched, side by side. */
const Pair: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {(['orbit-blender', 'orbit-sculta'] as const).map((name, index) => (
      <div
        key={name}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 480 + index * 480,
          height: 468,
          overflow: 'hidden',
        }}
      >
        <Clip name={name} episode={EPISODE} frame={frame} zoom={1.12} />
        <div
          style={{
            position: 'absolute',
            left: 40,
            top: 26,
            fontFamily: DISPLAY,
            fontWeight: 900,
            fontSize: 60,
            color: PALETTE.ink,
            background: index === 0 ? PALETTE.sky : PALETTE.yellow,
            borderRadius: 18,
            padding: '2px 24px 6px',
          }}
        >
          {index === 0 ? 'Blender' : 'Sculta'}
        </div>
      </div>
    ))}
  </>
);

/** `from` keeps the turn going from the shot before. */
export const Checks: React.FC<{ from: number; done: boolean }> = ({ from, done }) => {
  const frame = useCurrentFrame();
  const { pass, total } = E001.checks;
  const count = done ? pass : Math.round(ramp(frame, 4, 60) * pass);
  const stamp = usePop(6);
  return (
    <Paper colour={PALETTE.ink}>
      <Headline
        lines={done ? ['Both perfect.', '3 out of 3.'] : ['We measured', 'every part']}
        mark={1}
        colour={done ? PALETTE.green : PALETTE.yellow}
      />
      <Pair frame={from + frame} />
      {[0, 1].map((index) => (
        <div
          key={index}
          style={{
            position: 'absolute',
            right: 40,
            top: 830 + index * 480,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 62,
            color: PALETTE.ink,
            background: done ? PALETTE.green : PALETTE.cream,
            borderRadius: 20,
            padding: '6px 26px',
            transform: done ? `rotate(-4deg) scale(${0.7 + 0.45 * stamp})` : undefined,
          }}
        >
          {done ? '✓ ' : ''}
          {count}/{total}
        </div>
      ))}
    </Paper>
  );
};

const Race: React.FC<{
  top: number;
  label: string;
  rows: { name: string; value: number; text: string; colour: string; outside?: boolean }[];
  start: number;
}> = ({ top, label, rows, start }) => {
  const frame = useCurrentFrame();
  const most = Math.max(...rows.map((row) => row.value));
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top }}>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 40, color: PALETTE.cream }}>
        {label}
      </div>
      {rows.map((row) => (
        <div
          key={row.name}
          style={{
            marginTop: 18,
            height: 124,
            width: `${Math.max(0.02, (row.value / most) * ramp(frame, start, start + 24)) * 100}%`,
            background: row.colour,
            borderRadius: 26,
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            position: 'relative',
            paddingLeft: 32,
            boxSizing: 'border-box',
            fontFamily: DISPLAY,
            fontWeight: 900,
            fontSize: 60,
            color: row.outside ? row.colour : PALETTE.ink,
          }}
        >
          <span
            style={{
              opacity: ramp(frame, start, start + 6),
              ...(row.outside ? { position: 'absolute', left: '100%', marginLeft: 26 } : {}),
            }}
          >
            {row.text}
          </span>
        </div>
      ))}
    </div>
  );
};

export const Speed: React.FC = () => (
  <Paper colour={PALETTE.ink}>
    <Source>Our test · middle of 3 runs each</Source>
    <Headline lines={['The tiny one', 'was faster']} mark={1} />
    <Race
      top={560}
      label="Time until done"
      start={6}
      rows={[
        {
          name: 'b',
          value: E001.seconds.blender,
          text: `Blender ${seconds(E001.seconds.blender)}`,
          colour: PALETTE.sky,
        },
        {
          name: 's',
          value: E001.seconds.sculta,
          text: `Sculta ${seconds(E001.seconds.sculta)}`,
          colour: PALETTE.yellow,
        },
      ]}
    />
    <Race
      top={980}
      label="Length of the code it wrote"
      start={26}
      rows={[
        {
          name: 'b',
          value: E001.codeKb.blender,
          text: `Blender ${E001.codeKb.blender} KB`,
          colour: PALETTE.sky,
        },
        {
          name: 's',
          value: E001.codeKb.sculta,
          text: `Sculta ${E001.codeKb.sculta} KB`,
          outside: true,
          colour: PALETTE.yellow,
        },
      ]}
    />
  </Paper>
);

/** Nothing moves here except a cursor that keeps pressing play. */
export const Frozen: React.FC<{ asked: boolean }> = ({ asked }) => {
  const frame = useCurrentFrame();
  const press = frame % 22 < 6 ? 0.86 : 1;
  const shake = frame % 22 < 8 ? Math.sin(frame * 2.4) * 9 : 0;
  return (
    <Paper colour={PALETTE.grey}>
      <Clip name="clay-hero" episode={EPISODE} frame={0} />
      <Headline
        lines={asked ? ['Now make', 'it move'] : ['So Sculta', 'wins?']}
        mark={1}
        colour={asked ? PALETTE.red : PALETTE.yellow}
      />
      <div
        style={{
          position: 'absolute',
          left: 440 + shake,
          top: 1180,
          width: 200,
          height: 200,
          borderRadius: 100,
          background: PALETTE.red,
          transform: `scale(${press})`,
          display: asked ? 'flex' : 'none',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            marginLeft: 18,
            borderLeft: `82px solid ${PALETTE.cream}`,
            borderTop: '52px solid transparent',
            borderBottom: '52px solid transparent',
          }}
        />
      </div>
    </Paper>
  );
};

/** The grey model is wiped into the finished, moving one. */
export const Handover: React.FC = () => {
  const frame = useCurrentFrame();
  const wipe = ramp(frame, 12, 34) * 100;
  return (
    <Paper colour={PALETTE.sky}>
      <Clip name="clay-hero" episode={EPISODE} frame={0} />
      <AbsoluteFill style={{ clipPath: `inset(0 ${100 - wipe}% 0 0)` }}>
        <Clip name="hero" episode={EPISODE} frame={frame} />
      </AbsoluteFill>
      {wipe > 0 && wipe < 100 ? (
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${wipe}%`,
            width: 14,
            marginLeft: -7,
            background: PALETTE.yellow,
          }}
        />
      ) : null}
      <Headline lines={['Built by Sculta', 'moved by Blender']} mark={1} size={92} />
    </Paper>
  );
};

export const Rolling: React.FC<{ clip: 'wheel' | 'drop'; lines: string[]; colour: string }> = ({
  clip,
  lines,
  colour,
}) => {
  const frame = useCurrentFrame();
  return (
    <Paper colour={PALETTE.sky}>
      <Clip name={clip} episode={EPISODE} frame={frame} zoom={1 + frame * 0.0006} />
      <Headline lines={lines} mark={1} colour={colour} />
    </Paper>
  );
};
