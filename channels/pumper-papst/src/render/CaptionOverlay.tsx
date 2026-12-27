import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';
import { activeCaption, SAFE } from '@youtube-factory/pipeline/render/captions';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { CAPTION_FONT, textShadow } from './fonts';

export const CaptionOverlay: React.FC<{ pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const page = activeCaption(pages, frame, fps);

  if (!page) return null;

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
