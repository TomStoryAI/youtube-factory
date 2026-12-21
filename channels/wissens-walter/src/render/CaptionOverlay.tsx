import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';
import { activeCaption, SAFE } from '@youtube-factory/pipeline/render/captions';
import type React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CAPTION_FONT, textShadow } from './fonts';

const HIGHLIGHT = '#FFE066';

/** Word-level emphasis: the word being spoken pops and turns mustard. */
export const CaptionOverlay: React.FC<{ pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const page = activeCaption(pages, frame, fps);

  // Frame 0 stays clean so the closing loop-back frame matches the opening
  // frame pixel for pixel; the first caption appears one frame (33 ms) later.
  if (frame === 0 || !page) return null;

  const timeMs = (frame / fps) * 1000;
  // Tiny entrance pop per caption page (scale + slide up over 4 frames).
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
          top: '50%',
          transform: `translateY(-50%) translateY(${(1 - enterEase) * 14}px) scale(${0.96 + 0.04 * enterEase})`,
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
          opacity: enterEase,
        }}
      >
        {tokens.length > 0
          ? tokens.map((token, index) => {
              const active = index === activeIndex;
              const sinceStart = timeMs - token.startMs;
              // 200 ms pop: 1 -> 1.13 -> 1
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
                    color: active ? HIGHLIGHT : '#ffffff',
                    textShadow: active
                      ? `${textShadow}, 0 0 24px rgba(255,224,102,0.5)`
                      : textShadow,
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
