import { describe, expect, it } from 'vitest';
import { PALETTE } from './theme';

it('uses the Pine & Paper palette and drops the old dark-terminal colours', () => {
  expect(PALETTE).toMatchObject({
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
  });
  expect(JSON.stringify(PALETTE).toLowerCase()).not.toContain('#35e0d0');
  expect(JSON.stringify(PALETTE).toLowerCase()).not.toContain('#0a101c');
});
