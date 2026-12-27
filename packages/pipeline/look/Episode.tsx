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
import type { CaptionPage } from '../captions/group';
import type { RenderEpisode } from '../episodes/schema';
import { FilmLayer } from '../render/film-layer';
import { shotTimes } from '../render/scene-time';
import { Captions } from './Captions';
import { Overlays } from './Overlays';
import { Shot } from './Shot';
import { DEFAULT_LOOK_THEME, type LookTheme } from './theme';

export type EpisodeProps = RenderEpisode;

export const EpisodeVideo: React.FC<EpisodeProps & { theme?: LookTheme }> = ({
  theme = DEFAULT_LOOK_THEME,
  ...episode
}) => {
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
    <AbsoluteFill style={{ backgroundColor: theme.colors.background }}>
      {episode.film ? <FilmLayer dir={episode.film} /> : null}
      {(episode.film ? [] : episode.shots).map((shot, index) => {
        const previous = index > 0 ? episode.shots[index - 1] : undefined;
        const times = shotTimes(shot, fps);
        const isLoopBack = shot.id.endsWith('-loop');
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
              theme={theme}
            />
          </Sequence>
        );
      })}
      <Overlays overlays={allOverlays} theme={theme} />
      <Captions pages={captions} theme={theme} />
    </AbsoluteFill>
  );
};
