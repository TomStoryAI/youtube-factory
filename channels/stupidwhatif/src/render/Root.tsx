import type React from 'react';
import { Composition, Still } from 'remotion';
import { DaveSheet, SetSheet, ThingSheet } from './Catalog';
import { Avatar, Banner } from './ChannelArt';
import { type EpisodeProps, EpisodeVideo } from './Episode';

const fallback: EpisodeProps = {
  id: '000',
  title: 'Stupid What If',
  width: 1080,
  height: 1920,
  fps: 30,
  vo: 'public/audio/placeholder/vo.mp3',
  shots: [
    {
      id: '01',
      start: 0,
      end: 3,
      scene: {
        kind: 'cartoon',
        props: { set: 'kitchen', dave: { at: 'center', pose: 'shrug', face: 'blank' } },
      },
      motion: { type: 'static' },
    },
  ],
};

const lengthOf = (episode: EpisodeProps) =>
  Math.round(episode.shots[episode.shots.length - 1].end * episode.fps);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Episode"
      component={EpisodeVideo as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={lengthOf(fallback)}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={fallback as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const episode = props as unknown as EpisodeProps;
        const step = episode.step ?? 1;
        return { fps: 30 / step, durationInFrames: Math.round(lengthOf(episode) / step) };
      }}
    />
    <Still id="Avatar" component={Avatar} width={1080} height={1080} />
    <Still id="Banner" component={Banner} width={2048} height={1152} />
    <Still id="Things" component={ThingSheet} width={1960} height={2740} />
    <Still id="Dave" component={DaveSheet} width={1960} height={2060} />
    <Still id="Sets" component={SetSheet} width={1960} height={2760} />
  </>
);
