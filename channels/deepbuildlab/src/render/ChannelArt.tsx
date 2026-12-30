import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { DISPLAY_FONT, MONO_FONT } from './fonts';
import { Robot } from './scenes/story/Robot';
import { PALETTE } from './theme';

/** Channel avatar, 1080×1080. YouTube crops it to a circle. */
export const Avatar: React.FC = () => (
  <AbsoluteFill
    style={{ background: `linear-gradient(180deg, ${PALETTE.lagoon}, ${PALETTE.deep})` }}
  >
    <svg viewBox="0 0 1080 1080" width={1080} height={1080} aria-hidden="true">
      <circle cx={830} cy={250} r={34} fill={PALETTE.foam} opacity={0.35} />
      <circle cx={890} cy={360} r={18} fill={PALETTE.foam} opacity={0.35} />
      <circle cx={210} cy={330} r={22} fill={PALETTE.foam} opacity={0.35} />
      <Robot x={540} y={440} scale={2.35} armFront={125} armBack={35} mood="happy" kick={0} />
    </svg>
  </AbsoluteFill>
);

/** Channel banner, 2048×1152. Everything important sits in the central 1235×338. */
export const Banner: React.FC<{ tagline?: string }> = ({
  tagline = 'We test how to build with AI agents.',
}) => (
  <AbsoluteFill
    style={{
      background: `linear-gradient(180deg, ${PALETTE.lagoon}, ${PALETTE.reef} 45%, ${PALETTE.abyss})`,
    }}
  >
    <svg viewBox="0 0 2048 1152" width={2048} height={1152} aria-hidden="true">
      {[120, 520, 1010, 1500].map((x, i) => (
        <polygon
          key={x}
          points={`${x},0 ${x + 170},0 ${x + 470},1152 ${x + 90},1152`}
          fill={PALETTE.foam}
          opacity={i % 2 ? 0.05 : 0.1}
        />
      ))}
      <path
        d="M 0 960 C 300 840, 520 1010, 860 930 S 1500 850, 2048 970 L 2048 1152 L 0 1152 Z"
        fill={PALETTE.abyss}
        opacity={0.65}
      />
      <Robot x={1500} y={520} scale={1.05} tilt={-8} armFront={120} armBack={-30} mood="happy" />
    </svg>
    <div style={{ position: 'absolute', left: 420, top: 452, color: PALETTE.foam }}>
      <div
        style={{
          fontFamily: DISPLAY_FONT,
          fontWeight: 800,
          fontSize: 116,
          letterSpacing: '-0.03em',
          lineHeight: 1,
        }}
      >
        Deep Build Lab
      </div>
      <div style={{ fontFamily: MONO_FONT, fontWeight: 600, fontSize: 36, marginTop: 30 }}>
        {tagline}
      </div>
    </div>
  </AbsoluteFill>
);
