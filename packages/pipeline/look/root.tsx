import type React from 'react';
import { Composition } from 'remotion';
import { type EpisodeProps, EpisodeVideo } from './Episode';
import { DEFAULT_LOOK_THEME, type LookTheme } from './theme';

const fallbackProps: EpisodeProps = {
  id: '000',
  title: 'Channel',
  width: 1080,
  height: 1920,
  fps: 60,
  vo: 'public/audio/placeholder/vo.mp3',
  shots: [
    {
      id: '00',
      start: 0,
      end: 4,
      image: 'public/shots/placeholder.png',
      motion: { type: 'zoomIn' },
    },
  ],
};

function durationOf(episode: EpisodeProps): number {
  const last = episode.shots[episode.shots.length - 1];
  return Math.round((last?.end ?? fallbackProps.shots[0].end) * episode.fps);
}

/** Builds a Remotion root component for a channel look. */
export function createRoot(theme: LookTheme = DEFAULT_LOOK_THEME): React.FC {
  const RootEpisode: React.FC<Record<string, unknown>> = (props) => (
    <EpisodeVideo {...(props as unknown as EpisodeProps)} theme={theme} />
  );

  return function RemotionRoot() {
    return (
      <Composition
        id="Episode"
        component={RootEpisode}
        durationInFrames={durationOf(fallbackProps)}
        fps={fallbackProps.fps}
        width={fallbackProps.width}
        height={fallbackProps.height}
        defaultProps={fallbackProps as unknown as Record<string, unknown>}
        calculateMetadata={({ props }) => ({
          fps: (props as unknown as EpisodeProps).fps,
          durationInFrames: durationOf(props as unknown as EpisodeProps),
        })}
      />
    );
  };
}
