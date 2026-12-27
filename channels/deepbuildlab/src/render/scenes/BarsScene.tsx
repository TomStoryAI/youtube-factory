import type { BarsSceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { DISPLAY_FONT, MONO_FONT } from '../fonts';
import { PALETTE } from '../theme';
import {
  BeatHead,
  clamp01,
  easeOut,
  enter,
  msToFrame,
  PaperBackground,
  SceneContent,
  type SceneProps,
  StarDoodle,
} from './shared';

function TitleWithMarker({ title, highlightWord }: { title: string; highlightWord?: string }) {
  if (!highlightWord || !title.includes(highlightWord)) return <>{title}</>;
  const [before, ...rest] = title.split(highlightWord);
  const after = rest.join(highlightWord);
  return (
    <>
      {before}
      <span
        style={{
          backgroundImage: `linear-gradient(transparent 38%, ${PALETTE.yellow} 38%, ${PALETTE.yellow} 94%, transparent 94%)`,
          padding: '0 6px',
        }}
      >
        {highlightWord}
      </span>
      {after}
    </>
  );
}

export const BarsScene: React.FC<SceneProps<BarsSceneProps>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const legendStartMs = (props.rows.at(-1)?.atMs ?? 0) + 500;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <PaperBackground />
      <SceneContent>
        <BeatHead eyebrow={props.eyebrow} tag={props.tag} />
        <div
          style={{
            marginTop: 44,
            fontFamily: DISPLAY_FONT,
            fontWeight: 800,
            fontSize: 84,
            lineHeight: 1.0,
            letterSpacing: '-0.03em',
            textTransform: 'uppercase',
            color: PALETTE.ink,
            ...enter(frame, 0, 8),
          }}
        >
          <TitleWithMarker title={props.title} highlightWord={props.highlightWord} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 34, marginTop: 70 }}>
          {props.rows.map((row, index) => {
            const rowFrame = msToFrame(row.atMs, fps);
            const progress = easeOut(clamp01((timeMs - row.atMs) / 600));
            const tone =
              row.tone === 'pine'
                ? { bar: PALETTE.pine, tag: PALETTE.pine, label: PALETTE.pine }
                : { bar: PALETTE.orange, tag: PALETTE.red, label: PALETTE.ink };
            return (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  ...enter(frame, rowFrame, 8),
                }}
              >
                <span
                  style={{
                    width: 190,
                    flex: 'none',
                    fontFamily: MONO_FONT,
                    fontWeight: 700,
                    fontSize: 30,
                    letterSpacing: '0.05em',
                    color: tone.label,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.label}
                </span>
                <div
                  style={{
                    flex: 1,
                    height: 78,
                    display: 'flex',
                    border: `5px solid ${PALETTE.ink}`,
                    borderRadius: 16,
                    backgroundImage: `repeating-linear-gradient(-45deg, ${PALETTE.paperDeep} 0 12px, ${PALETTE.paper} 12px 24px)`,
                    overflow: 'hidden',
                    minWidth: 0,
                  }}
                >
                  <i
                    style={{
                      display: 'block',
                      width: `${row.fillPct * progress}%`,
                      background: tone.bar,
                      borderRight: progress > 0.01 ? `4px solid ${PALETTE.ink}` : undefined,
                    }}
                  />
                </div>
                <span
                  style={{
                    width: 190,
                    flex: 'none',
                    textAlign: 'right',
                    fontFamily: MONO_FONT,
                    fontWeight: 700,
                    fontSize: 26,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    color: tone.tag,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.tag}
                </span>
              </div>
            );
          })}
        </div>
        {props.legend.length > 0 ? (
          <div
            style={{
              marginTop: 54,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontFamily: MONO_FONT,
              fontWeight: 600,
              fontSize: 26,
              lineHeight: 1.45,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: PALETTE.inkSoft,
              opacity: timeMs >= legendStartMs ? 1 : 0,
            }}
          >
            {props.legend.map((entry, index) => (
              <span key={index}>{entry}</span>
            ))}
          </div>
        ) : null}
      </SceneContent>
      <StarDoodle
        fill={PALETTE.yellow}
        style={{ right: 96, bottom: 470, width: 52, height: 52, transform: 'rotate(-8deg)' }}
      />
    </AbsoluteFill>
  );
};
