import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Builds episodes/<id>-<slug>/work/shots/picked.html showing only accepted picks with their text. */
const episodeId = process.argv[2];
if (!episodeId) {
  console.error('usage: node tools/build-picked-html.mjs <episodeId>');
  process.exit(1);
}

const escapeHtml = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const root = process.cwd();
const episodesDir = resolve(root, 'episodes');
const folder = readdirSync(episodesDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && (e.name === episodeId || e.name.startsWith(`${episodeId}-`)))
  .map((e) => e.name)[0];
if (!folder) {
  console.error(`no episode folder for ${episodeId}`);
  process.exit(1);
}
const workRel = `episodes/${folder}/work`;
const plan = JSON.parse(readFileSync(resolve(root, workRel, 'plan.json'), 'utf8'));
const cards = plan.shots
  .map(
    (s) =>
      `    <figure><img src="picked/${escapeHtml(s.id)}.png" alt="${escapeHtml(s.id)} — ${escapeHtml(s.beat)}" loading="lazy"><figcaption><b>${escapeHtml(s.id)}</b> — ${escapeHtml(s.beat)}<span class="line">„${escapeHtml(s.scriptLine)}“</span><details><summary>Bild-Prompt</summary><span class="prompt">${escapeHtml(s.prompt)}</span></details></figcaption></figure>`,
  )
  .join('\n');
const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Episode ${escapeHtml(episodeId)} — Akzeptierte Bilder</title><style>
:root{color-scheme:dark}
body{margin:0;padding:24px;background:#1b1712;color:#f2e3c6;font-family:Georgia,serif}
h1{font-size:20px;letter-spacing:.08em;text-transform:uppercase;margin:0 0 20px;color:#d4af5a}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
figure{margin:0;background:#2e2118;border:1px solid #4a3a28}
img{display:block;width:100%;height:auto;aspect-ratio:9/16;object-fit:cover;background:#120f0c}
figcaption{padding:8px 10px;font-size:13px;color:#c98b3b;display:flex;flex-direction:column;gap:6px}
.line{color:#f2e3c6;font-size:16px;line-height:1.35}
details{font-size:11px;color:#9b8a6a}
details summary{cursor:pointer}
.prompt{display:block;margin-top:6px;line-height:1.4}
</style></head><body>
  <h1>Episode ${escapeHtml(episodeId)} — Akzeptierte Bilder</h1>
  <div class="grid">
${cards}
  </div>
</body></html>
`;
const out = resolve(root, workRel, 'shots', 'picked.html');
writeFileSync(out, html);
console.log(`wrote ${workRel}/shots/picked.html with ${plan.shots.length} shots`);
