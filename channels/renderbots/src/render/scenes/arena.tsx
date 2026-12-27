import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { Img, staticFile } from 'remotion';
import tower from '../../data/e003.json';
import race from '../../data/e004.json';
import bridges from '../../data/e005.json';
import { Headline, Paper, ramp, useFilmPicture } from '../kit';
import { DISPLAY, MONO, PALETTE } from '../theme';
import { Stamp } from './e002';

/** Pictures filmed by tools/blender/arena_film.py; the data files hold the test time of every shot. */
interface Shot {
  race: number[][];
  fromEnd?: boolean;
}

/** Value at t between [time, value] pairs, held before the first and after the last. */
export function along(keys: number[][], t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t0, v0] = keys[i - 1];
    const [t1, v1] = keys[i];
    if (t <= t1) return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
  }
  return keys[keys.length - 1][1];
}

/** Test time in seconds that the current picture shows. */
export function useTestTime(shot: Shot, length: number): number {
  const frame = useCurrentFrame();
  return along(shot.race, (shot.fromEnd ? frame - length : frame) / 30);
}

export const Film: React.FC<{ episode: string; shot: string; length: number }> = ({
  episode,
  shot,
  length,
}) => {
  const picture = useFilmPicture(length);
  return (
    <Img
      src={staticFile(`clips/${episode}/${shot}/${picture}`)}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    />
  );
};

export const Plate: React.FC<{
  children: React.ReactNode;
  colour: string;
  ink?: string;
  top: number;
  left: number;
  width?: number;
  size?: number;
  mono?: boolean;
  pop?: number;
}> = ({ children, colour, ink = PALETTE.cream, top, left, width, size = 58, mono, pop = 1 }) => (
  <div
    style={{
      position: 'absolute',
      top,
      left,
      width,
      textAlign: 'center',
      opacity: Math.min(1, pop * 1.5),
      transform: `scale(${0.6 + 0.4 * pop})`,
    }}
  >
    <span
      style={{
        display: 'inline-block',
        fontFamily: mono ? MONO : DISPLAY,
        fontWeight: mono ? 700 : 900,
        fontSize: size,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color: ink,
        background: colour,
        borderRadius: size * 0.3,
        padding: `${size * 0.12}px ${size * 0.32}px ${size * 0.2}px`,
      }}
    >
      {children}
    </span>
  </div>
);

const BOTS = [
  { id: 'haiku', name: 'Haiku', colour: PALETTE.yellow, ink: PALETTE.ink },
  { id: 'opus', name: 'Opus', colour: PALETTE.red, ink: PALETTE.cream },
  { id: 'sonnet', name: 'Sonnet', colour: PALETTE.blue, ink: PALETTE.cream },
] as const;
type Bot = (typeof BOTS)[number]['id'];

// ------------------------------------------------------------------ episode 003: towers

const heightAt = (bot: Bot, t: number) => {
  const list = tower.heights[bot];
  return list[Math.min(list.length - 1, Math.max(0, Math.round(t * 10)))];
};

/** Names above the three towers and their live heights below the tables. */
const TowerPlates: React.FC<{
  shot: Shot;
  length: number;
  names?: boolean;
  heights?: number;
  best?: Bot;
}> = ({ shot, length, names = true, heights, best }) => {
  const frame = useCurrentFrame();
  const t = useTestTime(shot, length);
  return (
    <>
      {BOTS.map((bot, i) => (
        <div key={bot.id}>
          {names ? (
            <Plate top={385} left={40 + i * 335} width={330} colour={bot.colour} ink={bot.ink}>
              {bot.name}
            </Plate>
          ) : null}
          {heights !== undefined ? (
            <Plate
              top={1395}
              left={40 + i * 335}
              width={330}
              size={best === bot.id ? 88 : 66}
              mono
              colour={best === bot.id ? PALETTE.green : PALETTE.ink}
              pop={ramp(frame, heights + i * 4, heights + i * 4 + 6)}
            >
              {heightAt(bot.id, t).toFixed(1)} m
            </Plate>
          ) : null}
        </div>
      ))}
    </>
  );
};

/** One big live counter for the close shots. */
const Counter: React.FC<{ shot: Shot; length: number; bot: Bot }> = ({ shot, length, bot }) => {
  const height = heightAt(bot, useTestTime(shot, length));
  const { colour, ink, name } = BOTS.find((b) => b.id === bot) ?? BOTS[0];
  return (
    <>
      <Plate top={165} left={70} colour={colour} ink={ink} size={104}>
        {name}
      </Plate>
      <Plate top={325} left={70} colour={PALETTE.ink} size={104} mono>
        {height.toFixed(1)} m
      </Plate>
    </>
  );
};

const TowerTitle: React.FC = () => (
  <Headline lines={['3 AIs. 3 towers.', '0 survived.']} mark={1} still size={112} top={150} />
);

function e003(id: string, length: number): React.ReactNode {
  const shot = tower.shots[id as keyof typeof tower.shots];
  const plates = { shot, length };
  switch (id) {
    case '01':
      return <TowerTitle />;
    case '02':
      return (
        <>
          <Stamp text="BUT..." at={1} top={170} left={90} />
          <Stamp text="better?" at={52} top={400} left={90} colour={PALETTE.ink} />
        </>
      );
    case '03':
      return (
        <>
          <Headline lines={['24 presents.', 'No glue.']} mark={1} size={104} top={130} />
          <TowerPlates {...plates} names={false} heights={46} />
        </>
      );
    case '04':
      return (
        <>
          <Stamp text="Pick one!" at={54} top={150} left={90} colour={PALETTE.green} />
          <TowerPlates {...plates} heights={-20} />
        </>
      );
    case '05':
      return (
        <>
          <Counter {...plates} bot="haiku" />
          <Stamp text="GONE" at={35} top={500} left={90} />
        </>
      );
    case '06':
      return <Counter {...plates} bot="sonnet" />;
    case '07':
      return (
        <>
          <Counter {...plates} bot="opus" />
          <Stamp text="NO!" at={95} top={500} left={90} />
        </>
      );
    case '08':
      return (
        <>
          <Headline lines={['Started lowest.', 'Finished highest.']} mark={1} size={96} top={130} />
          <TowerPlates {...plates} heights={-20} best="sonnet" />
        </>
      );
    default:
      return <Handover length={length} title={<TowerTitle />} first="This is why..." />;
  }
}

/** Last shot: a short line, then the title of the first shot, so the loop has no visible seam. */
const Handover: React.FC<{ length: number; title: React.ReactNode; first: string }> = ({
  length,
  title,
  first,
}) =>
  useCurrentFrame() >= length - 8 ? (
    title
  ) : (
    <Headline lines={[first]} mark={0} colour={PALETTE.green} still size={112} top={165} />
  );

// ------------------------------------------------------------------ episode 004: marbles

/** Race clock with the playing speed; the time is the time of the simulation. */
const Clock: React.FC<{ shot: Shot; length: number; note?: string; top?: number }> = ({
  shot,
  length,
  note = 'slow motion',
  top = 165,
}) => (
  <>
    <Plate top={top} left={70} colour={PALETTE.ink} size={92} mono>
      {useTestTime(shot, length).toFixed(2)} s
    </Plate>
    <Plate top={top + 42} left={560} colour="rgba(27,33,64,0.78)" size={36} mono>
      {note}
    </Plate>
  </>
);

const TrackNames: React.FC<{ from?: number[] }> = ({ from = [-20, -20, -20] }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {BOTS.map((bot, i) => (
        <Plate
          key={bot.id}
          top={350 + i * 385}
          left={440}
          colour={bot.colour}
          ink={bot.ink}
          size={64}
          pop={ramp(frame, from[i], from[i] + 6)}
        >
          {bot.name}
        </Plate>
      ))}
    </>
  );
};

/** Both times at the gate, each one from the moment its marble is through. */
const PhotoFinish: React.FC<{ shot: Shot; length: number }> = ({ shot, length }) => {
  const t = useTestTime(shot, length);
  const both = [
    { name: 'Opus', time: race.seconds.opus, colour: PALETTE.red, top: 560 },
    { name: 'Sonnet', time: race.seconds.sonnet, colour: PALETTE.blue, top: 1290 },
  ];
  return (
    <>
      <Headline lines={['Photo finish!']} mark={0} still size={112} top={165} />
      <Plate top={325} left={70} colour="rgba(27,33,64,0.78)" size={34} mono>
        best of 3 tries each
      </Plate>
      {both.map(({ name, time, colour, top }) => (
        <Plate key={name} top={top} left={70} colour={colour} size={88} mono>
          {name} {Math.min(t, time).toFixed(2)}
        </Plate>
      ))}
    </>
  );
};

const RaceTitle: React.FC = () => (
  <>
    <Headline lines={['Pick a marble!']} mark={0} still size={118} top={165} />
    <TrackNames />
  </>
);

function e004(id: string, length: number): React.ReactNode {
  const shot = race.shots[id as keyof typeof race.shots] as Shot;
  switch (id) {
    case '01':
      return <RaceTitle />;
    case '02':
      return (
        <>
          <Stamp text="BUT..." at={1} top={130} left={90} />
          <Stamp text="No testing!" at={112} top={640} left={90} colour={PALETTE.ink} />
        </>
      );
    case '03':
      return (
        <>
          <Headline lines={['First one wins']} mark={0} size={112} top={165} />
          <TrackNames from={[2, 19, 34]} />
        </>
      );
    case '04':
      return <Count at={[2, 24, 46]} go={64} />;
    case '05':
    case '07':
      return (
        <>
          <Clock shot={shot} length={length} />
          <TrackNames />
        </>
      );
    case '06':
      return (
        <>
          <Clock shot={shot} length={length} />
          <Stamp text="Deep = fast" at={66} top={330} left={90} colour={PALETTE.green} />
        </>
      );
    case '08':
      return <PhotoFinish shot={shot} length={length} />;
    default:
      return <Handover length={length} title={<RaceTitle />} first="Your pick?" />;
  }
}

const Count: React.FC<{ at: number[]; go: number }> = ({ at, go }) => {
  const frame = useCurrentFrame();
  const step = at.filter((a) => frame >= a).length;
  if (frame >= go) return <Stamp text="GO!" at={go} top={150} left={90} colour={PALETTE.green} />;
  if (step === 0) return null;
  return <Stamp text={String(4 - step)} at={at[step - 1]} top={150} left={90} />;
};

// ------------------------------------------------------------------ episode 005: bridges

const BUILDERS = [
  { id: 'opus', name: 'Claude', colour: PALETTE.red, top: 852 },
  { id: 'deepseek', name: 'DeepSeek', colour: PALETTE.blue, top: 985 },
] as const;

/** Names of the two builders, with the most each bridge carries when `loads` gives the frame. */
const BridgePlates: React.FC<{ from?: number[]; loads?: number; note?: string[] }> = ({
  from = [-20, -20],
  loads,
  note,
}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {BUILDERS.map((b, i) => (
        <div key={b.id}>
          <Plate
            top={b.top}
            left={130}
            colour={b.colour}
            size={70}
            pop={ramp(frame, from[i], from[i] + 6)}
          >
            {b.name}
            {note ? `: ${note[i]}` : ''}
          </Plate>
          {loads !== undefined ? (
            <Plate
              top={b.top - 8}
              left={560}
              size={84}
              mono
              colour={b.id === 'opus' ? PALETTE.green : PALETTE.ink}
              pop={ramp(frame, loads + i * 8, loads + i * 8 + 6)}
            >
              {bridges.tonnes[b.id].toFixed(2)} t
            </Plate>
          ) : null}
        </div>
      ))}
    </>
  );
};

/** Weight of the trucks; `until` hides it when a stamp takes its place. */
const Load: React.FC<{ tonnes: string; until?: number }> = ({ tonnes, until = Infinity }) =>
  useCurrentFrame() >= until ? null : (
    <Plate top={165} left={70} colour={PALETTE.yellow} ink={PALETTE.ink} size={118} mono>
      {tonnes} t
    </Plate>
  );

const BridgeTitle: React.FC = () => (
  <>
    <Headline lines={['Who breaks first?']} mark={0} still size={92} top={165} />
    <BridgePlates />
  </>
);

function e005(id: string, length: number): React.ReactNode {
  switch (id) {
    case '01':
      return <BridgeTitle />;
    case '02':
      return (
        <>
          <Stamp text="BUT..." at={1} top={150} left={90} />
          <Stamp text="Pick one!" at={78} top={318} left={90} colour={PALETTE.green} />
          <BridgePlates />
        </>
      );
    case '03':
      return (
        <>
          <Headline lines={['Same steel.', 'No testing.']} mark={1} size={104} top={130} />
          <BridgePlates from={[2, 49]} note={['below', 'above']} />
        </>
      );
    case '04':
      return (
        <>
          <Load tonnes="10" />
          <BridgePlates />
        </>
      );
    case '05':
      return (
        <>
          <Load tonnes="20" />
          <BridgePlates />
        </>
      );
    case '06':
      return (
        <>
          <Load tonnes="22.3" />
          <BridgePlates />
        </>
      );
    case '07':
      return (
        <>
          <Load tonnes="22.3" until={64} />
          <Stamp text="SNAP" at={8} top={945} left={550} />
          <Stamp text="HOLDS!" at={64} top={150} left={90} colour={PALETTE.green} />
          <BridgePlates />
        </>
      );
    case '08':
      return (
        <>
          <Headline lines={['150 kilos.']} mark={0} size={118} top={150} />
          <Plate top={320} left={70} colour="rgba(27,33,64,0.78)" size={34} mono>
            best of 3 tries each
          </Plate>
          <BridgePlates loads={10} />
        </>
      );
    default:
      return <Handover length={length} title={<BridgeTitle />} first="25 tonnes..." />;
  }
}

const EPISODES: Record<string, (id: string, length: number) => React.ReactNode> = {
  '003': e003,
  '004': e004,
  '005': e005,
};

/** Picture and text of one shot, or null when the episode is not an arena film. */
export function arenaScene(episode: string, id: string, length: number): React.ReactNode {
  const text = EPISODES[episode];
  if (!text) return null;
  return (
    <Paper colour={PALETTE.sky}>
      <Film episode={episode} shot={id} length={length} />
      {text(id, length)}
    </Paper>
  );
}
