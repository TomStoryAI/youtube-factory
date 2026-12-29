import type React from 'react';
import {
  AbsoluteFill, Composition, Easing, Img, interpolate, registerRoot, Sequence, staticFile, useCurrentFrame,
} from 'remotion';
import { DISPLAY, PALETTE } from '../../../channels/renderbots/src/render/theme';
import { FPS, LINES, SHOTS, TOTAL } from './cut';
const ease = (f: number, a: number, b: number, from: number, to: number, easing = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing });

/** One real picture of the clip per picture of the film, never slowed down or doubled. */
const Clip: React.FC<{ id: string; at: number; style?: React.CSSProperties }> = ({ id, at, style }) => {
  const n = (at + useCurrentFrame()) % 600;
  return (
    <Img
      src={staticFile(`${id}/f_${String(n).padStart(4, '0')}.jpg`)}
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }}
    />
  );
};

/** First and last shot. Nothing here may depend on the shot itself, or the seam would show. */
const Trees: React.FC<{ at: number }> = ({ at }) => (
  <AbsoluteFill style={{ background: PALETTE.ink }}>
    {['pixi', 'gsap', 'p5'].map((id, i) => (
      <div key={id} style={{ position: 'absolute', left: 16 + i * 352, top: 330, width: 344, height: 1060, borderRadius: 28, overflow: 'hidden' }}>
        <Clip id={id} at={at} />
      </div>
    ))}
  </AbsoluteFill>
);

/** From the whole tree into the crown, until the leaves turn out to be fish. */
const Fish: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const z = ease(f, 6, 120, 0, 1);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Clip id="pixi" at={at} style={{ transformOrigin: '34% 27%', transform: `translate(${z * 10}%, ${z * 14}%) scale(${3.1 ** z})` }} />
    </AbsoluteFill>
  );
};

const Shot: React.FC<{ show: string; at: number; frames: number }> = ({ show, at, frames }) => {
  const f = useCurrentFrame();
  if (show === 'trees') return <Trees at={at} />;
  if (show === 'fish') return <Fish at={at} />;
  return <AbsoluteFill style={{ overflow: 'hidden' }}><Clip id={show} at={at} style={{ transform: `scale(${1 + (0.05 * f) / frames})` }} /></AbsoluteFill>;
};

/** Short pages of words; every word lights up while the voice says it. Frames are those of the whole film. */
const Caption: React.FC<{ line: (typeof LINES)[number] }> = ({ line }) => {
  const f = useCurrentFrame() + line.from;
  const length = line.words.map((x) => x.w).join(' ').length;
  // Pages of similar length, so no word stands alone.
  const count = Math.ceil(length / 28);
  const pages: (typeof line.words)[] = Array.from({ length: count }, () => []);
  let seen = 0;
  for (const word of line.words) {
    pages[Math.min(count - 1, Math.floor(((seen + word.w.length / 2) / length) * count))].push(word);
    seen += word.w.length + 1;
  }
  const page = pages[Math.max(0, pages.findLastIndex((p) => f >= p[0].from - 3))];
  const pop = ease(f, page[0].from - 4, page[0].from + 4, 0.92, 1, Easing.out(Easing.cubic));
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, bottom: 340, textAlign: 'center', whiteSpace: 'nowrap' }}>
      <span style={{ display: 'inline-block', background: PALETTE.ink, borderRadius: 24, padding: '12px 32px 16px', fontFamily: DISPLAY, fontWeight: 900, fontSize: 66, lineHeight: 1.12, color: PALETTE.cream, transform: `scale(${pop})` }}>
        {page.map((x, i) => <span key={x.from} style={{ color: f >= x.from && f < x.to ? PALETTE.yellow : undefined }}>{i ? ' ' : ''}{x.w}</span>)}
      </span>
    </div>
  );
};

/** Pictures only: the sound is mixed separately, across the seam. */
const Film: React.FC = () => (
  <AbsoluteFill style={{ background: PALETTE.ink }}>
    {SHOTS.map((shot) => (
      <Sequence key={shot.from} from={shot.from} durationInFrames={shot.frames}><Shot {...shot} /></Sequence>
    ))}
    {LINES.map((line) => (
      <Sequence key={line.from} from={line.from} durationInFrames={line.frames}><Caption line={line} /></Sequence>
    ))}
  </AbsoluteFill>
);

registerRoot(() => <Composition id="review" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL * FPS} />);
