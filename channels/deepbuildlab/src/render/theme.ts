/**
 * Pine & Paper palette (look bible: content/bible/look.md). The greys are
 * shared by every scene, the caption box and the decoder frame, so a scene
 * can never drift into the rejected dark-terminal look.
 */
export const PALETTE = {
  paper: '#F3E7C9',
  paperLight: '#FBF6EA',
  paperDeep: '#EADBB8',
  ink: '#2B2118',
  inkSoft: '#5E4F3F',
  pine: '#2F5D3A',
  pineDeep: '#1E3D2A',
  orange: '#F08A24',
  yellow: '#F2C14E',
  red: '#D6412E',
  snow: '#A9C4D8',
  sky: '#BCD8E8',
  pink: '#F2A39A',
  cream: '#F7F3EA',
  // Deep Dive (story scenes): warm figure colours against teal water.
  foam: '#EFFBF6',
  shallow: '#8FD8D2',
  lagoon: '#2FA39F',
  reef: '#17737A',
  deep: '#0F4F5C',
  abyss: '#08313D',
  sun: '#FFC94A',
  coral: '#FF6A4D',
  rust: '#C9571F',
  kelp: '#2FA866',
} as const;

export type PaletteRole = keyof typeof PALETTE;
