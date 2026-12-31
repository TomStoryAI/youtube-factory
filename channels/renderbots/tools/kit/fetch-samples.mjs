#!/usr/bin/env node
/**
 * Fetches the real recordings of samples.json into .cache/sounds/kit, which stays on this computer.
 * All of them are CC0: a real orchestra (VSCO 2 Community Edition) and single sounds from freesound.org.
 * Ask the owner before a new entry is fetched: name, source, size.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const HOSTS = new Set(['raw.githubusercontent.com', 'cdn.freesound.org']);
const DIR = join('.cache', 'sounds', 'kit');
mkdirSync(DIR, { recursive: true });
/** A dropped line is tried again. */
async function get(url, tries = 5) {
  try {
    const answer = await fetch(url);
    return { answer, data: Buffer.from(await answer.arrayBuffer()) };
  } catch (error) {
    if (tries === 1) throw error;
    await new Promise((done) => setTimeout(done, 1500));
    return get(url, tries - 1);
  }
}
const list = JSON.parse(readFileSync(join(import.meta.dirname, 'samples.json'), 'utf8'));
let [fresh, bytes] = [0, 0];
for (const { name, url, size } of list) {
  if (!/^[\w#-]+$/.test(name) || !HOSTS.has(new URL(url).host)) throw new Error(`refused: ${name}`);
  const file = join(DIR, `${name}${extname(new URL(url).pathname)}`);
  if (existsSync(file) && statSync(file).size === size) continue;
  const { answer, data } = await get(url);
  const sound = data.subarray(0, 4).toString('latin1') === 'RIFF' || url.endsWith('.mp3');
  if (!answer.ok || data.length !== size || !sound)
    throw new Error(`${name}: ${answer.status}, ${data.length} instead of ${size} bytes`);
  writeFileSync(file, data);
  fresh++;
  bytes += data.length;
}
console.log(`${list.length} sounds there, ${fresh} new, ${(bytes / 1048576).toFixed(1)} MB`);
