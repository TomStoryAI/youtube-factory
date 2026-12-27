import type React from 'react';
import { Composition } from 'remotion';
import episode from '../../episodes/001-die-arche-des-bizeps/work/episode.json';
import { type EpisodeProps, EpisodeVideo } from './Episode';

const props = episode as unknown as EpisodeProps;
const RootEpisode = EpisodeVideo as unknown as React.FC<Record<string, unknown>>;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Episode"
      component={RootEpisode}
      durationInFrames={Math.round(props.shots[props.shots.length - 1].end * props.fps)}
      fps={props.fps}
      width={props.width}
      height={props.height}
      defaultProps={props as unknown as Record<string, unknown>}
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
