import { expect, it } from 'vitest';
import { PALETTE } from './theme';

it('holds the Mid-Century Motion palette and nothing pure black or white', () => {
  expect(PALETTE).toEqual({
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
  });
  for (const value of Object.values(PALETTE)) {
    expect(value.toLowerCase()).not.toBe('#000000');
    expect(value.toLowerCase()).not.toBe('#ffffff');
  }
});
