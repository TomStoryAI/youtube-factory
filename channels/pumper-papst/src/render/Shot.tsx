import type { Shot as ShotData } from '@youtube-factory/pipeline/episodes/schema';
import { motionStyle } from '@youtube-factory/pipeline/render/motion';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

export const Shot: React.FC<{ shot: ShotData; durationInFrames: number }> = ({
  shot,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#1c1917' }}>
      <Img
        src={staticFile(shot.image!.replace(/^public\//, ''))}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transformOrigin: 'center center',
          ...motionStyle(frame, fps, durationInFrames, shot.motion),
        }}
      />
    </AbsoluteFill>
  );
};
