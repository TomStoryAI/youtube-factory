import type { TerminalLine, TerminalSceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { MONO_FONT } from '../fonts';
import { PALETTE } from '../theme';
import {
  BeatHead,
  clamp01,
  easeOut,
  enter,
  NoteChip,
  PaperBackground,
  renderSegments,
  SceneContent,
  type SceneProps,
  StarDoodle,
  segmentsLength,
} from './shared';

function countLabel(label: string, progress: number): string {
  const match = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(label);
  if (!match) return label;
  return `${Math.round(Number(match[1]) * progress)}${match[2]}`;
}

const TerminalLines: React.FC<{ lines: TerminalLine[]; timeMs: number }> = ({ lines, timeMs }) => (
  <>
    {lines.map((line, index) => {
      const total = segmentsLength(line.segments);
      const visible = timeMs >= line.atMs;
      const typingMs = Math.max(200, total * 18);
      const progress = clamp01((timeMs - line.atMs) / typingMs);
      const shownChars = Math.floor(progress * total);
      return (
        <div
          key={index}
          style={{
            opacity: visible ? 1 : 0,
            transform: `translateY(${visible ? 0 : 8}px)`,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {renderSegments(line.segments, shownChars, 'dark')}
          {visible && progress < 1 ? (
            <span style={{ color: PALETTE.yellow, opacity: 0.9 }}>▌</span>
          ) : null}
        </div>
      );
    })}
  </>
);

export const TerminalScene: React.FC<SceneProps<TerminalSceneProps>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000;

  const bar = props.bar;
  const barProgress = bar ? easeOut(clamp01((timeMs - bar.atMs) / 800)) : 0;
  const calloutStartMs = (props.lines.at(-1)?.atMs ?? 0) + 200 + (bar ? 250 : 0);

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <PaperBackground />
      <SceneContent>
        <BeatHead eyebrow={props.eyebrow} tag={props.tag} />
        <div
          style={{
            marginTop: 34,
            overflow: 'hidden',
            background: PALETTE.pineDeep,
            border: `6px solid ${PALETTE.ink}`,
            borderRadius: 28,
            boxShadow: `12px 12px 0 ${PALETTE.ink}`,
            fontFamily: MONO_FONT,
            ...enter(frame, 0, 6),
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 22,
              padding: '18px 28px',
              background: PALETTE.pine,
              borderBottom: `5px solid ${PALETTE.ink}`,
              color: PALETTE.cream,
              fontSize: 30,
              letterSpacing: '0.03em',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ display: 'inline-flex', gap: 12, flex: 'none' }}>
              {[PALETTE.red, PALETTE.yellow, PALETTE.sky].map((color) => (
                <i
                  key={color}
                  style={{
                    display: 'block',
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: color,
                    border: `3px solid ${PALETTE.ink}`,
                  }}
                />
              ))}
            </span>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {props.title}
            </span>
            {props.badge ? (
              <span
                style={{
                  background: PALETTE.yellow,
                  color: PALETTE.ink,
                  border: `3px solid ${PALETTE.ink}`,
                  padding: '4px 14px',
                  borderRadius: 10,
                  fontSize: 26,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                }}
              >
                {props.badge}
              </span>
            ) : null}
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: '28px 30px 32px',
              color: PALETTE.cream,
              fontSize: 40,
              lineHeight: 1.5,
            }}
          >
            <TerminalLines lines={props.lines} timeMs={timeMs} />
            {bar ? (
              <div
                style={{
                  marginTop: 18,
                  opacity: timeMs >= bar.atMs ? 1 : 0,
                  borderTop: '3px dashed rgba(247, 243, 234, 0.4)',
                  paddingTop: 22,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: 16,
                    fontSize: 28,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: PALETTE.snow,
                    marginBottom: 12,
                  }}
                >
                  <span>{bar.label}</span>
                  <span style={{ color: PALETTE.yellow, fontWeight: 700, fontSize: 40 }}>
                    {countLabel(bar.valueLabel, barProgress)}
                  </span>
                </div>
                <div
                  style={{
                    height: 44,
                    borderRadius: 12,
                    background: 'rgba(247, 243, 234, 0.2)',
                    border: '4px solid rgba(247, 243, 234, 0.45)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${bar.fillPct * barProgress}%`,
                      background: PALETTE.orange,
                    }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
        {props.callout ? (
          <div style={{ opacity: timeMs >= calloutStartMs ? 1 : 0 }}>
            <NoteChip
              background={PALETTE.yellow}
              style={{
                marginTop: 40,
                color: PALETTE.ink,
                fontFamily: MONO_FONT,
                fontWeight: 700,
                fontSize: 30,
                transform: 'rotate(1deg)',
              }}
            >
              {props.callout}
            </NoteChip>
          </div>
        ) : null}
      </SceneContent>
      <StarDoodle
        fill={PALETTE.pink}
        style={{ right: 96, bottom: 470, width: 48, height: 48, transform: 'rotate(8deg)' }}
      />
    </AbsoluteFill>
  );
};
