// Photographs the pieces of a title for the film: node title.cjs EPISODE.json LANGUAGE OUTDIR
// The second line stands in the episode as "title_line": {"de": ...}; the first one is always "Tuli".
// Writes <nr>-paper.png and <nr>-thing.png (1920 x 1080, see-through) for every piece, title.json with their names and
// foot points, and all.png with everything. tools/blender/title.py moves them.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function browser() {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch {}
  }
  throw new Error('neither Chrome nor Edge could be started');
}

async function main([episode, language, out]) {
  if (!out) throw new Error('usage: node title.cjs EPISODE.json LANGUAGE OUTDIR');
  const text = JSON.parse(fs.readFileSync(episode, 'utf8')).title_line?.[language];
  if (!text) throw new Error(`no title_line for ${language} in ${episode}`);
  fs.mkdirSync(out, { recursive: true });
  const b = await browser();
  try {
    const page = await b.newPage({ viewport: { width: 1920, height: 1080 } });
    const file = path.join(__dirname, 'title.html').replace(/\\/g, '/');
    await page.goto(`file:///${file}#${encodeURIComponent(text)}`);
    await page.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 20000 });
    const shot = (name) => page.screenshot({ path: path.join(out, name), omitBackground: true });
    await shot('all.png');
    const pieces = await page.evaluate(() => window.PIECES);
    for (let n = 0; n < pieces.length; n++) {
      for (const layer of ['paper', 'thing']) {
        await page.evaluate(
          ([p, l]) => {
            for (const g of document.querySelectorAll('[data-p]'))
              g.style.display = g.dataset.p === String(p) && g.dataset.l === l ? '' : 'none';
          },
          [n, layer],
        );
        await shot(`${String(n).padStart(2, '0')}-${layer}.png`);
      }
    }
    fs.writeFileSync(
      path.join(out, 'title.json'),
      `${JSON.stringify({ text, pieces }, null, 1)}\n`,
    );
    console.log(`ok ${out}: ${pieces.length} pieces`);
  } finally {
    await b.close();
  }
}

main(process.argv.slice(2)).catch((e) => {
  console.error(e.message);
  process.exit(1);
});
