// Helper for episode 012: generate one ref/pose image on the Gemini Chrome on
// port 9224 (GEMINI_CDP_PORT). Same flow as gemini.mjs gen, but with the
// sidebar-safe limit detection (like shotgen.mjs) — the generic gen/waitimg
// limit regex reads raw <main> text and false-positives on old sidebar chats
// titled "Limit erreicht".
// usage: node gen-pose.mjs <prompt.txt> <dest.png> [--ref <image>]
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';

const [promptFile, destArg, ...rest] = process.argv.slice(2);
if (!promptFile || !destArg) {
  console.error('usage: gen-pose.mjs <prompt.txt> <dest.png> [--ref <image>]');
  process.exit(1);
}
let ref = null;
for (let i = 0; i < rest.length; i++) if (rest[i] === '--ref') ref = resolve(rest[++i]);
const PORT = Number(process.env.GEMINI_CDP_PORT ?? 9224);
const prompt = readFileSync(resolve(promptFile), 'utf8').trim();
const dest = resolve(destArg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = list.find((t) => t.type === 'page' && t.url.includes('gemini.google.com'));
if (!page) throw new Error(`no Gemini page on port ${PORT}`);
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true });
  ws.addEventListener('error', () => rej(new Error('ws error')), { once: true });
});
let msgId = 0;
const pending = new Map();
ws.addEventListener('message', async (event) => {
  const text = typeof event.data === 'string' ? event.data : await event.data.text();
  const msg = JSON.parse(text);
  if (msg.id && pending.has(msg.id)) {
    const { resolve: r, reject: j } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) j(new Error(JSON.stringify(msg.error)));
    else r(msg.result);
  }
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const id = ++msgId;
    pending.set(id, { resolve: res, reject: rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result?.value;
}

try {
  await send('Page.navigate', { url: 'https://gemini.google.com/app' });
  let editor = false;
  for (let t = 0; t < 60; t++) {
    await sleep(500);
    if (await evaluate(`!!document.querySelector('.ql-editor')`)) {
      editor = true;
      break;
    }
  }
  if (!editor) throw new Error('Gemini editor did not load');
  await sleep(800);

  if (ref) {
    const { root } = await send('DOM.getDocument', { depth: -1 });
    const { nodeId } = await send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: 'input.hidden-file-input[accept^="image"]',
    });
    if (!nodeId) throw new Error('image file input not found');
    await send('DOM.setFileInputFiles', { nodeId, files: [ref] });
    let attached = false;
    for (let t = 0; t < 60; t++) {
      await sleep(500);
      const count = await evaluate(`[...document.querySelectorAll('img.gem-attachment-style-img')].length`);
      if (count >= 1) {
        attached = true;
        break;
      }
    }
    if (!attached) throw new Error('ref image did not attach');
    await sleep(800);
  }

  await evaluate(
    `(() => { const e = document.querySelector('.ql-editor'); if (!e) throw new Error('no editor'); e.focus(); document.execCommand('selectAll', false, null); document.execCommand('delete', false, null); return true; })()`,
  );
  await sleep(200);
  await send('Input.insertText', { text: prompt });
  await sleep(900);
  const typed = await evaluate(`document.querySelector('.ql-editor').innerText`);
  if (!typed || typed.trim().length < 20) throw new Error('prompt did not type');

  const clicked = await evaluate(
    `(() => { const buttons = [...document.querySelectorAll('button')].filter(b => (b.getAttribute('aria-label') || '').includes('Nachricht senden')); const b = buttons[buttons.length - 1]; if (!b) return false; b.click(); return true; })()`,
  );
  if (!clicked) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  }

  const STATE_EXPR = `(() => {
    const mainEl = document.querySelector('main');
    let clean = '';
    if (mainEl) {
      const c = mainEl.cloneNode(true);
      c.querySelectorAll('side-navigation-v2, side-navigation, nav, [role="navigation"]').forEach(e => e.remove());
      clean = c.innerText || '';
    }
    const overlays = [...document.querySelectorAll('mat-snack-bar-container, .cdk-overlay-container')].map(e => e.innerText || '').join(' ');
    const responses = [...document.querySelectorAll('response-element')];
    let imgReady = false, moreReady = false, respText = '';
    for (const r of responses) {
      const imgs = [...r.querySelectorAll('img')].filter(i => (i.alt || '').includes('KI-generiert') && i.naturalWidth > 300);
      if (imgs.length) {
        imgReady = true;
        respText = (r.innerText || '').slice(0, 120);
        moreReady = [...r.querySelectorAll('button')].some(b => /Weitere Optionen|More options/i.test(b.getAttribute('aria-label') || ''));
      }
    }
    const stop = [...document.querySelectorAll('button')].some(b => (b.getAttribute('aria-label') || '').includes('Antwort stoppen'));
    const limit = /Limit erreicht|limit reached|You've reached/i.test(clean + ' ' + overlays);
    const m = (clean + ' ' + overlays).match(/.{0,80}(?:Limit erreicht|limit reached|You've reached).{0,140}/i);
    return { stop, imgReady, moreReady, limit, respText, limitSnippet: limit && m ? m[0] : '' };
  })()`;

  let state = null;
  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    await sleep(1500);
    state = await evaluate(STATE_EXPR);
    if (state.limit) throw new Error('limit: ' + (state.limitSnippet || 'limit reached'));
    if (state.imgReady && state.moreReady && !state.stop) break;
  }
  if (!state || !state.imgReady) throw new Error('image did not finish: ' + JSON.stringify(state));
  await sleep(1000);

  const menu = await evaluate(`(() => {
    const rs = [...document.querySelectorAll('response-element')];
    for (let i = rs.length - 1; i >= 0; i--) {
      const r = rs[i];
      const imgs = [...r.querySelectorAll('img')].filter(i => (i.alt || '').includes('KI-generiert') && i.naturalWidth > 300);
      if (!imgs.length) continue;
      const more = [...r.querySelectorAll('button')].find(b => /Weitere Optionen|More options/i.test(b.getAttribute('aria-label') || ''));
      if (more) { more.click(); return 'clicked:' + i; }
    }
    return 'no more button';
  })()`);
  if (!menu.startsWith('clicked')) throw new Error('menu: ' + menu);
  await sleep(900);

  const dlDir = resolve(dirname(dest), '_dl');
  mkdirSync(dlDir, { recursive: true });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dlDir, eventsEnabled: true });
  const existing = new Set(readdirSync(dlDir));
  const dlClicked = await evaluate(
    `(() => { const items = [...document.querySelectorAll('[role=menuitem], [role=button], button')]; const dl = items.filter(b => /herunterladen|download/i.test((b.innerText || '') + ' ' + (b.getAttribute('aria-label') || ''))).pop(); if (dl) { dl.click(); return (dl.innerText || dl.getAttribute('aria-label') || 'ok').slice(0, 60); } return false; })()`,
  );
  if (!dlClicked) throw new Error('download item not found');
  let saved = null;
  const dlDeadline = Date.now() + 45000;
  while (Date.now() < dlDeadline) {
    await sleep(500);
    const files = readdirSync(dlDir).filter((f) => !existing.has(f));
    const done = files.find((f) => !f.endsWith('.crdownload') && statSync(join(dlDir, f)).size > 1000);
    if (done) {
      saved = join(dlDir, done);
      break;
    }
  }
  if (!saved) throw new Error('download did not produce file');
  const meta = await sharp(saved).metadata();
  await sharp(saved).png().toFile(dest);
  unlinkSync(saved);
  console.log(JSON.stringify({ ok: true, dest, w: meta.width, h: meta.height, format: meta.format }));
} catch (error) {
  console.error(JSON.stringify({ ok: false, error: String(error?.message || error) }));
  process.exitCode = 1;
} finally {
  try {
    ws.close();
  } catch {
    /* ignore */
  }
}
