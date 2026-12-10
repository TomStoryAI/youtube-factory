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

const OPTION_FILE = /^(\d{2})([a-z])\.(png|jpe?g)$/i;

/**
 * Scans a raw shot folder (NN[a-z].png|jpg) and writes a contact-sheet HTML grid.
 * Returns the groups so the CLI can report how many options were found.
 */
export function buildContactSheet(rawDir: string, outHtml: string): ContactGroup[] {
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
  const cards = result
    .map((group) => {
      const cells = group.options
        .map((option) => {
          const src = relative(base, option.file).replace(/\\/g, '/');
          return `<figure>
  <img src="${src}" alt="${option.label}" loading="lazy" />
  <figcaption>${option.label}</figcaption>
</figure>`;
        })
        .join('\n');
      return `<section>
<h2>Shot ${group.shot}</h2>
<div class="grid">
${cells}
</div>
</section>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Contact sheet</title>
<style>
  body { margin: 0; padding: 24px; background: #1c1917; color: #f5f0e6; font-family: system-ui, sans-serif; }
  h1 { font-size: 20px; }
  h2 { font-size: 15px; letter-spacing: .08em; text-transform: uppercase; color: #d4af5a; margin: 28px 0 10px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
  figure { margin: 0; background: #292524; border-radius: 6px; overflow: hidden; }
  img { display: block; width: 100%; aspect-ratio: 9 / 16; object-fit: cover; }
  figcaption { padding: 8px 10px; font-size: 22px; font-weight: 800; letter-spacing: .04em; }
</style>
</head>
<body>
<h1>Contact sheet — reply with picks like <code>01B 02A 03C</code></h1>
${cards}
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
