import type React from 'react';
import { Composition, Still } from 'remotion';
import { Avatar, Banner } from './ChannelArt';
import { type EpisodeProps, EpisodeVideo } from './Episode';

const sample: EpisodeProps = {
  id: '001',
  title: 'Clanker Studio',
  width: 1080,
  height: 1920,
  fps: 60,
  vo: 'public/none.mp3',
  shots: [{ id: '02', start: 0, end: 2, motion: { type: 'static' } }],
};
const Video = EpisodeVideo as unknown as React.FC<Record<string, unknown>>;
const length = (episode: EpisodeProps) =>
  Math.round(episode.shots[episode.shots.length - 1].end * episode.fps);

export const Root: React.FC = () => (
  <>
    <Still id="Avatar" component={Avatar} width={1080} height={1080} />
    <Still id="Banner" component={Banner} width={2048} height={1152} />
    <Composition
      id="Episode"
      component={Video}
      durationInFrames={length(sample)}
      fps={sample.fps}
      width={sample.width}
      height={sample.height}
      defaultProps={sample as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => ({
        fps: (props as unknown as EpisodeProps).fps,
        durationInFrames: length(props as unknown as EpisodeProps),
      })}
    />
  </>
);
