import type { Overlay } from '@youtube-factory/pipeline/episodes/schema';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { CAPTION_FONT, textShadow } from './fonts';

const positions: Record<Overlay['style'], { top: string; align: 'left' | 'center' }> = {
  hook: { top: '24%', align: 'center' },
  title: { top: '30%', align: 'center' },
  cta: { top: '38%', align: 'center' },
  label: { top: '58%', align: 'left' },
};

const sizes: Record<Overlay['style'], number> = {
  hook: 92,
  title: 84,
  cta: 76,
  label: 52,
};

export const Overlays: React.FC<{ overlays: Overlay[] }> = ({ overlays }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {overlays
        .filter((overlay) => time >= overlay.start && time < overlay.end)
        .map((overlay, index) => {
          const position = positions[overlay.style];
          return (
            <div
              key={`${overlay.text}-${index}`}
              style={{
                position: 'absolute',
                top: position.top,
                left: '6%',
                width: '76%',
                textAlign: position.align,
                fontFamily: CAPTION_FONT,
                fontSize: sizes[overlay.style],
                lineHeight: 1.02,
                letterSpacing: '0.01em',
                textTransform: 'uppercase',
                color: overlay.style === 'label' ? '#d4af5a' : '#f5f0e6',
                textShadow,
                whiteSpace: 'pre-line',
              }}
            >
              {overlay.text}
            </div>
          );
        })}
    </AbsoluteFill>
  );
};
