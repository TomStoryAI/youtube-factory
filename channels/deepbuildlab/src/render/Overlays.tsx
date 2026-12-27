import type { Overlay } from '@youtube-factory/pipeline/episodes/schema';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { DISPLAY_FONT } from './fonts';
import { PALETTE } from './theme';

const positions: Record<Overlay['style'], { top: string; align: 'left' | 'center' }> = {
  hook: { top: '16%', align: 'center' },
  title: { top: '22%', align: 'center' },
  cta: { top: '30%', align: 'center' },
  label: { top: '46%', align: 'left' },
};

const sizes: Record<Overlay['style'], number> = {
  hook: 92,
  title: 84,
  cta: 76,
  label: 48,
};

/** Optional text overlays (not captions). Kept ink-on-paper to match Pine & Paper. */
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
                left: '8%',
                width: '80%',
                textAlign: position.align,
                fontFamily: DISPLAY_FONT,
                fontWeight: 800,
                fontSize: sizes[overlay.style],
                lineHeight: 1.0,
                letterSpacing: '-0.02em',
                textTransform: 'uppercase',
                color: overlay.style === 'label' ? PALETTE.inkSoft : PALETTE.ink,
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
