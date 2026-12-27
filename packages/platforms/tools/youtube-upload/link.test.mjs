import { describe, expect, it } from 'vitest';
import { videoFromText } from './link.mjs';

describe('videoFromText', () => {
  it('reads a Short', () => {
    expect(videoFromText('Videolink https://youtube.com/shorts/NTzgjuF7ffk?feature=share')).toEqual(
      {
        id: 'NTzgjuF7ffk',
        url: 'https://www.youtube.com/shorts/NTzgjuF7ffk',
      },
    );
  });
  it('reads a long video', () => {
    expect(videoFromText('Videolink https://youtu.be/kfH7yo3dsxc Dateiname')).toEqual({
      id: 'kfH7yo3dsxc',
      url: 'https://www.youtube.com/watch?v=kfH7yo3dsxc',
    });
  });
  it('answers null without a link, and never cuts a longer id', () => {
    expect(videoFromText('no link here')).toBeNull();
    expect(videoFromText(undefined)).toBeNull();
    expect(videoFromText('https://youtu.be/kfH7yo3dsxcFinal')).toBeNull();
  });
});
