import type { SceneLine, SceneTone } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { DISPLAY_FONT, MONO_FONT } from '../fonts';
import { PALETTE } from '../theme';

export interface SceneProps<P> {
  props: P;
  durationInFrames: number;
}

/** Safe-zone layout: 140 px top/bottom, 80 px left, right 12 % kept quiet. */
export const SAFE = {
  top: 140,
  left: 80,
  right: '12%',
  bottom: 400,
};

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function easeOut(value: number): number {
  const p = clamp01(value);
  return 1 - (1 - p) ** 3;
}

/** Frame-based pop-in: opacity + small upward slide/scale over a few frames. */
export function enter(
  frame: number,
  startFrame: number,
  durationFrames = 8,
): { opacity: number; transform: string } {
  const p = easeOut((frame - startFrame) / Math.max(1, durationFrames));
  return {
    opacity: p,
    transform: `translateY(${(1 - p) * 24}px) scale(${0.96 + 0.04 * p})`,
  };
}

export function msToFrame(ms: number, fps: number): number {
  return (ms / 1000) * fps;
}

/** Paper ground with soft sky/gold washes and a faint dot grain. */
export const PaperBackground: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: PALETTE.paperLight,
      backgroundImage: [
        'radial-gradient(1100px 760px at 94% -10%, rgba(188, 216, 232, 0.95), transparent 62%)',
        'radial-gradient(900px 620px at -12% 16%, rgba(242, 193, 78, 0.34), transparent 60%)',
        'radial-gradient(900px 700px at 50% 120%, rgba(169, 196, 216, 0.38), transparent 65%)',
        'radial-gradient(rgba(43, 33, 24, 0.08) 1.5px, transparent 1.8px)',
      ].join(', '),
      backgroundSize: 'auto, auto, auto, 36px 36px',
    }}
  />
);

export const SceneContent: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <div
    style={{
      position: 'absolute',
      top: SAFE.top,
      left: SAFE.left,
      right: SAFE.right,
      bottom: SAFE.bottom,
      display: 'flex',
      flexDirection: 'column',
      ...style,
    }}
  >
    {children}
  </div>
);

export type TagKind = 'real' | 'anim' | 'loop';

export function classifyTag(tag: string): TagKind {
  const lower = tag.toLowerCase();
  if (lower.startsWith('real') || lower.includes('evidence') || lower.includes('capture')) {
    return 'real';
  }
  if (lower.includes('loop') || lower.includes('0.8')) return 'loop';
  return 'anim';
}

const TAG_STYLES: Record<TagKind, { background: string; color: string }> = {
  real: { background: PALETTE.pine, color: PALETTE.cream },
  anim: { background: PALETTE.yellow, color: PALETTE.ink },
  loop: { background: PALETTE.red, color: PALETTE.cream },
};

export const BeatHead: React.FC<{ eyebrow: string; tag: string }> = ({ eyebrow, tag }) => {
  const kind = classifyTag(tag);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
      <span
        style={{
          fontFamily: MONO_FONT,
          fontWeight: 600,
          fontSize: 26,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: PALETTE.inkSoft,
        }}
      >
        {eyebrow}
      </span>
      <span
        style={{
          fontFamily: MONO_FONT,
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          padding: '6px 18px',
          border: `4px solid ${PALETTE.ink}`,
          borderRadius: 10,
          boxShadow: `5px 5px 0 ${PALETTE.ink}`,
          background: TAG_STYLES[kind].background,
          color: TAG_STYLES[kind].color,
        }}
      >
        {tag}
      </span>
    </div>
  );
};

const STAR_PATH = 'M12 2l2.7 6.3 6.8.6-5.2 4.5 1.6 6.6L12 16.5 6.1 20l1.6-6.6L2.5 8.9l6.8-.6z';

export const StarDoodle: React.FC<{ style?: React.CSSProperties; fill?: string }> = ({
  style,
  fill = PALETTE.yellow,
}) => (
  <svg
    viewBox="0 0 24 24"
    style={{ position: 'absolute', pointerEvents: 'none', ...style }}
    aria-hidden="true"
  >
    <path d={STAR_PATH} fill={fill} stroke={PALETTE.ink} strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const WOOD_DARK = '#6E3F22';

const DARK_TONE: Record<SceneTone, string> = {
  default: PALETTE.cream,
  dim: PALETTE.snow,
  gold: PALETTE.yellow,
  orange: PALETTE.orange,
  pine: '#9FD3A8',
  mark: PALETTE.ink,
};

const LIGHT_TONE: Record<SceneTone, string> = {
  default: PALETTE.ink,
  dim: PALETTE.inkSoft,
  gold: WOOD_DARK,
  orange: PALETTE.orange,
  pine: PALETTE.pine,
  mark: PALETTE.ink,
};

export const DARK_MARK_STYLE: React.CSSProperties = {
  display: 'inline-block',
  background: PALETTE.orange,
  border: `3px solid ${PALETTE.ink}`,
  borderRadius: 8,
  padding: '0 10px',
  color: PALETTE.ink,
  fontWeight: 700,
  lineHeight: 1.25,
};

export const LIGHT_MARK_STYLE: React.CSSProperties = {
  display: 'inline-block',
  background: PALETTE.orange,
  border: `4px solid ${PALETTE.ink}`,
  borderRadius: 10,
  padding: '0 10px',
  color: PALETTE.ink,
  fontWeight: 700,
  lineHeight: 1.25,
};

/** Renders segment text truncated to maxChars, colouring each segment by tone. */
export function renderSegments(
  segments: SceneLine[],
  maxChars: number,
  theme: 'dark' | 'light',
): React.ReactNode {
  const colors = theme === 'dark' ? DARK_TONE : LIGHT_TONE;
  const markStyle = theme === 'dark' ? DARK_MARK_STYLE : LIGHT_MARK_STYLE;
  let remaining = maxChars;
  return segments.map((seg, index) => {
    if (remaining <= 0) return null;
    const shown = seg.text.slice(0, remaining);
    remaining -= seg.text.length;
    if (seg.tone === 'mark') {
      return (
        <span key={index} style={markStyle}>
          {shown}
        </span>
      );
    }
    return (
      <span key={index} style={{ color: colors[seg.tone ?? 'default'] }}>
        {shown}
      </span>
    );
  });
}

export function segmentsLength(segments: SceneLine[]): number {
  return segments.reduce((sum, seg) => sum + seg.text.length, 0);
}

/** Shared big display line block (hook/statement/loop). */
export const DisplayLines: React.FC<{
  lines: string[];
  highlightIndex?: number;
  highlightBackground: string;
  highlightColor: string;
  fontSize: number;
  startFrame?: number;
  stagger?: number;
}> = ({
  lines,
  highlightIndex,
  highlightBackground,
  highlightColor,
  fontSize,
  startFrame = 0,
  stagger = 4,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 8,
        fontFamily: DISPLAY_FONT,
        fontWeight: 800,
        fontSize,
        lineHeight: 0.98,
        letterSpacing: '-0.035em',
        textTransform: 'uppercase',
        color: PALETTE.ink,
      }}
    >
      {lines.map((line, index) => {
        const style = enter(frame, startFrame + index * stagger, 8);
        const highlighted = index === highlightIndex;
        return (
          <span key={index} style={{ display: 'inline-block', ...style }}>
            <span
              style={
                highlighted
                  ? {
                      display: 'inline-block',
                      marginTop: 10,
                      padding: '4px 20px 8px',
                      background: highlightBackground,
                      color: highlightColor,
                      border: `5px solid ${PALETTE.ink}`,
                      borderRadius: 16,
                      boxShadow: `8px 8px 0 ${PALETTE.ink}`,
                      transform: 'rotate(-1deg)',
                    }
                  : undefined
              }
            >
              {line}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Small mono note/sticker chip in paper-light with ink border. */
export const NoteChip: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  background?: string;
}> = ({ children, style, background = PALETTE.paperLight }) => (
  <div
    style={{
      alignSelf: 'flex-start',
      padding: '10px 22px',
      background,
      border: `4px solid ${PALETTE.ink}`,
      borderRadius: 12,
      boxShadow: `4px 4px 0 ${PALETTE.ink}`,
      fontFamily: MONO_FONT,
      fontWeight: 600,
      fontSize: 26,
      lineHeight: 1.45,
      letterSpacing: '0.05em',
      textTransform: 'uppercase',
      color: PALETTE.inkSoft,
      ...style,
    }}
  >
    {children}
  </div>
);
