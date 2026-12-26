import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { type } from './kit';
import { A, B, C, D, G, Person, YOU } from './people';

/** Channel picture: half the face in the red of the head, half in the night. */
export const Avatar: React.FC = () => (
  <AbsoluteFill>
    <svg width={800} height={800} viewBox="0 0 800 800">
      <title>Unfolded Wrong</title>
      <rect width={800} height={800} fill="#1d2145" />
      <path d="M400,0 H800 V800 H400 Z" fill="#b51a30" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M400,440 L${900},${-160 + i * 260} L${900},${-40 + i * 260} Z`}
          fill="#000"
          opacity={0.18}
        />
      ))}
      <Person t={0} x={400} y={1770} s={2.65} {...YOU} mood="shock" look={[1, 0]} shrink={0.1} />
    </svg>
  </AbsoluteFill>
);

const cast = [A, G, B, D, YOU, A, D, G, B];
/** Banner: everyone behind a door of their own; the name sits in the part every device shows. */
export const Banner: React.FC = () => (
  <AbsoluteFill>
    <svg width={2560} height={1440} viewBox="0 0 2560 1440">
      <title>Unfolded Wrong</title>
      <rect width={2560} height={1440} fill="#0b0c1e" />
      {Array.from({ length: 27 }, (_, i) => {
        const col = i % 9;
        const row = Math.floor(i / 9);
        const x = 1280 + (col - 4) * 290;
        const y = 720 + (row - 1) * 470;
        const p = cast[(col + row * 4) % 9];
        return (
          <g key={i}>
            <rect
              x={x - 136}
              y={y - 220}
              width={272}
              height={440}
              rx={12}
              fill={row === 1 ? '#171a3a' : '#232754'}
            />
            {row !== 1 && (
              <g>
                <rect x={x + 36} y={y - 110} width={86} height={290} fill={C.amber} />
                <rect x={x + 41} y={y - 105} width={76} height={280} fill="#3d437f" />
                <rect x={x - 136} y={y + 178} width={272} height={42} fill="#0f1129" />
                <Person
                  t={i}
                  x={x - 38}
                  y={y + 190}
                  s={0.48}
                  {...p}
                  seed={i + 20}
                  mood="worried"
                  look={[1, 0]}
                  shrink={0.6}
                />
              </g>
            )}
          </g>
        );
      })}
      <rect y={500} width={2560} height={440} fill="#12142b" />
      <text
        x={1280}
        y={720}
        textAnchor="middle"
        {...type}
        fontSize={168}
        letterSpacing={-5}
        fill={C.cream}
      >
        Unfolded <tspan fill={C.amber}>Wrong</tspan>
      </text>
      <text
        x={1280}
        y={820}
        textAnchor="middle"
        {...type}
        fontSize={58}
        fill={C.cream}
        opacity={0.85}
      >
        The thoughts everybody has and nobody says.
      </text>
    </svg>
  </AbsoluteFill>
);
