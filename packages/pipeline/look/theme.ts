export interface CaptionPosition {
  /** CSS top offset, e.g. "50%". */
  top: string;
  /** CSS left offset, e.g. "6%". */
  left: string;
  /** CSS width, e.g. "76%". */
  width: string;
  /** Horizontal text alignment. */
  align: 'left' | 'center' | 'right';
}

export interface LookTheme {
  colors: {
    background: string;
    caption: string;
    captionHighlight: string;
    overlay: string;
    overlayAccent: string;
  };
  /** CSS font-family used for captions and overlays. */
  font: string;
  captionPosition: CaptionPosition;
}

/** Neutral default look for generated channels. */
export const DEFAULT_LOOK_THEME: LookTheme = {
  colors: {
    background: '#0f172a',
    caption: '#ffffff',
    captionHighlight: '#fbbf24',
    overlay: '#f8fafc',
    overlayAccent: '#fbbf24',
  },
  font: "'Arial Black', Impact, 'Arial Narrow', Arial, sans-serif",
  captionPosition: {
    top: '50%',
    left: '6%',
    width: '88%',
    align: 'center',
  },
};
