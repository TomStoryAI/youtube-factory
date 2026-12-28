/** Only one program at a time may switch channels in the shared Chrome. The hold ends with the program. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const FILE = join(import.meta.dirname, '..', '..', '.cache', 'studio.lock');

function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

/** Waits until Chrome is free, at most `waitMs`; then throws. */
export async function holdStudio({ waitMs = 5 * 60_000, file = FILE, pid = process.pid } = {}) {
  const end = Date.now() + waitMs;
  mkdirSync(dirname(file), { recursive: true });
  for (;;) {
    try {
      writeFileSync(file, String(pid), { flag: 'wx' });
      process.on('exit', () => rmSync(file, { force: true }));
      return;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    let holder = 0;
    try {
      holder = Number(readFileSync(file, 'utf8'));
    } catch {
      continue; // just released
    }
    if (holder === pid) return;
    if (!alive(holder)) {
      rmSync(file, { force: true });
      continue;
    }
    if (Date.now() >= end) throw new Error('Chrome is busy with another upload or comment round');
    await new Promise((done) => setTimeout(done, Math.min(2000, waitMs)));
  }
}
