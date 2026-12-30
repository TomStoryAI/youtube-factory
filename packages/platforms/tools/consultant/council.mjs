#!/usr/bin/env node
/**
 * The council: Gemini and ChatGPT get the same question, without seeing each other, and may then attack each other.
 *   npm run council -- <prompt.txt> [--file film.mp4] [--debate] [--chat <Gemini chat address>]
 * Gemini watches the film with sound. ChatGPT gets one sheet of pictures from it. ChatGPT speaks in the shared Chrome;
 * if nobody is signed in there, through the owner's Codex login. Everything here goes to Google and OpenAI: no secrets,
 * nothing personal. Every session is kept in .cache/council/. The manager decides, the council only advises.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const KEEP = join(import.meta.dirname, '..', '..', '.cache', 'council');

/** One line of an error that says what to do, without tokens or stack traces. */
export function reason(name, stderr) {
  if (/log ?out and sign in|not logged in|401 Unauthorized/i.test(stderr))
    return `${name} is signed out; the owner has to run: codex login`;
  if (/signed out in the shared Chrome/.test(stderr))
    return `${name} is signed out; the owner has to sign in at chatgpt.com in the factory's Chrome`;
  if (/took no picture/.test(stderr))
    return `${name} has NOT seen the film (picture limit of the free plan, try again in 20 minutes)`;
  return `${name} gave no answer: ${/^(?:Error|ERROR):? (.{1,160})/m.exec(stderr)?.[1] ?? 'unknown reason'}`;
}

export function rebuttal(question, own, other, name) {
  return `${question}

---
You answered this before:

${own}

Another adviser (${name}) answered:

${other}

---
Second round. At most 150 words. Where is the other adviser wrong, where right, and what is your final verdict? Do not be polite, and do not agree just to agree.`;
}

function run(command, args, input, timeoutMs) {
  return new Promise((done) => {
    const child = spawn(command, args, { windowsHide: true });
    const timer = setTimeout(() => child.kill(), timeoutMs);
    let out = '';
    let err = '';
    child.stdout.on('data', (chunk) => {
      out += chunk;
    });
    child.stderr.on('data', (chunk) => {
      err += chunk;
    });
    child.stdin.on('error', () => {});
    child.on('error', (error) => {
      clearTimeout(timer);
      done({ ok: false, out, err: `Error: ${error.message}` });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      done({ ok: code === 0, out, err });
    });
    child.stdin.end(input);
  });
}

/** 24 pictures of the film, evenly spread, on one sheet. */
function sheet(film, folder) {
  const probe = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', film],
    { encoding: 'utf8' },
  );
  const seconds = Number(probe.stdout);
  if (!(seconds > 0)) throw new Error(`cannot read ${film}`);
  const file = join(folder, 'sheet.jpg');
  const look = `fps=${24 / seconds},scale=240:-2,tile=8x3`;
  const { status } = spawnSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-i',
    film,
    '-vf',
    look,
    '-frames:v',
    '1',
    file,
  ]);
  if (status !== 0) throw new Error('ffmpeg could not make the picture sheet');
  return file;
}

/** A small copy: the full film takes too long to hand over to the browser. */
function small(film, folder) {
  const file = join(folder, 'film.mp4');
  const video = ['-vf', 'scale=720:-2', '-c:v', 'libx264', '-crf', '25', '-preset', 'fast'];
  const audio = ['-c:a', 'aac', '-b:a', '160k'];
  const { status } = spawnSync('ffmpeg', [
    ...['-y', '-v', 'error', '-i', film],
    ...video,
    ...audio,
    file,
  ]);
  if (status !== 0) throw new Error('ffmpeg could not make the small copy');
  return file;
}

async function gemini(prompt, { folder, file, chat }) {
  const ask = join(folder, 'gemini.txt');
  writeFileSync(ask, prompt);
  const args = [join(import.meta.dirname, 'ask.mjs'), ask];
  if (file) args.push('--file', file);
  if (chat) args.push('--chat', chat);
  const { ok, out, err } = await run(process.execPath, args, '', 420_000);
  if (!ok) return { name: 'Gemini', error: reason('Gemini', err) };
  const address = /\[chat\] (\S+)/.exec(out)?.[1];
  const text = out.replace(/\n\[chat\][\s\S]*$/, '').replace(/^Gemini hat gesagt\s*/, '');
  return { name: 'Gemini', text: text.trim(), chat: address };
}

const seen = (picture) =>
  picture
    ? 'The picture shows the film in 24 stills, left to right, top to bottom; you cannot hear it. '
    : '';

async function chatgpt(prompt, { folder, picture }) {
  const ask = join(folder, 'chatgpt-question.txt');
  writeFileSync(ask, `${seen(picture)}${prompt}`);
  const args = [join(import.meta.dirname, 'chatgpt.mjs'), ask];
  if (picture) args.push('--file', picture);
  const { ok, out, err } = await run(process.execPath, args, '', 420_000);
  if (ok && out.trim()) return { name: 'ChatGPT', text: out.trim() };
  const other = await codex(prompt, { folder, picture });
  return other.text ? other : { name: 'ChatGPT', error: reason('ChatGPT', err) };
}

async function codex(prompt, { folder, picture }) {
  // An empty folder and read-only: it is asked for an opinion, not for work on this computer.
  const empty = mkdtempSync(join(tmpdir(), 'council-'));
  const answer = join(folder, 'chatgpt.txt');
  rmSync(answer, { force: true });
  const args = [
    ...[
      'exec',
      '--sandbox',
      'read-only',
      '--disable',
      'shell_tool',
      '--skip-git-repo-check',
      '--ephemeral',
    ],
    ...['--ignore-user-config', '--ignore-rules', '--color', 'never', '-C', empty, '-o', answer],
    ...(picture ? ['-i', picture] : []),
    '-',
  ];
  const text = `Answer from your own judgement, without running commands or reading files. ${seen(picture)}\n\n${prompt}`;
  const { ok, err } = await run(process.env.CODEX_CLI_PATH ?? 'codex', args, text, 240_000);
  rmSync(empty, { recursive: true, force: true });
  if (!ok || !existsSync(answer)) return { name: 'ChatGPT', error: reason('ChatGPT', err) };
  return { name: 'ChatGPT', text: readFileSync(answer, 'utf8').trim() };
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      file: { type: 'string' },
      chat: { type: 'string' },
      debate: { type: 'boolean', default: false },
    },
  });
  if (positionals.length !== 1)
    throw new Error('usage: npm run council -- <prompt.txt> [--file film.mp4] [--debate]');
  // npm runs this in the package folder; paths belong to where the person stood.
  const from = process.env.INIT_CWD ?? process.cwd();
  const prompt = readFileSync(resolve(from, positionals[0]), 'utf8').trim();
  const file = values.file && resolve(from, values.file);
  if (file && !existsSync(file)) throw new Error(`no such file: ${file}`);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const folder = join(KEEP, stamp);
  mkdirSync(folder, { recursive: true });

  const picture = file && sheet(file, folder);
  const first = await Promise.all([
    gemini(prompt, { folder, file: file && small(file, folder), chat: values.chat }),
    chatgpt(prompt, { folder, picture }),
  ]);
  const parts = [`# Question\n\n${prompt}`];
  const say = (title, answers) => {
    for (const a of answers) parts.push(`# ${title}: ${a.name}\n\n${a.text ?? `(${a.error})`}`);
  };
  say('First answer', first);
  const [g, c] = first;
  if (values.debate && g.text && c.text)
    say(
      'After the debate',
      await Promise.all([
        gemini(rebuttal(prompt, g.text, c.text, c.name), { folder, chat: g.chat }),
        chatgpt(rebuttal(prompt, c.text, g.text, g.name), { folder, picture }),
      ]),
    );
  const record = join(folder, 'session.md');
  writeFileSync(record, `${parts.join('\n\n')}\n`);
  console.log(parts.slice(1).join('\n\n'));
  console.log(`\n[session] ${record}${g.chat ? `\n[chat] ${g.chat}` : ''}`);
  if (!g.text && !c.text) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) await main();
