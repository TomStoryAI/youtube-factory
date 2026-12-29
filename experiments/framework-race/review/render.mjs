import { openBrowser, renderMedia, selectComposition } from '@remotion/renderer';
import { resolve } from 'node:path';
const serveUrl = resolve('build/review/bundle');
const puppeteerInstance = await openBrowser('chrome', { browserExecutable: resolve(process.argv[2]) });
const composition = await selectComposition({ serveUrl, id: 'review', puppeteerInstance });
const start = Date.now();
await renderMedia({
  serveUrl, composition, puppeteerInstance, codec: 'h264', crf: 17, muted: true, imageFormat: 'jpeg', jpegQuality: 92,
  concurrency: 2, outputLocation: resolve('build/review/picture-3.mp4'),
});
await puppeteerInstance.close({ silent: true });
console.log(`${((Date.now() - start) / 1000).toFixed(0)} s`);
