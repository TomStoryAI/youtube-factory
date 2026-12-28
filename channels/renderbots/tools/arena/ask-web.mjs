#!/usr/bin/env node
/**
 * Asks ChatGPT and Gemini for a design in the shared Chrome, each try in a new chat, one JSON answer, no testing.
 * Usage: node tools/arena/ask-web.mjs <task.md> <out dir> [--rounds 3] [--models chatgpt,gemini]
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    rounds: { type: 'string', default: '3' },
    models: { type: 'string', default: 'chatgpt,gemini' },
  },
});
const HOME = join(import.meta.dirname, '../../../../packages/platforms/tools/consultant');
const TOOL = { chatgpt: 'chatgpt.mjs', gemini: 'ask.mjs' };
const [task, out] = positionals.map((p) => resolve(p));
mkdirSync(out, { recursive: true });

const ask = (tool) =>
  new Promise((done, fail) => {
    const child = spawn(process.execPath, [join(HOME, tool), task], { windowsHide: true });
    let [text, errors] = ['', ''];
    child.stdout.setEncoding('utf8').on('data', (d) => (text += d));
    child.stderr.setEncoding('utf8').on('data', (d) => (errors += d));
    child.on('close', (code) => (code ? fail(new Error(errors.slice(0, 300))) : done(text)));
  });

await Promise.all(
  values.models.split(',').map(async (name) => {
    if (!TOOL[name]) throw new Error(`unknown model ${name}`);
    for (let rep = 1; rep <= Number(values.rounds); rep++) {
      const file = join(out, `${name}-${rep}.json`);
      // Never ask twice: the first answer counts, good or bad.
      if (existsSync(file)) continue;
      try {
        const text = await ask(TOOL[name]);
        let design = null;
        try {
          design = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
        } catch {
          // An unreadable answer is a result too.
        }
        const run = { name, rep, at: new Date().toISOString(), design, text };
        writeFileSync(file, `${JSON.stringify(run, null, 1)}\n`);
        console.log(name, rep, design ? 'ok' : 'UNREADABLE');
      } catch (error) {
        process.exitCode = 1;
        console.log(name, rep, 'FAILED', String(error));
      }
    }
  }),
);
