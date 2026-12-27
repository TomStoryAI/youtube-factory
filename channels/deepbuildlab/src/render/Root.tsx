import type React from 'react';
import { Composition, Still } from 'remotion';
import { Avatar, Banner } from './ChannelArt';
import { type EpisodeProps, EpisodeVideo } from './Episode';

const fallbackProps: EpisodeProps = {
  id: '000',
  title: 'Deep Build Lab',
  width: 1080,
  height: 1920,
  fps: 60,
  vo: 'public/audio/placeholder/vo.mp3',
  shots: [
    {
      id: '01',
      start: 0,
      end: 4,
      scene: {
        kind: 'story',
        props: { act: 'dial', level: 4, lines: ['Deep', 'Build Lab'], highlightIndex: 1 },
      },
      motion: { type: 'static' },
    },
  ],
};

const RootEpisode = EpisodeVideo as unknown as React.FC<Record<string, unknown>>;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Still id="Avatar" component={Avatar} width={1080} height={1080} />
      <Still id="Banner" component={Banner} width={2048} height={1152} />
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
    </>
  );
};
