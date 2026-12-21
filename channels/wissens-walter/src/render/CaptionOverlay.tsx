import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CaptionPage } from '../captions/group';
import { activeCaption, SAFE } from './captions';
import { CAPTION_FONT, textShadow } from './fonts';

export const CaptionOverlay: React.FC<{ pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const page = activeCaption(pages, frame, fps);

  // Frame 0 stays clean so the closing loop-back frame matches the opening
  // frame pixel for pixel; the first caption appears one frame (33 ms) later.
  if (frame === 0 || !page) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          top: '50%',
          transform: 'translateY(-50%)',
          left: '6%',
          width: `${SAFE.maxWidthPercent - 12}%`,
          textAlign: 'center',
          fontFamily: CAPTION_FONT,
          fontSize: 72,
          lineHeight: 1.02,
          letterSpacing: '0.01em',
          textTransform: 'uppercase',
          color: '#ffffff',
          textShadow,
        }}
      >
        {page.text}
      </div>
    </AbsoluteFill>
  );
};
