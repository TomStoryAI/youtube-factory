import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { Dave } from '../cartoon/Dave';
import { Face } from '../cartoon/Face';
import { SETS } from '../cartoon/sets';
import { DISPLAY, PALETTE } from '../cartoon/theme';
import { THINGS } from '../cartoon/things';
import { FACES, type Mood, POSES, type Pose, WEARS } from '../cartoon/words';

/** Pictures of the whole prop box, written to docs/catalog by `npm run catalog`. */
const Cell: React.FC<{ index: number; name: string; children: React.ReactNode }> = ({
  index,
  name,
  children,
}) => (
  <g transform={`translate(${(index % 7) * 280} ${Math.floor(index / 7) * 340})`}>
    <rect x={8} y={8} width={264} height={324} rx={14} fill={PALETTE.paper} />
    {children}
    <text x={140} y={314} textAnchor="middle" fontFamily={DISPLAY} fontSize={24} fill={PALETTE.ink}>
      {name}
    </text>
  </g>
);

const Sheet: React.FC<{ height: number; children: React.ReactNode }> = ({ height, children }) => (
  <AbsoluteFill style={{ background: PALETTE.mint }}>
    <svg viewBox={`0 0 1960 ${height}`} role="img" aria-label="Catalogue">
      {children}
    </svg>
  </AbsoluteFill>
);

/** Every thing once with its face, so a badly placed face is seen here first. */
export const ThingSheet: React.FC = () => (
  <Sheet height={2740}>
    {Object.entries(THINGS).map(([name, thing], index) => {
      const scale = Math.min(230 / thing.size[0], 250 / thing.size[1]);
      const [x, y, s] = thing.face;
      return (
        <Cell key={name} index={index} name={name}>
          <g transform={`translate(140 274) scale(${scale})`}>
            {thing.draw()}
            <g transform={`translate(${x} ${y}) scale(${s})`}>
              <Face mood="happy" frame={20} />
            </g>
          </g>
        </Cell>
      );
    })}
  </Sheet>
);

export const DaveSheet: React.FC = () => {
  const cells: {
    name: string;
    pose: Pose;
    face: Mood;
    wears?: string[];
    beard?: number;
    belly?: number;
  }[] = [
    ...(Object.keys(POSES) as Pose[]).map((pose) => ({ name: pose, pose, face: 'blank' as Mood })),
    ...(Object.keys(FACES) as Mood[]).map((face) => ({ name: face, pose: 'stand' as Pose, face })),
    ...Object.keys(WEARS).map((item) => ({
      name: item,
      pose: 'stand' as Pose,
      face: 'smug' as Mood,
      wears: [item],
    })),
    ...[1, 2, 3].map((beard) => ({
      name: `beard ${beard}`,
      pose: 'stand' as Pose,
      face: 'blank' as Mood,
      beard,
    })),
    ...[1, 2, 3, 4].map((belly) => ({
      name: `belly ${belly}`,
      pose: 'stand' as Pose,
      face: 'strain' as Mood,
      belly,
    })),
  ];
  return (
    <Sheet height={2060}>
      {cells.map(({ name, pose, face, wears, beard, belly }, index) => (
        <Cell key={name} index={index} name={name}>
          <g transform={`translate(140 276) scale(${belly ? 0.27 : 0.37})`}>
            <Dave
              pose={pose}
              face={face}
              frame={20}
              wears={wears}
              beard={beard}
              belly={belly}
              holds={pose === 'hold' || pose === 'eat' ? 'spoon' : undefined}
            />
          </g>
        </Cell>
      ))}
    </Sheet>
  );
};

export const SetSheet: React.FC = () => (
  <Sheet height={2760}>
    {Object.entries(SETS).map(([name, set], index) => (
      <g key={name} transform={`translate(${(index % 4) * 490} ${Math.floor(index / 4) * 920})`}>
        <svg
          x={10}
          y={10}
          width={470}
          height={836}
          viewBox="0 0 1080 1920"
          role="img"
          aria-label={name}
        >
          {set.draw()}
          <g transform="translate(540 1480)">
            <Dave pose="stand" face="blank" frame={20} />
          </g>
        </svg>
        <text
          x={245}
          y={890}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontSize={34}
          fill={PALETTE.ink}
        >
          {name}
        </text>
      </g>
    ))}
  </Sheet>
);
