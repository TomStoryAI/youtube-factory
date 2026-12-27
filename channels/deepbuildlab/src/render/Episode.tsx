import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';
import type { RenderEpisode } from '@youtube-factory/pipeline/episodes/schema';
import { FilmLayer } from '@youtube-factory/pipeline/render/film-layer';
import { shotTimes } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  Sequence,
  staticFile,
  useVideoConfig,
} from 'remotion';
import { CaptionOverlay } from './CaptionOverlay';
import { Overlays } from './Overlays';
import { Shot } from './Shot';
import { PALETTE } from './theme';

export type EpisodeProps = RenderEpisode;

export const EpisodeVideo: React.FC<EpisodeProps> = (episode) => {
  const { fps } = useVideoConfig();
  const [captions, setCaptions] = useState<CaptionPage[]>(episode.captions ?? []);
  const [handle] = useState(() => delayRender('load captions'));

  useEffect(() => {
    // Preview manifests have no captions file: release the render immediately.
    if (episode.captions || !episode.captionsFile) {
      continueRender(handle);
      return;
    }

    const src = staticFile(episode.captionsFile.replace(/^public\//, ''));
    fetch(src)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`could not load captions ${src}: HTTP ${response.status}`);
        }
        return response.json() as Promise<CaptionPage[]>;
      })
      .then((pages) => {
        setCaptions(pages);
        continueRender(handle);
      })
      .catch((error: unknown) => {
        cancelRender(error instanceof Error ? error : new Error(String(error)));
      });
  }, [episode.captions, episode.captionsFile, handle]);

  const allOverlays = episode.shots.flatMap((shot) => shot.overlays ?? []);

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.paper }}>
      {episode.film ? <FilmLayer dir={episode.film} /> : null}
      {(episode.film ? [] : episode.shots).map((shot, index) => {
        const previous = index > 0 ? episode.shots[index - 1] : undefined;
        const times = shotTimes(shot, fps);
        const isLoopBack = shot.loopBack === true || shot.id.endsWith('-loop');
        return (
          <Sequence
            key={shot.id}
            from={times.from}
            durationInFrames={times.durationInFrames}
            premountFor={fps}
          >
            <Shot
              shot={shot}
              durationInFrames={times.sceneLength}
              globalStartFrame={times.sceneFrom}
              previousShot={isLoopBack ? previous : undefined}
              previousDurationInFrames={previous ? shotTimes(previous, fps).sceneLength : undefined}
              loopBack={isLoopBack}
            />
          </Sequence>
        );
      })}
      <Overlays overlays={allOverlays} />
      <CaptionOverlay pages={captions} />
    </AbsoluteFill>
  );
};
