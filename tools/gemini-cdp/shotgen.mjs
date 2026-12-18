import {
  readFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
  statSync,
  unlinkSync,
} from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const CDP_HTTP = `http://127.0.0.1:${process.env.GEMINI_CDP_PORT ?? 9222}`;
const DL_DIR = resolve(join(tmpdir(), 'gemini-dcdl'));

const [, , episodeId, shotId, option] = process.argv;
if (!episodeId || !shotId || !option) {
  console.error('usage: node tools/gemini-cdp/shotgen.mjs <episodeId> <shotId> <a|b|c|d>');
  process.exit(1);
}

const episodesDir = resolve(ROOT, 'episodes');
const folder = readdirSync(episodesDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && (e.name === episodeId || e.name.startsWith(`${episodeId}-`)))
  .map((e) => e.name)[0];
if (!folder) throw new Error(`no episode folder for ${episodeId} in episodes/`);
const episodeDir = resolve(episodesDir, folder);
const planPath = resolve(episodeDir, 'work', 'plan.json');
const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const shot = plan.shots.find((s) => s.id === shotId);
if (!shot) throw new Error(`unknown shot ${shotId} in ${planPath}`);

// prompts.md is the editable source of prompt text when present.
const promptsPath = resolve(episodeDir, 'prompts.md');
if (existsSync(promptsPath)) {
  const md = readFileSync(promptsPath, 'utf8');
  for (const section of md.split(/^## /m).slice(1)) {
    const id = section.split(/\s+/)[0];
    if (id !== shotId) continue;
    const lines = section.split(/\r?\n/).slice(1);
    const body = [];
    let started = false;
    for (const line of lines) {
      if (line.startsWith('Speichern:')) break;
      if (!started) {
        if (/^(Zeile|Referenzen|Bewegung):/.test(line)) continue;
        if (line.trim() === '') continue;
        started = true;
      }
      body.push(line);
    }
    const prompt = body.join('\n').trim();
    if (prompt) shot.prompt = prompt;
    break;
  }
}

const allRefFiles = shot.refs
  .flatMap((key) => plan.refs[key] ?? [])
  .map((file) => resolve(ROOT, file));
const refLimit = Number(process.env.SHOT_REFS_MAX ?? 1);
const refFiles = refLimit > 0 ? allRefFiles.slice(0, refLimit) : allRefFiles;
const dest = resolve(episodeDir, 'work', 'shots', 'raw', `${shotId}${option}.png`);

if (existsSync(dest)) {
  console.log(JSON.stringify({ skipped: true, dest }));
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getPageTarget() {
  const res = await fetch(`${CDP_HTTP}/json/list`);
  const targets = await res.json();
  const page = targets.find(
    (t) => t.type === 'page' && t.url.includes('gemini.google.com'),
  );
  if (!page) throw new Error('No Gemini page target on CDP port');
  return page;
}

const page = await getPageTarget();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolveOpen, reject) => {
  ws.addEventListener('open', resolveOpen, { once: true });
  ws.addEventListener('error', () => reject(new Error('WebSocket error')), { once: true });
});
let msgId = 0;
const pending = new Map();
ws.addEventListener('message', async (event) => {
  const text = typeof event.data === 'string' ? event.data : await event.data.text();
  const msg = JSON.parse(text);
  if (msg.id && pending.has(msg.id)) {
    const { resolve: res, reject: rej } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) rej(new Error(JSON.stringify(msg.error)));
    else res(msg.result);
  }
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const id = ++msgId;
    pending.set(id, { resolve: res, reject: rej });
    ws.send(JSON.stringify({ id, method, params }));
  });

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result?.value;
}

async function newChat() {
  await send('Page.navigate', { url: 'https://gemini.google.com/app' });
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    await sleep(400);
    if (await evaluate(`!!document.querySelector('.ql-editor')`)) {
      await sleep(800);
      return;
    }
  }
  throw new Error('new chat editor did not appear');
}

async function uploadFiles(files) {
  if (files.length === 0) return;
  const { root } = await send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await send('DOM.querySelector', {
    nodeId: root.nodeId,
    selector: 'input.hidden-file-input[accept^="image"]',
  });
  if (!nodeId) throw new Error('image file input not found');
  await send('DOM.setFileInputFiles', { nodeId, files });
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    await sleep(500);
    const count = await evaluate(
      `[...document.querySelectorAll('img.gem-attachment-style-img')].length`,
    );
    if (count >= files.length) {
      await sleep(800);
      return;
    }
  }
  throw new Error(`upload preview did not reach ${files.length} files`);
}

async function typePrompt(text) {
  await evaluate(
    `(() => { const e = document.querySelector('.ql-editor'); if (!e) throw new Error('no editor'); e.focus(); document.execCommand('selectAll', false, null); document.execCommand('delete', false, null); return true; })()`,
  );
  await sleep(200);
  await send('Input.insertText', { text });
  await sleep(900);
  const typed = await evaluate(`document.querySelector('.ql-editor').innerText`);
  if (!typed || typed.trim().length < 20) throw new Error('prompt did not type');
}

async function sendPrompt() {
  const attempt = await evaluate(
    `(() => {
      const buttons = [...document.querySelectorAll('button')].filter(b => (b.getAttribute('aria-label') || '').includes('Nachricht senden'));
      const b = buttons[buttons.length - 1];
      if (!b) return false;
      b.click();
      return true;
    })()`,
  );
  if (!attempt) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  }
  const startDeadline = Date.now() + 8000;
  let started = false;
  while (Date.now() < startDeadline) {
    await sleep(400);
    started = await evaluate(
      `!!document.querySelector('button[aria-label="Antwort stoppen"]') || [...document.querySelectorAll('img')].some(i => (i.alt || '').includes('KI-generiert'))`,
    );
    if (started) break;
  }
  if (!started) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  }
}

async function waitForImage(timeoutMs = 900000) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    last = await evaluate(
      `({
        count: [...document.querySelectorAll('img')].filter(i => (i.alt || '').includes('KI-generiert') && i.naturalWidth > 300).length,
        stop: !!document.querySelector('button[aria-label="Antwort stoppen"]'),
        busy: !!document.querySelector('response-element .luma-veil-active'),
        ready: [...document.querySelectorAll('response-element')].some(r => [...r.querySelectorAll('button')].some(b => /Weitere Optionen|More options|Prompt kopieren|Copy prompt/i.test(b.getAttribute('aria-label') || ''))),
        limitShown: (() => { const main = document.querySelector('main')?.innerText || ''; const overlays = [...document.querySelectorAll('mat-snack-bar-container, .cdk-overlay-container')].map(e => e.innerText || '').join(' '); return /Limit erreicht|limit reached|You've reached/i.test(main + ' ' + overlays); })()
      })`,
    );
    if (last.limitShown) {
      throw new Error('Gemini image limit reached - wait for reset, do not retry');
    }
    // Nano Banana can leave the luma veil ("Bild wird mit Nano Banana 3 erstellt")
    // active after the image and its option buttons are already there, so a ready
    // response with at least one generated image counts as finished.
    if (last.count >= 1 && !last.stop && last.ready) {
      await sleep(1000);
      return last;
    }
    await sleep(1000);
  }
  throw new Error(`image did not finish: ${JSON.stringify(last)}`);
}

async function downloadImage(target) {
  mkdirSync(dirname(target), { recursive: true });
  mkdirSync(DL_DIR, { recursive: true });
  await send('Browser.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath: DL_DIR,
    eventsEnabled: true,
  });
  const existing = new Set(
    readdirSync(DL_DIR).filter((f) => !f.endsWith('.crdownload')),
  );
  // Gemini hides "Herunterladen" in the response's "Weitere Optionen" menu.
  const opened = await evaluate(
    `(() => {
      const imgs = [...document.querySelectorAll('img')].filter(i => (i.alt || '').includes('KI-generiert') && i.naturalWidth > 300);
      const img = imgs[imgs.length - 1];
      if (!img) return 'no generated image';
      let el = img;
      while (el && el.tagName !== 'RESPONSE-ELEMENT') el = el.parentElement;
      const scope = el || document;
      const more = [...scope.querySelectorAll('button')].find(b => /Weitere Optionen|More options/i.test(b.getAttribute('aria-label') || ''));
      if (more) {
        more.click();
        return 'menu';
      }
      const direct = [...document.querySelectorAll('button, [role=button]')].filter(b => /herunterladen|download/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.innerText || '')));
      const b = direct[direct.length - 1];
      if (b) { b.click(); return 'direct'; }
      return 'no options button';
    })()`,
  );
  if (opened === 'no generated image' || opened === 'no options button') {
    throw new Error(`download control not found (${opened})`);
  }
  if (opened === 'menu') await sleep(900);
  const clicked = await evaluate(
    `(() => {
      const items = [...document.querySelectorAll('[role=menuitem]')];
      const dl = items.find(b => /herunterladen|download/i.test((b.innerText || '') + ' ' + (b.getAttribute('aria-label') || '')));
      if (dl) { dl.click(); return true; }
      const els = [...document.querySelectorAll('button, [role=button]')];
      const matches = els.filter(b => /herunterladen|download/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.innerText || '')));
      const b = matches[matches.length - 1];
      if (!b) return false;
      b.click();
      return true;
    })()`,
  );
  if (!clicked) throw new Error('download button not found');
  let saved;
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    await sleep(500);
    const files = readdirSync(DL_DIR).filter((f) => !existing.has(f));
    const done = files.find(
      (f) => !f.endsWith('.crdownload') && statSync(join(DL_DIR, f)).size > 1000,
    );
    if (done) {
      saved = join(DL_DIR, done);
      break;
    }
  }
  if (!saved) throw new Error('download did not produce a file');
  if (existsSync(target)) unlinkSync(target);
  await sharp(saved).png().toFile(target);
  unlinkSync(saved);
}

try {
  await newChat();
  await uploadFiles(refFiles);
  await typePrompt(shot.prompt);
  await sendPrompt();
  await waitForImage();
  await downloadImage(dest);
  const bytes = statSync(dest).size;
  console.log(JSON.stringify({ ok: true, episode: episodeId, shot: shotId, option, refs: refFiles.length, dest, bytes }));
} catch (error) {
  console.error(JSON.stringify({ ok: false, episode: episodeId, shot: shotId, option, error: String(error) }));
  process.exitCode = 1;
} finally {
  ws.close();
}
