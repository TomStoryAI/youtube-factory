import type { HookSceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { MONO_FONT } from '../fonts';
import { PALETTE } from '../theme';
import {
  BeatHead,
  DisplayLines,
  enter,
  NoteChip,
  PaperBackground,
  SceneContent,
  type SceneProps,
  StarDoodle,
} from './shared';

export const HookScene: React.FC<SceneProps<HookSceneProps>> = ({ props }) => {
  const frame = useCurrentFrame();
  const highlightLast = props.highlightLast ?? true;
  const highlightIndex = highlightLast ? props.lines.length - 1 : undefined;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <PaperBackground />
      <SceneContent>
        <BeatHead eyebrow={props.eyebrow} tag={props.tag} />
        <div
          style={{
            marginTop: 40,
            alignSelf: 'flex-start',
            maxWidth: '100%',
            overflow: 'hidden',
            padding: '24px 30px',
            background: PALETTE.pineDeep,
            color: PALETTE.cream,
            border: `5px solid ${PALETTE.ink}`,
            borderRadius: 24,
            boxShadow: `10px 10px 0 ${PALETTE.ink}`,
            fontFamily: MONO_FONT,
            fontWeight: 500,
            fontSize: 33,
            lineHeight: 1.5,
            whiteSpace: 'nowrap',
            ...enter(frame, 0, 6),
          }}
        >
          {props.terminal.map((line, index) => {
            const color =
              index === 0
                ? PALETTE.yellow
                : index === props.terminal.length - 1 && props.terminal.length > 1
                  ? PALETTE.orange
                  : PALETTE.cream;
            return (
              <div key={index} style={{ color }}>
                {line}
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 52 }}>
          <DisplayLines
            lines={props.lines}
            highlightIndex={highlightIndex}
            highlightBackground={PALETTE.orange}
            highlightColor={PALETTE.ink}
            fontSize={92}
            startFrame={2}
            stagger={4}
          />
        </div>
        {props.sticker ? (
          <NoteChip
            background={PALETTE.yellow}
            style={{
              marginTop: 44,
              borderRadius: 999,
              color: PALETTE.ink,
              ...enter(frame, 2 + props.lines.length * 4 + 6, 8),
            }}
          >
            {props.sticker}
          </NoteChip>
        ) : null}
      </SceneContent>
      <StarDoodle
        fill={PALETTE.yellow}
        style={{ right: 96, top: 470, width: 64, height: 64, transform: 'rotate(12deg)' }}
      />
      <StarDoodle
        fill={PALETTE.pink}
        style={{ left: 100, bottom: 470, width: 44, height: 44, transform: 'rotate(-10deg)' }}
      />
    </AbsoluteFill>
  );
};
