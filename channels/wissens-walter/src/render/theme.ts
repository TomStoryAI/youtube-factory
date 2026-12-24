/**
 * Mid-Century Motion palette (content/bible/look.md): the channel's gouache
 * tokens plus the walrus tones of the emblem in tools/assets.mjs. No pure
 * black or white, no neon.
 */
export const PALETTE = {
  mustard: '#E0A526',
  teal: '#1F5C63',
  tealDark: '#17474D',
  cream: '#F4E9D2',
  tomato: '#D6452F',
  ink: '#1E1B18',
  walrus: '#8B7F76',
  walrusDark: '#6F655E',
  moustache: '#EFE4C8',
  tusk: '#F8F1DD',
  blue: '#2F6FB3',
} as const;

export type PaletteRole = keyof typeof PALETTE;
