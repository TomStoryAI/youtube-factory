import { expect, it } from 'vitest';
import { commentCount, openCells, postInstagramChromeReply, postPage } from './instagram-chrome';

const cell = (id: string, author: string, parent = '') => ({
  id,
  parent,
  author,
  text: 'hi',
  at: '',
});

it('open is what others wrote and we have not answered', () => {
  const cells = [
    cell('1', 'fan'),
    cell('2', 'fan'),
    cell('21', 'Us', '2'),
    cell('3', 'us'),
    cell('4', 'fan'),
    cell('41', 'other', '4'),
  ];
  expect(openCells(cells, 'us').map((c) => c.id)).toEqual(['1', '4']);
});

it('reads the number of comments, or says that it does not know', () => {
  expect(commentCount('3 likes, 2 comments - us on December 29, 2026: "x"')).toBe(2);
  expect(commentCount('1,204 likes, 1,003 comments - us')).toBe(1003);
  expect(commentCount('3 „Gefällt mir“-Angaben, 0 Kommentare - us')).toBe(0);
  expect(commentCount('')).toBeNull();
});

it('refuses an address that is not a comment on Instagram', async () => {
  const comment = {
    id: '1',
    platform: 'instagram' as const,
    author: 'fan',
    text: 'hi',
    publishedAt: '',
    likeCount: 0,
    videoTitle: '',
    videoUrl: '',
    commentUrl: 'https://www.instagram.com.evil.example/c/1/',
  };
  const options = { port: '1', account: 'us' };
  await expect(postInstagramChromeReply({ comment, text: 'x' }, options)).rejects.toThrow(
    'no usable address',
  );
});

it('opens the page that shows comments, not the viewer without them', () => {
  expect(postPage('AbC_1')).toBe('https://www.instagram.com/p/AbC_1/');
  expect(postPage('AbC_1', '42')).toBe('https://www.instagram.com/p/AbC_1/c/42/');
});
