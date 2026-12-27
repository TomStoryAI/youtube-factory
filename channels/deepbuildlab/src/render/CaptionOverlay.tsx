import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { DISPLAY_FONT } from './fonts';
import { PALETTE } from './theme';

/**
 * Caption line at the bottom of the frame: uppercase display type on a dark
 * water plate, the spoken word lights up. Frame 0 stays clean so the closing
 * loop-back frame matches the opening frame.
 */
export const CaptionOverlay: React.FC<{ pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const page = pages.find((candidate) => timeMs >= candidate.startMs && timeMs < candidate.endMs);

  if (frame === 0 || !page) return null;

  const pageStartFrame = (page.startMs / 1000) * fps;
  const enter = Math.min(1, Math.max(0, (frame - pageStartFrame) / 4));
  const enterEase = 1 - (1 - enter) ** 3;

  const tokens = page.tokens ?? [];
  let activeIndex = -1;
  for (let i = 0; i < tokens.length; i++) {
    if (timeMs >= tokens[i].startMs) activeIndex = i;
  }

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          bottom: 150,
          left: '8%',
          width: '84%',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            maxWidth: '100%',
            textAlign: 'center',
            fontFamily: DISPLAY_FONT,
            fontWeight: 800,
            fontSize: 62,
            lineHeight: 1.08,
            letterSpacing: '-0.01em',
            textTransform: 'uppercase',
            color: PALETTE.foam,
            background: PALETTE.abyss,
            borderRadius: 26,
            padding: '14px 28px',
            opacity: enterEase,
            transform: `translateY(${(1 - enterEase) * 14}px) scale(${0.96 + 0.04 * enterEase})`,
          }}
        >
          {tokens.length > 0
            ? tokens.map((token, index) => {
                const active = index === activeIndex;
                return (
                  <span
                    key={`${token.text}-${index}`}
                    style={{
                      display: 'inline-block',
                      marginRight: index < tokens.length - 1 ? '0.24em' : 0,
                      color: active ? PALETTE.sun : PALETTE.foam,
                      transform: active ? 'translateY(-2px)' : undefined,
                    }}
                  >
                    {token.text}
                  </span>
                );
              })
            : page.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
