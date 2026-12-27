import type { StatementSceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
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

export const StatementScene: React.FC<SceneProps<StatementSceneProps>> = ({ props }) => {
  const frame = useCurrentFrame();
  const highlightIndex = props.highlightIndex ?? props.lines.length - 1;
  const pineHighlight = /^real/i.test(props.tag);

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <PaperBackground />
      <SceneContent style={{ justifyContent: 'center' }}>
        <BeatHead eyebrow={props.eyebrow} tag={props.tag} />
        <div style={{ marginTop: 70 }}>
          <DisplayLines
            lines={props.lines}
            highlightIndex={highlightIndex}
            highlightBackground={pineHighlight ? PALETTE.pineDeep : PALETTE.orange}
            highlightColor={pineHighlight ? PALETTE.cream : PALETTE.ink}
            fontSize={104}
            startFrame={2}
            stagger={5}
          />
        </div>
        {props.note ? (
          <NoteChip style={{ marginTop: 56, ...enter(frame, 2 + props.lines.length * 5 + 4, 8) }}>
            {props.note}
          </NoteChip>
        ) : null}
      </SceneContent>
      {props.star ? (
        <StarDoodle
          fill={PALETTE.yellow}
          style={{ right: 96, top: 520, width: 62, height: 62, transform: 'rotate(10deg)' }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
