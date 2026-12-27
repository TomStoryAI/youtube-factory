import type React from 'react';
import { AbsoluteFill } from 'remotion';
import type { CaptionPage } from '../captions/group';
import { activeCaption } from '../render/captions';
import { useCurrentFrame, useVideoConfig } from '../render/scene-time';
import type { LookTheme } from './theme';

const textShadow = '0 4px 18px rgba(0,0,0,.85), 0 0 3px rgba(0,0,0,.9)';

export const Captions: React.FC<{ pages: CaptionPage[]; theme: LookTheme }> = ({
  pages,
  theme,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const page = activeCaption(pages, frame, fps);

  // Frame 0 stays clean so a loop-back frame matches the opening frame.
  if (frame === 0 || !page) return null;

  const timeMs = (frame / fps) * 1000;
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
          top: theme.captionPosition.top,
          left: theme.captionPosition.left,
          width: theme.captionPosition.width,
          textAlign: theme.captionPosition.align,
          transform: `translateY(-50%) translateY(${(1 - enterEase) * 14}px) scale(${0.96 + 0.04 * enterEase})`,
          fontFamily: theme.font,
          fontSize: 72,
          lineHeight: 1.02,
          letterSpacing: '0.01em',
          textTransform: 'uppercase',
          color: theme.colors.caption,
          textShadow,
          opacity: enterEase,
        }}
      >
        {tokens.length > 0
          ? tokens.map((token, index) => {
              const active = index === activeIndex;
              const sinceStart = timeMs - token.startMs;
              const popT = Math.min(1, Math.max(0, sinceStart / 200));
              const pop = active ? 1 + 0.13 * Math.sin(Math.PI * popT) : 1;
              return (
                <span
                  key={`${token.text}-${index}`}
                  style={{
                    display: 'inline-block',
                    marginRight: index < tokens.length - 1 ? '0.28em' : 0,
                    transformOrigin: 'center bottom',
                    transform: active ? `scale(${pop.toFixed(3)}) translateY(-4px)` : undefined,
                    color: active ? theme.colors.captionHighlight : theme.colors.caption,
                    textShadow,
                  }}
                >
                  {token.text}
                </span>
              );
            })
          : page.text}
      </div>
    </AbsoluteFill>
  );
};
