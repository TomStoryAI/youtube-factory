// Extracts the Wissens-Walter character reference prompts from the episode
// content.md (section "Charakter-Referenzbilder") into
// content/bible/walter/prompts/<name>.txt, ready for gemini.mjs gen.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const content = readFileSync(
  join(ROOT, 'episodes/001-tuereffekt-warum-du-alles-vergisst/content.md'),
  'utf8',
);
const look = readFileSync(join(ROOT, 'content/bible/look.md'), 'utf8');
const styleSuffix = look.match(/```\n(vertical 9:16[^\n]+)\n```/)?.[1];
if (!styleSuffix) throw new Error('style suffix missing in look.md');

const section = content.split('**Charakter-Referenzbilder')[1].split('### 4.2')[0];
const outDir = join(ROOT, 'content/bible/walter/prompts');
mkdirSync(outDir, { recursive: true });

const parts = section.split(/^\d+\. `/m).slice(1);
let count = 0;
for (const part of parts) {
  const fileMatch = part.match(/^([^`\n]+\.png)`/);
  if (!fileMatch) continue;
  const file = fileMatch[1];
  let body = part.slice(fileMatch[0].length).trim();
  const fence = body.match(/```\n([\s\S]*?)\n```/);
  if (fence) {
    body = fence[1].trim();
  } else {
    const start = body.indexOf('`');
    const end = body.lastIndexOf('`');
    body = start >= 0 && end > start ? body.slice(start + 1, end) : body;
    body = body.replace(/\s*\+\s*Style suffix\.?\s*$/i, '').trim();
    if (!body.includes('vertical 9:16')) body = `${body} ${styleSuffix}`;
  }
  if (!body.includes(styleSuffix))
    throw new Error(`${file}: style suffix missing after extraction`);
  const name = file.replace(/\.png$/, '.txt');
  writeFileSync(join(outDir, name), `${body}\n`);
  console.log(`${name} (${body.length} chars)`);
  count += 1;
}
console.log(`wrote ${count} prompt files to content/bible/walter/prompts/`);
