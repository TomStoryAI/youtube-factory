import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { captionState } from './caption-state';
import { CAPTION_FONT } from './fonts';
import { PALETTE } from './theme';

/**
 * Spoken line on a deep teal plate at the bottom; the spoken word lights up
 * mustard. Frame 0 stays clean so the closing loop-back frame matches the
 * opening frame pixel for pixel.
 */
export const CaptionOverlay: React.FC<{ pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const state = captionState(pages, frame, fps);
  if (!state) return null;

  const { page, activeIndex } = state;
  const pageStartFrame = (page.startMs / 1000) * fps;
  const enter = Math.min(1, Math.max(0, (frame - pageStartFrame) / 4));
  const enterEase = 1 - (1 - enter) ** 3;
  const tokens = page.tokens ?? [];

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          bottom: 128,
          left: '6%',
          right: '12%',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            maxWidth: '100%',
            textAlign: 'center',
            fontFamily: CAPTION_FONT,
            fontSize: 60,
            lineHeight: 1.06,
            letterSpacing: '0.012em',
            textTransform: 'uppercase',
            color: PALETTE.cream,
            background: PALETTE.teal,
            borderRadius: 24,
            padding: '12px 26px 16px',
            border: `6px solid ${PALETTE.tealDark}`,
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
                      marginRight: index < tokens.length - 1 ? '0.26em' : 0,
                      color: active ? PALETTE.mustard : PALETTE.cream,
                      transform: active ? 'translateY(-3px)' : undefined,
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
