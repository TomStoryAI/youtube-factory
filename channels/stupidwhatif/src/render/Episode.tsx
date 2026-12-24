import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';
import type { Episode } from '@youtube-factory/pipeline/episodes/schema';
import type React from 'react';
import { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Cartoon } from '../cartoon/Cartoon';
import { DISPLAY, PALETTE } from '../cartoon/theme';

export type EpisodeProps = Episode & {
  captions?: CaptionPage[];
  /** 2 renders every second frame: the same drawings, in half the time. */
  step?: 1 | 2;
};

export const EpisodeVideo: React.FC<EpisodeProps> = (episode) => {
  const step = episode.step ?? 1;
  const [captions, setCaptions] = useState<CaptionPage[]>(episode.captions ?? []);
  const [handle] = useState(() => delayRender('load captions'));

  useEffect(() => {
    // Previews have no captions yet.
    if (episode.captions || !episode.captionsFile) {
      continueRender(handle);
      return;
    }
    const src = staticFile(episode.captionsFile.replace(/^public\//, ''));
    fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`could not load captions ${src}: ${response.status}`);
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

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.cream }}>
      {episode.shots.map((shot) => {
        const from = Math.round(shot.start * episode.fps);
        const length = Math.round(shot.end * episode.fps) - from;
        if (!shot.scene) throw new Error(`shot ${shot.id} has no scene`);
        return (
          <Sequence
            key={shot.id}
            from={Math.round(from / step)}
            durationInFrames={Math.round((from + length) / step) - Math.round(from / step)}
          >
            <Cartoon
              props={shot.scene.props}
              length={length}
              frozenFrame={shot.scene.frozenFrame}
              step={step}
            />
          </Sequence>
        );
      })}
      <Captions pages={captions} />
    </AbsoluteFill>
  );
};

/** Spoken words at the bottom, the current one is orange. Frame 0 stays clean for the loop. */
const Captions: React.FC<{ pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = (frame / fps) * 1000;
  const page = pages.find((candidate) => now >= candidate.startMs && now < candidate.endMs);
  if (frame === 0 || !page) return null;
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 190,
        left: '7%',
        width: '86%',
        textAlign: 'center',
        fontFamily: DISPLAY,
        fontSize: 66,
        lineHeight: 1.12,
        textTransform: 'uppercase',
        color: PALETTE.paper,
        WebkitTextStroke: `18px ${PALETTE.ink}`,
        paintOrder: 'stroke fill',
      }}
    >
      {page.tokens.map((token, index) => (
        <span
          key={`${token.text}-${index}`}
          style={{
            marginRight: '0.24em',
            display: 'inline-block',
            color: now >= token.startMs && now < token.endMs ? PALETTE.mustard : undefined,
          }}
        >
          {token.text}
        </span>
      ))}
    </div>
  );
};
