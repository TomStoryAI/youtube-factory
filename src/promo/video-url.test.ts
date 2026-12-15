import { expect, it } from 'vitest';
import { extractVideoId } from './video-url';

it('extracts ids from shorts, watch and youtu.be URLs', () => {
  expect(extractVideoId('https://www.youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');
  expect(extractVideoId('https://youtube.com/watch?v=abcDEF12345&t=3s')).toBe('abcDEF12345');
  expect(extractVideoId('https://youtu.be/abcDEF12345')).toBe('abcDEF12345');
});

it('returns null for non-YouTube URLs', () => {
  expect(extractVideoId('https://example.com/shorts/abcDEF12345')).toBeNull();
  expect(extractVideoId('not a url')).toBeNull();
});
