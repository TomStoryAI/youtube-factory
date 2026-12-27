import type { Shot as ShotData } from '@youtube-factory/pipeline/episodes/schema';
import { motionStyle } from '@youtube-factory/pipeline/render/motion';
import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { SceneRenderer } from './SceneRenderer';
import { PALETTE } from './theme';

export interface ShotProps {
  shot: ShotData;
  durationInFrames: number;
  /** First frame of this shot on the episode timeline (absolute). */
  globalStartFrame?: number;
  /** For the `<id>-loop` segment: the shot that was on screen right before it. */
  previousShot?: ShotData;
  previousDurationInFrames?: number;
  /** True for the closing loop-back segment. */
  loopBack?: boolean;
}

/** Duration of the SFX-synced scale punch. */
const PULSE_SECONDS = 0.3;
/** Duration of the dissolve from the last payoff image into the opening image. */
const LOOP_FADE_SECONDS = 0.33;

function cueName(file: string): string {
  return (file.split('/').pop() ?? '').replace(/\.[^.]+$/, '');
}

/**
 * Small scale kick when a sound cue hits (ding, gum-pop, tada, ...). Cues at
 * absolute time `at` (seconds on the episode timeline); silence for the first
 * frame of the episode so frame 0 stays identical to the loop-back frame.
 */
function sfxPulse(globalTimeSec: number, sfx: ShotData['sfx']): number {
  if (!sfx || sfx.length === 0) return 0;
  let boost = 0;
  for (const cue of sfx) {
    const t = globalTimeSec - cue.at;
    if (t <= 0 || t > PULSE_SECONDS) continue;
    const name = cueName(cue.file);
    const strength = name === 'tada' || name === 'gum-pop' ? 0.045 : 0.03;
    boost = Math.max(boost, Math.sin(Math.PI * (t / PULSE_SECONDS)) * strength);
  }
  return boost;
}

const layerStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  transformOrigin: 'center center',
};

export const Shot: React.FC<ShotProps> = ({
  shot,
  durationInFrames,
  globalStartFrame = 0,
  previousShot,
  previousDurationInFrames,
  loopBack,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Scene shots draw their own paper frame; the loop-back copy is frozen on
  // local frame 0 via `scene.frozenFrame === 0` in the SceneRenderer.
  if (shot.scene) {
    return (
      <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: PALETTE.cream }}>
        <SceneRenderer scene={shot.scene} durationInFrames={durationInFrames} />
      </AbsoluteFill>
    );
  }

  const src = staticFile(shot.image!.replace(/^public\//, ''));

  // Loop-back on a capture first shot: dissolve from the payoff shot's last
  // frame into the opening image, then hold the opening image at scale 1 until
  // the final frame. The last frame therefore matches frame 0 of the episode;
  // the soft dissolve hides the cut between the payoff image and the opening
  // framing.
  if (loopBack && previousShot) {
    const fadeFrames = Math.max(1, Math.min(12, Math.round(fps * LOOP_FADE_SECONDS)));
    const t = Math.min(1, frame / fadeFrames);
    const eased = 1 - (1 - t) ** 3;
    const previousSrc = staticFile(previousShot.image!.replace(/^public\//, ''));
    const prevDuration = previousDurationInFrames ?? durationInFrames;
    const prevStyle = motionStyle(prevDuration - 1, fps, prevDuration, previousShot.motion);

    return (
      <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#1c1917' }}>
        <Img src={previousSrc} style={{ ...layerStyle, ...prevStyle }} />
        <Img src={src} style={{ ...layerStyle, transform: 'scale(1)', opacity: eased }} />
      </AbsoluteFill>
    );
  }

  const base = motionStyle(frame, fps, durationInFrames, shot.motion);
  const pulse = sfxPulse((globalStartFrame + frame) / fps, shot.sfx);
  const transform =
    pulse > 0 && base.transform ? `${base.transform} scale(${1 + pulse})` : base.transform;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#1c1917' }}>
      <Img src={src} style={{ ...layerStyle, ...base, transform }} />
    </AbsoluteFill>
  );
};
