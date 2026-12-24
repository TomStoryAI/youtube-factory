import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { Dave } from '../cartoon/Dave';
import { Face } from '../cartoon/Face';
import { SETS } from '../cartoon/sets';
import { DISPLAY, PALETTE, TYPEWRITER } from '../cartoon/theme';
import { THINGS } from '../cartoon/things';

/** Profile picture: Dave, crowned, alarmed. */
export const Avatar: React.FC = () => (
  <AbsoluteFill>
    <svg viewBox="0 0 1080 1080" role="img" aria-label="Dave">
      <g transform="translate(0 -540)">{SETS.burst.draw()}</g>
      <g transform="translate(540 1960) scale(2.75)">
        <Dave pose="stand" face="scared" frame={10} wears={['crown']} beard={1} />
      </g>
    </svg>
  </AbsoluteFill>
);

/** Everything important sits inside the central 1235 x 338, which every device shows. */
export const Banner: React.FC = () => (
  <AbsoluteFill style={{ background: PALETTE.orange }}>
    <svg viewBox="0 0 2048 1152" role="img" aria-label="Stupid What If">
      <g transform="translate(-560 -1200) scale(2.9 1.65)">{SETS.burst.draw()}</g>
      <g transform="translate(610 735) scale(0.5)">
        <Dave pose="shrug" face="blank" frame={10} beard={2} wears={['crown']} />
      </g>
      <g transform="translate(1530 735) scale(0.42)">
        {THINGS.fridge.draw()}
        <g transform="translate(0 -230) scale(1.2)">
          <Face mood="smug" frame={10} />
        </g>
      </g>
      <g fontFamily={DISPLAY} textAnchor="middle" fill={PALETTE.ink}>
        <text x={1085} y={535} fontSize={92}>
          STUPID
        </text>
        <text
          x={1085}
          y={640}
          fontSize={92}
          fill={PALETTE.paper}
          stroke={PALETTE.ink}
          strokeWidth={16}
          paintOrder="stroke"
        >
          WHAT IF
        </text>
        <text x={1085} y={710} fontSize={33} fontFamily={TYPEWRITER}>
          Stupid questions. Serious answers.
        </text>
      </g>
    </svg>
  </AbsoluteFill>
);
