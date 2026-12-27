import type { FileTreeSceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { MONO_FONT } from '../fonts';
import { PALETTE } from '../theme';
import {
  BeatHead,
  clamp01,
  enter,
  msToFrame,
  PaperBackground,
  renderSegments,
  SceneContent,
  type SceneProps,
  segmentsLength,
} from './shared';

export const FileTreeScene: React.FC<SceneProps<FileTreeSceneProps>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000;

  const { tree } = props;
  const leafStaggerMs = 280;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <PaperBackground />
      <SceneContent>
        <BeatHead eyebrow={props.eyebrow} tag={props.tag} />
        <div
          style={{
            marginTop: 34,
            overflow: 'hidden',
            background: PALETTE.paperLight,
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
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              padding: '18px 26px',
              background: PALETTE.yellow,
              borderBottom: `5px solid ${PALETTE.ink}`,
              color: PALETTE.ink,
              fontSize: 32,
              fontWeight: 700,
              letterSpacing: '0.03em',
            }}
          >
            <span>{props.fileName}</span>
            {props.badge ? (
              <span style={{ fontSize: 24, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                {props.badge}
              </span>
            ) : null}
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              padding: '26px 28px 30px',
              color: PALETTE.ink,
              fontSize: 36,
              lineHeight: 1.5,
            }}
          >
            {props.lines.map((line, index) => {
              const visible = timeMs >= line.atMs;
              const total = segmentsLength(line.segments);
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
                  {renderSegments(line.segments, shownChars, 'light')}
                </div>
              );
            })}
          </div>
        </div>
        <div
          style={{
            marginTop: 40,
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
            fontFamily: MONO_FONT,
          }}
        >
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '12px 24px',
              background: PALETTE.orange,
              border: `5px solid ${PALETTE.ink}`,
              borderRadius: 16,
              boxShadow: `5px 5px 0 ${PALETTE.ink}`,
              fontFamily: MONO_FONT,
              fontWeight: 700,
              fontSize: 34,
              color: PALETTE.ink,
              ...enter(frame, msToFrame(tree.atMs, fps), 8),
            }}
          >
            {tree.root}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, paddingLeft: 30 }}>
            {tree.leaves.map((leaf, index) => {
              const startMs = tree.atMs + (index + 1) * leafStaggerMs;
              const isPick = index === tree.pickIndex;
              const leafEnter = enter(frame, msToFrame(startMs, fps), 8);
              return (
                <span
                  key={index}
                  style={{
                    padding: '10px 20px',
                    border: `4px solid ${PALETTE.ink}`,
                    borderRadius: 14,
                    boxShadow: `4px 4px 0 ${PALETTE.ink}`,
                    fontWeight: isPick ? 700 : 600,
                    fontSize: 31,
                    background: isPick ? PALETTE.pine : PALETTE.paperLight,
                    color: isPick ? PALETTE.cream : PALETTE.inkSoft,
                    opacity: leafEnter.opacity,
                    transform: `${leafEnter.transform}${isPick ? ' rotate(1.5deg)' : ''}`,
                  }}
                >
                  {leaf}
                </span>
              );
            })}
          </div>
          <div
            style={{
              fontFamily: MONO_FONT,
              fontWeight: 700,
              fontSize: 26,
              lineHeight: 1.45,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: PALETTE.inkSoft,
              ...enter(
                frame,
                msToFrame(tree.atMs + (tree.leaves.length + 1) * leafStaggerMs, fps),
                8,
              ),
            }}
          >
            {tree.note}
          </div>
        </div>
      </SceneContent>
    </AbsoluteFill>
  );
};
