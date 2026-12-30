#!/usr/bin/env node
/** The behind of 034: lifts the cat out of one painted picture, puts the ring into the wall, and sets her back into it. For still.mjs. */
import sharp from 'sharp';

const [from, out, less = '46'] = process.argv.slice(2);
// 'gone': she is through, only the ring is left.
if (less === 'gone') {
  await gone();
  process.exit(0);
}
const cat =
  '148,560 178,540 192,600 222,662 262,636 322,620 432,642 456,700 465,772 442,850 402,882 346,922 314,920 338,944 337,962 292,973 256,938 250,900 230,896 224,928 234,950 196,961 186,942 189,876 164,842 158,790 184,735 158,640';
const svg = (inside) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280">${inside}</svg>`);
const mask = await sharp(
  svg(`<polygon points="${cat}" fill="#fff" stroke="#fff" stroke-width="3"/>`),
)
  .blur(1.4)
  .png()
  .toBuffer();
const fur = await sharp(from)
  .ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }])
  .raw()
  .toBuffer();
// Blue between the hairs is wall, not cat.
for (let i = 0; i < fur.length; i += 4) if (fur[i + 2] > fur[i] + 10) fur[i + 3] = 0;
const lifted = await sharp(fur, { raw: { width: 720, height: 1280, channels: 4 } })
  .png()
  .toBuffer();
const { data } = await sharp(from).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const at = (x, y) => `rgb(${[0, 1, 2].map((c) => data[3 * (y * 720 + x) + c]).join()})`;
const place = svg(`
  <polygon points="60,420 446,420 446,882 60,833" fill="${at(60, 640)}"/>
  <polygon points="100,838 450,881 450,927 100,872" fill="${at(60, 848)}"/>
  <polygon points="100,872 450,927 450,935 330,990 100,990" fill="${at(60, 930)}"/>
  <polygon points="450,640 476,640 476,900 450,900" fill="${at(480, 600)}"/>
  <ellipse cx="394" cy="772" rx="56" ry="158" fill="#056f8c"/>
  <ellipse cx="388" cy="766" rx="56" ry="158" fill="#f0608c"/><ellipse cx="386" cy="758" rx="45" ry="139" fill="none" stroke="#ffa6c2" stroke-width="9"/>
  <ellipse cx="366" cy="766" rx="30" ry="96" fill="#3a1420"/>`);
await sharp(from)
  .composite([
    { input: place },
    {
      input: await sharp(lifted)
        .extract({ left: Number(less), top: 0, width: 720 - Number(less), height: 1280 })
        .png()
        .toBuffer(),
      left: 0,
      top: 0,
    },
    {
      input: svg(
        `<path d="M${163 - less} 565 q-2 -14 -12 -26" stroke="#fdf6ea" stroke-width="30" stroke-linecap="round" fill="none"/>`,
      ),
    },
  ])
  .png()
  .toFile(out);

async function gone() {
  const { data } = await sharp(from)
    .resize(720, 1280, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const at = (x, y) => `rgb(${[0, 1, 2].map((c) => data[3 * (y * 720 + x) + c]).join()})`;
  const lines = [0, 1, 2]
    .map(
      (i) =>
        `<path d="M${60 + 90 * i} ${1000 - 6 * i} L${230 + 90 * i} ${905 + 8 * i}" stroke="#6f6a1c" stroke-width="3"/>`,
    )
    .join('');
  const patch = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280">
    <polygon points="0,380 446,380 446,882 0,826" fill="${at(300, 420)}"/>
    <polygon points="0,826 450,882 450,928 0,864" fill="${at(20, 846)}"/>
    <polygon points="0,864 450,928 450,935 330,985 60,1010 0,1010" fill="${at(30, 900)}"/>${lines}
    <ellipse cx="394" cy="772" rx="56" ry="158" fill="#056f8c"/><ellipse cx="388" cy="766" rx="56" ry="158" fill="#f0608c"/>
    <ellipse cx="386" cy="758" rx="45" ry="139" fill="none" stroke="#ffa6c2" stroke-width="9"/><ellipse cx="380" cy="766" rx="20" ry="58" fill="#3a1420"/></svg>`);
  await sharp(from)
    .resize(720, 1280, { fit: 'fill' })
    .composite([{ input: patch }])
    .png()
    .toFile(out);
}
