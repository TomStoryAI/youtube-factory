import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

export interface ContactOption {
  label: string;
  file: string;
}

export interface ContactGroup {
  shot: string;
  options: ContactOption[];
}

/** Shot text shown next to the images in the review sheet. */
export interface ContactShotMeta {
  id: string;
  beat: string;
  scriptLine: string;
  prompt?: string;
  durationHint?: number;
}

const OPTION_FILE = /^(\d{2})([a-z])\.(png|jpe?g)$/i;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Scans a raw shot folder (NN[a-z].png|jpg) and writes a contact-sheet HTML grid.
 * When shot metadata is supplied, every planned shot is listed with its beat and
 * spoken/caption text, even before its images exist, so images can be judged
 * against the text they will appear with.
 */
export function buildContactSheet(
  rawDir: string,
  outHtml: string,
  shots: ContactShotMeta[] = [],
): ContactGroup[] {
  const groups = new Map<string, ContactOption[]>();

  for (const name of readdirSync(rawDir).sort()) {
    const match = OPTION_FILE.exec(name);
    if (!match) continue;
    const shot = match[1];
    const label = `${shot}${match[2].toUpperCase()}`;
    const file = join(rawDir, name);
    const options = groups.get(shot) ?? [];
    options.push({ label, file });
    groups.set(shot, options);
  }

  const result = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([shot, options]) => ({
      shot,
      options: options.sort((a, b) => a.label.localeCompare(b.label)),
    }));

  const base = dirname(outHtml);
  const metaById = new Map(shots.map((shot) => [shot.id, shot]));
  const orderedIds = [
    ...shots.map((shot) => shot.id),
    ...result.map((group) => group.shot).filter((shot) => !metaById.has(shot)),
  ];
  const groupById = new Map(result.map((group) => [group.shot, group]));

  const sections = orderedIds
    .map((shotId) => {
      const meta = metaById.get(shotId);
      const group = groupById.get(shotId);
      const cells = (group?.options ?? [])
        .map((option) => {
          const src = relative(base, option.file).replace(/\\/g, '/');
          return `<figure>
  <img src="${escapeHtml(src)}" alt="${escapeHtml(option.label)}" loading="lazy" />
  <figcaption>${escapeHtml(option.label)}</figcaption>
</figure>`;
        })
        .join('\n');
      const media =
        cells ||
        `<div class="pending">Noch kein Bild — erwartet unter <code>raw/${escapeHtml(shotId)}a.png</code></div>`;
      const heading = meta ? `${escapeHtml(meta.id)} — ${escapeHtml(meta.beat)}` : `Shot ${escapeHtml(shotId)}`;
      const line = meta
        ? `<p class="line">„${escapeHtml(meta.scriptLine)}“</p>`
        : '';
      const prompt = meta?.prompt
        ? `<details><summary>Bild-Prompt</summary><p class="prompt">${escapeHtml(meta.prompt)}</p></details>`
        : '';
      return `<section>
<h2>${heading}</h2>
${line}
${prompt}
<div class="grid">
${media}
</div>
</section>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Review — ${escapeHtml(shots[0]?.id ? `Episode ${shots[0].id}` : 'Contact sheet')}</title>
<style>
  body { margin: 0; padding: 24px; background: #1c1917; color: #f5f0e6; font-family: system-ui, sans-serif; }
  h1 { font-size: 20px; }
  h2 { font-size: 15px; letter-spacing: .08em; text-transform: uppercase; color: #d4af5a; margin: 32px 0 6px; }
  .line { margin: 0 0 10px; font-size: 20px; line-height: 1.35; color: #f2e3c6; font-family: Georgia, serif; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
  figure { margin: 0; background: #292524; border-radius: 6px; overflow: hidden; }
  img { display: block; width: 100%; aspect-ratio: 9 / 16; object-fit: cover; }
  figcaption { padding: 8px 10px; font-size: 22px; font-weight: 800; letter-spacing: .04em; }
  .pending { padding: 18px; border: 1px dashed #57534e; border-radius: 6px; color: #a8a29e; font-size: 13px; }
  details { margin: 0 0 10px; color: #a8a29e; font-size: 12px; }
  details summary { cursor: pointer; }
  .prompt { max-width: 80ch; line-height: 1.45; color: #d6d3d1; }
</style>
</head>
<body>
<h1>Review — Text und Bilder pro Shot</h1>
${sections}
</body>
</html>
`;

  writeFileSync(outHtml, html);
  return result;
}

/**
 * Copies the chosen option (e.g. "03b") to picked/03.png.
 */
export function pickShot(rawDir: string, pickedDir: string, choice: string): string {
  const match = /^(\d{2})([a-z])$/i.exec(choice.trim());
  if (!match) {
    throw new Error(`invalid choice "${choice}", expected NN[a-z] like 03b`);
  }

  const shot = match[1];
  const label = `${shot}${match[2].toUpperCase()}`;
  const candidate = readdirSync(rawDir).find((name) => {
    const found = OPTION_FILE.exec(name);
    return found !== null && `${found[1]}${found[2].toUpperCase()}` === label.toUpperCase();
  });

  if (!candidate) {
    throw new Error(`no option ${label} in ${rawDir}`);
  }

  mkdirSync(pickedDir, { recursive: true });
  const dest = join(pickedDir, `${shot}.png`);
  copyFileSync(join(rawDir, candidate), dest);
  return dest;
}
