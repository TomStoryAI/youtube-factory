import { execFile } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { remotionCli } from '@youtube-factory/pipeline/episodes/build';
import { catalogMarkdown } from '../cartoon/catalog';

// Writes docs/CATALOG.md, the pictures of the kit and, with --art, avatar and banner.
const run = promisify(execFile);
const stills: [string, string][] = [
  ['Things', 'docs/catalog/things.png'],
  ['Dave', 'docs/catalog/dave.png'],
  ['Sets', 'docs/catalog/sets.png'],
  ...(process.argv.includes('--art')
    ? ([
        ['Avatar', 'assets/avatar.png'],
        ['Banner', 'assets/banner.png'],
      ] as [string, string][])
    : []),
];

mkdirSync('docs/catalog', { recursive: true });
mkdirSync('build/public', { recursive: true });
writeFileSync('docs/CATALOG.md', catalogMarkdown());
const cli = remotionCli(process.cwd());
const bundle = 'build/catalog-bundle';
await run(process.execPath, [cli, 'bundle', 'src/render/index.ts', `--out-dir=${bundle}`]);
// Three at a time: quick, without taking the whole computer.
for (let i = 0; i < stills.length; i += 3) {
  await Promise.all(
    stills
      .slice(i, i + 3)
      .map(([id, out]) => run(process.execPath, [cli, 'still', bundle, id, out, '--frame=0'])),
  );
}
console.log(`wrote docs/CATALOG.md and ${stills.map(([, out]) => out).join(', ')}`);
