import type { LoopSceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { MONO_FONT } from '../fonts';
import { PALETTE } from '../theme';
import {
  BeatHead,
  clamp01,
  DisplayLines,
  enter,
  NoteChip,
  PaperBackground,
  SceneContent,
  type SceneProps,
  StarDoodle,
} from './shared';

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const LoopScene: React.FC<SceneProps<LoopSceneProps>> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const highlightLast = props.highlightLast ?? true;
  const highlightIndex = highlightLast ? props.lines.length - 1 : undefined;
  const progress = clamp01(frame / Math.max(1, durationInFrames - 1));

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <PaperBackground />
      <SceneContent>
        <BeatHead eyebrow={props.eyebrow} tag={props.tag} />
        <div style={{ marginTop: 120 }}>
          <DisplayLines
            lines={props.lines}
            highlightIndex={highlightIndex}
            highlightBackground={PALETTE.pineDeep}
            highlightColor={PALETTE.cream}
            fontSize={96}
            startFrame={2}
            stagger={5}
          />
        </div>
        <div
          style={{
            marginTop: 70,
            display: 'flex',
            alignItems: 'center',
            gap: 36,
            ...enter(frame, 14, 8),
          }}
        >
          <div style={{ position: 'relative', width: 200, height: 200, flex: 'none' }}>
            <svg
              viewBox="0 0 64 64"
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                transform: 'rotate(-90deg)',
              }}
            >
              <circle
                cx="32"
                cy="32"
                r={RADIUS}
                fill="none"
                stroke="rgba(43, 33, 24, 0.18)"
                strokeWidth="6"
              />
              <circle
                cx="32"
                cy="32"
                r={RADIUS}
                fill="none"
                stroke={PALETTE.orange}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              />
            </svg>
            <span
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: MONO_FONT,
                fontWeight: 700,
                fontSize: 32,
                color: PALETTE.ink,
              }}
            >
              {props.ringLabel}
            </span>
          </div>
          <NoteChip style={{ ...enter(frame, 18, 8) }}>{props.note}</NoteChip>
        </div>
      </SceneContent>
      <StarDoodle
        fill={PALETTE.yellow}
        style={{ right: 96, bottom: 470, width: 58, height: 58, transform: 'rotate(10deg)' }}
      />
    </AbsoluteFill>
  );
};
