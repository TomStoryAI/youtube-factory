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

it('rejects look-alike hosts, embedded URLs and over-long ids', () => {
  expect(extractVideoId('https://notyoutube.com/shorts/abcDEF12345')).toBeNull();
  expect(
    extractVideoId('https://example.com/?u=https://youtube.com/shorts/abcDEF12345'),
  ).toBeNull();
  expect(extractVideoId('https://www.youtube.com/shorts/abcDEF123456')).toBeNull();
  expect(extractVideoId('https://www.youtube.com/shorts/abcDEF12345/extra')).toBeNull();
});

it('accepts mobile hosts and watch URLs with other parameters first', () => {
  expect(extractVideoId('https://m.youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');
  expect(extractVideoId('https://www.youtube.com/watch?feature=share&v=abcDEF12345&t=3s')).toBe(
    'abcDEF12345',
  );
  expect(extractVideoId('https://www.youtube.com/watch?v=short')).toBeNull();
});
