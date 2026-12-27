#!/usr/bin/env node
/** Works out skin and hair of every creature once, all at the same time, and keeps them in tools/three/build/ (not in git). */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLANS } from './three/critters.js';
import { work } from './three/sculpt.js';

const here = fileURLToPath(import.meta.url);
const three = join(dirname(here), 'three');
const folder = join(three, 'build');
const source = ['critters.js', 'sculpt.js']
  .map((f) => readFileSync(join(three, f), 'utf8'))
  .join('');
const mark = `// ${createHash('sha256').update(source).digest('hex')}`;
const file = (name) => join(folder, `${name}.js`);
const fresh = (name) => existsSync(file(name)) && readFileSync(file(name), 'utf8').startsWith(mark);

const only = process.argv[2] === '--one' ? process.argv[3] : undefined;
if (only) {
  const data = work(PLANS[only]());
  const parts = [];
  const chunks = [];
  let at = 0;
  for (const [key, list] of Object.entries(data)) {
    const bytes = Buffer.from(list.buffer, list.byteOffset, list.byteLength);
    parts.push([key, list.constructor.name, at, list.length]);
    const gap = (4 - (bytes.length % 4)) % 4;
    chunks.push(bytes, Buffer.alloc(gap));
    at += bytes.length + gap;
  }
  writeFileSync(
    file(only),
    `${mark}\nexport const parts = ${JSON.stringify(parts)};\nexport default '${Buffer.concat(chunks).toString('base64')}';\n`,
  );
  console.log(
    `${only}: ${data.position.length / 3} points, ${(data.hRoot?.length ?? 0) / 3} hairs`,
  );
} else {
  mkdirSync(folder, { recursive: true });
  const codes = await Promise.all(
    Object.keys(PLANS)
      .filter((name) => !fresh(name))
      .map(
        (name) =>
          new Promise((done) => {
            spawn(process.execPath, [here, '--one', name], { stdio: 'inherit' }).on('close', done);
          }),
      ),
  );
  if (codes.some(Boolean)) process.exit(1);
}
