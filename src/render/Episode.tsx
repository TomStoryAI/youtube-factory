import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  Sequence,
  staticFile,
  useVideoConfig,
} from 'remotion';
import type { Episode } from '../episodes/schema';
import type { CaptionPage } from '../captions/group';
import { Shot } from './Shot';
import { Overlays } from './Overlays';
import { CaptionOverlay } from './CaptionOverlay';

export type EpisodeProps = Episode & { captions?: CaptionPage[] };

export const EpisodeVideo: React.FC<EpisodeProps> = (episode) => {
  const { fps } = useVideoConfig();
  const [captions, setCaptions] = useState<CaptionPage[]>(episode.captions ?? []);
  const [handle] = useState(() => delayRender('load captions'));

  useEffect(() => {
    if (episode.captions || !episode.captionsFile) {
      continueRender(handle);
      return;
    }

    const src = staticFile(episode.captionsFile.replace(/^public\//, ''));
    fetch(src)
      .then((response) => (response.ok ? response.json() : []))
      .then((pages: CaptionPage[]) => setCaptions(pages))
      .catch(() => setCaptions([]))
      .finally(() => continueRender(handle));
  }, [episode.captions, episode.captionsFile, handle]);

  const allOverlays = episode.shots.flatMap((shot) => shot.overlays ?? []);

  return (
    <AbsoluteFill style={{ backgroundColor: '#1c1917' }}>
      {episode.shots.map((shot) => (
        <Sequence
          key={shot.id}
          from={Math.round(shot.start * fps)}
          durationInFrames={Math.round((shot.end - shot.start) * fps)}
          premountFor={fps}
        >
          <Shot shot={shot} durationInFrames={Math.round((shot.end - shot.start) * fps)} />
        </Sequence>
      ))}
      <Overlays overlays={allOverlays} />
      <CaptionOverlay pages={captions} />
    </AbsoluteFill>
  );
};
