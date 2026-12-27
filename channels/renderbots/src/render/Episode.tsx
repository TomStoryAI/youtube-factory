import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';
import type { RenderEpisode, Shot } from '@youtube-factory/pipeline/episodes/schema';
import { FilmLayer } from '@youtube-factory/pipeline/render/film-layer';
import {
  SCENE_FPS,
  shotTimes,
  useCurrentFrame,
  useVideoConfig,
} from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  Sequence,
  staticFile,
  useVideoConfig as useRealConfig,
} from 'remotion';
import { ramp } from './kit';
import { arenaScene } from './scenes/arena';
import {
  Checks,
  Closing,
  Frozen,
  Handover,
  Hook,
  Prompt,
  Rolling,
  Sizes,
  Speed,
} from './scenes/e001';
import { e002 } from './scenes/e002';
import { DISPLAY, PALETTE } from './theme';

export type EpisodeProps = RenderEpisode;

/** Length of a shot in scene time. */
const frames = (shot: Shot, fps: number) => shotTimes(shot, fps).sceneLength;

const Opening: React.FC<{ butAt: number }> = ({ butAt }) => (
  <Hook frame={useCurrentFrame()} butAt={butAt} />
);

function visual(shot: Shot, episode: EpisodeProps, butAt: number): React.ReactNode {
  const { fps } = episode;
  if (episode.id === '002') return e002(shot.id, frames(shot, fps));
  const arena = arenaScene(episode.id, shot.id, frames(shot, fps));
  if (arena) return arena;
  const before = episode.shots[episode.shots.findIndex((s) => s.id === shot.id) - 1];
  switch (shot.id) {
    case '01':
      return <Opening butAt={butAt} />;
    case '02':
      return <Sizes />;
    case '03':
      return <Sizes tiny />;
    case '04':
      return <Prompt />;
    case '05':
      return <Checks from={0} done={false} />;
    case '06':
      return <Checks from={before ? frames(before, fps) : 0} done />;
    case '07':
      return <Speed />;
    case '08':
      return <Frozen asked={false} />;
    case '09':
      return <Frozen asked />;
    case '10':
      return <Handover />;
    case '11':
      return <Rolling clip="wheel" lines={['Build with', 'Sculta']} colour={PALETTE.yellow} />;
    case '12':
      return <Rolling clip="drop" lines={['Animate with', 'Blender']} colour={PALETTE.sky} />;
    case '13':
      return <Closing length={frames(shot, fps)} />;
    default:
      throw new Error(`episode ${episode.id} has no picture for shot ${shot.id}`);
  }
}

const Captions: React.FC<{ pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = (frame / fps) * 1000;
  const page = pages.find((p) => now >= p.startMs && now < p.endMs);
  if (frame === 0 || !page) return null;
  const pop = ramp(frame, (page.startMs / 1000) * fps - 1, (page.startMs / 1000) * fps + 4);
  return (
    <div
      style={{
        position: 'absolute',
        left: 40,
        right: 110,
        bottom: 330,
        textAlign: 'center',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          display: 'inline-block',
          background: PALETTE.ink,
          borderRadius: 24,
          padding: '12px 30px 16px',
          fontFamily: DISPLAY,
          fontWeight: 900,
          // Long pages shrink, otherwise they leave the picture on the right.
          fontSize: page.text.length > 26 ? 48 : 62,
          lineHeight: 1.12,
          color: PALETTE.cream,
          transform: `scale(${0.88 + 0.12 * pop})`,
        }}
      >
        {page.tokens.map((token, index) => (
          <span
            key={`${token.startMs}-${token.text}`}
            style={{
              color: now >= token.startMs && now < token.endMs + 60 ? PALETTE.yellow : undefined,
            }}
          >
            {index > 0 ? ' ' : ''}
            {token.text}
          </span>
        ))}
      </span>
    </div>
  );
};

export const EpisodeVideo: React.FC<EpisodeProps> = (episode) => {
  const { fps } = useRealConfig();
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
        if (!response.ok) throw new Error(`could not load captions: HTTP ${response.status}`);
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

  const but = captions.flatMap((page) => page.tokens).find((token) => /^but/i.test(token.text));
  const butAt = but ? (but.startMs / 1000) * SCENE_FPS : Number.POSITIVE_INFINITY;

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.ink }}>
      {episode.film ? <FilmLayer dir={episode.film} /> : null}
      {(episode.film ? [] : episode.shots).map((shot) => (
        <Sequence
          key={shot.id}
          from={shotTimes(shot, fps).from}
          durationInFrames={shotTimes(shot, fps).durationInFrames}
          premountFor={10}
        >
          {visual(shot, episode, butAt)}
        </Sequence>
      ))}
      <Captions pages={captions} />
    </AbsoluteFill>
  );
};
