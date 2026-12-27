import type React from 'react';
import { AbsoluteFill } from 'remotion';
import type { Overlay } from '../episodes/schema';
import { useCurrentFrame, useVideoConfig } from '../render/scene-time';
import type { LookTheme } from './theme';

const textShadow = '0 4px 18px rgba(0,0,0,.85), 0 0 3px rgba(0,0,0,.9)';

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

export const Overlays: React.FC<{ overlays: Overlay[]; theme: LookTheme }> = ({
  overlays,
  theme,
}) => {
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
                width: '88%',
                textAlign: position.align,
                fontFamily: theme.font,
                fontSize: sizes[overlay.style],
                lineHeight: 1.02,
                letterSpacing: '0.01em',
                textTransform: 'uppercase',
                color:
                  overlay.style === 'label' ? theme.colors.overlayAccent : theme.colors.overlay,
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
