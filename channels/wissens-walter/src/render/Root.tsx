import type React from 'react';
import { Composition } from 'remotion';
import { type EpisodeProps, EpisodeVideo } from './Episode';

const fallbackProps: EpisodeProps = {
  id: '000',
  title: 'Wissens-Walter',
  width: 1080,
  height: 1920,
  fps: 60,
  vo: 'public/audio/placeholder/vo.mp3',
  shots: [
    {
      id: '00',
      start: 0,
      end: 4,
      motion: { type: 'static' },
      scene: {
        kind: 'walter',
        props: {
          act: 'tickle',
          lines: ['Kitzel dich selbst.', 'Es kitzelt nicht.'],
          highlightIndex: 1,
        },
      },
    },
  ],
};

const RootEpisode = EpisodeVideo as unknown as React.FC<Record<string, unknown>>;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Episode"
      component={RootEpisode}
      durationInFrames={Math.round(
        fallbackProps.shots[fallbackProps.shots.length - 1].end * fallbackProps.fps,
      )}
      fps={fallbackProps.fps}
      width={fallbackProps.width}
      height={fallbackProps.height}
      defaultProps={fallbackProps as unknown as Record<string, unknown>}
      calculateMetadata={({ props: current }) => {
        const episodeProps = current as unknown as EpisodeProps;
        return {
          fps: episodeProps.fps,
          durationInFrames: Math.round(
            episodeProps.shots[episodeProps.shots.length - 1].end * episodeProps.fps,
          ),
        };
      }}
    />
  );
};
