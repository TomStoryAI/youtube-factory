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
import type { Episode } from '../episodes/schema';
import { Captions } from './Captions';
import { Overlays } from './Overlays';
import { Shot } from './Shot';
import { DEFAULT_LOOK_THEME, type LookTheme } from './theme';

export type EpisodeProps = Episode & { captions?: CaptionPage[] };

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
      {episode.shots.map((shot, index) => {
        const previous = index > 0 ? episode.shots[index - 1] : undefined;
        const isLoopBack = shot.id.endsWith('-loop');
        return (
          <Sequence
            key={shot.id}
            from={Math.round(shot.start * fps)}
            durationInFrames={Math.round((shot.end - shot.start) * fps)}
            premountFor={fps}
          >
            <Shot
              shot={shot}
              durationInFrames={Math.round((shot.end - shot.start) * fps)}
              globalStartFrame={Math.round(shot.start * fps)}
              previousShot={isLoopBack ? previous : undefined}
              previousDurationInFrames={
                previous ? Math.round((previous.end - previous.start) * fps) : undefined
              }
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
