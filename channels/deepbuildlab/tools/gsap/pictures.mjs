/**
 * The real pictures for the films 007 to 009, written to build/factory/pictures.ts as small JPEGs: the
 * dry run and three covers of our first show, the pictures of the channels, and one moment of five films.
 * Run it in the channel folder: node tools/gsap/pictures.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';

const show = '../pumper-papst';
const films = '../renderbots/episodes';
const find = (folder, id) => `${folder}/${readdirSync(folder).find((n) => n.startsWith(`${id}-`))}`;
const jpeg = (file, wide, high, at) => {
  const picture = execFileSync(
    'ffmpeg',
    [
      // Seeking in a still picture gives nothing at all, not even an error.
      ...['-v', 'error', ...(at ? ['-ss', String(at)] : []), '-i', file, '-frames:v', '1', '-vf'],
      `scale=${wide}:${high}:force_original_aspect_ratio=increase,crop=${wide}:${high}`,
      ...['-q:v', '3', '-f', 'mjpeg', '-'],
    ],
    { maxBuffer: 1 << 26 },
  );
  if (picture.length < 1000) throw new Error(`no picture out of ${file}`);
  return `data:image/jpeg;base64,${picture.toString('base64')}`;
};

const dryRun = `${show}/build/public/episodes/dry-run/work/shots/picked`;
const pictures = {
  dry: Array.from({ length: 15 }, (_, i) =>
    jpeg(`${dryRun}/${String(i + 1).padStart(2, '0')}.png`, 360, 640),
  ),
  real: ['006', '007', '011'].map((id) =>
    jpeg(`${find(`${show}/episodes`, id)}/work/cover.jpg`, 360, 640),
  ),
  channels: Object.fromEntries(
    'renderbots stupidwhatif claythieves papermishap unfoldedwrong lastonerunning brainrotonion deepbuildlab'
      .split(' ')
      .map((slug) => [slug, jpeg(`../${slug}/assets/avatar.png`, 480, 480)]),
  ),
  flat: ['010', '012', '015', '016'].map((id) => jpeg(`${find(films, id)}/final.mp4`, 360, 640, 4)),
  winner: jpeg(`${find(films, '018')}/final.mp4`, 540, 960, 0.5),
};
mkdirSync('build/factory', { recursive: true });
writeFileSync(
  'build/factory/pictures.ts',
  `export const pictures = ${JSON.stringify(pictures)};\n`,
);
console.log('build/factory/pictures.ts written');
