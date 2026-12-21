import { describe, expect, it } from 'vitest';
import { parseInstagramCaption } from './caption';

describe('parseInstagramCaption', () => {
  it('joins blockquote caption lines and drops the label and markers', () => {
    const md = [
      '# Title',
      '',
      '## Instagram Reel',
      '',
      '**Caption:**',
      '> Gott sprach: „Noah. Pump mir eine Arche."',
      '> Predigt 001 des Pumper Papstes.',
      '> #bodybuilding #gymhumor',
      '',
    ].join('\n');
    expect(parseInstagramCaption(md)).toBe(
      'Gott sprach: „Noah. Pump mir eine Arche."\nPredigt 001 des Pumper Papstes.\n#bodybuilding #gymhumor',
    );
  });

  it('stops at the next heading', () => {
    const md = [
      '## Instagram Reel',
      '> caption line',
      '',
      '## Settings',
      '| Field | Value |',
      '> not caption',
    ].join('\n');
    expect(parseInstagramCaption(md)).toBe('caption line');
  });

  it('throws when the section is missing', () => {
    expect(() => parseInstagramCaption('# Title\n\n## Description\nhello')).toThrow(
      'Instagram Reel section missing',
    );
  });

  it('throws when the caption is empty', () => {
    const md = '## Instagram Reel\n\n**Caption:**\n\n## Settings\n';
    expect(() => parseInstagramCaption(md)).toThrow('Instagram Reel caption is empty');
  });

  it('throws on multiple Reel sections', () => {
    const md = '## Instagram Reel\n> one\n\n## Instagram Reel\n> two\n';
    expect(() => parseInstagramCaption(md)).toThrow(/multiple/i);
  });
});
