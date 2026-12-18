import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const CDP_HTTP = `http://127.0.0.1:${process.env.GEMINI_CDP_PORT ?? 9222}`;
const DL_DIR = resolve(join(tmpdir(), 'gemini-dcdl'));
const SHEET = process.env.GEMINI_SHEET
  ? resolve(process.env.GEMINI_SHEET)
  : resolve(ROOT, 'content/bible/moses/character-sheet-prompts.md');

function loadPrompts() {
  const md = readFileSync(SHEET, 'utf8');
  return [...md.matchAll(/```\n([\s\S]*?)\n```/g)].map((m) => m[1].trim());
}

async function getPageTarget() {
  const res = await fetch(`${CDP_HTTP}/json/list`);
  const targets = await res.json();
  const page = targets.find((t) => t.type === 'page' && t.url.includes('gemini.google.com'));
  if (!page) throw new Error('No Gemini page target on CDP port');
  return page;
}

async function connect() {
  const page = await getPageTarget();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolveOpen, reject) => {
    ws.addEventListener('open', resolveOpen, { once: true });
    ws.addEventListener('error', () => reject(new Error('WebSocket error')), { once: true });
  });
  let id = 0;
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
      const msgId = ++id;
      pending.set(msgId, { resolve: res, reject: rej });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  return { ws, send };
}

async function evaluate(send, expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result?.value;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const [, , command, ...rest] = process.argv;
const { ws, send } = await connect();

try {
  if (command === 'state') {
    const value = await evaluate(
      send,
      `({
        title: document.title,
        url: location.href,
        text: (document.body?.innerText || '').slice(0, 3000),
        editor: (() => { const e = document.querySelector('.ql-editor'); return e ? { text: e.innerText, aria: e.getAttribute('aria-label') } : null; })(),
        images: [...document.querySelectorAll('img')].map(i => ({ alt: i.alt, src: i.src.slice(0, 160), w: i.naturalWidth, h: i.naturalHeight })).filter(i => i.src && !i.src.startsWith('data:image/svg')).slice(-20),
        buttons: [...document.querySelectorAll('button')].map(b => ({ aria: b.getAttribute('aria-label'), text: (b.innerText || '').trim().slice(0, 40) })).filter(x => x.aria || x.text).slice(-40)
      })`,
    );
    console.log(JSON.stringify(value, null, 2));
  } else if (command === 'newchat') {
    await send('Page.navigate', { url: 'https://gemini.google.com/app' });
    const deadline = Date.now() + 30000;
    let ready = false;
    while (Date.now() < deadline) {
      await sleep(500);
      ready = await evaluate(send, `!!document.querySelector('.ql-editor')`);
      if (ready) break;
    }
    console.log(JSON.stringify({ ready }));
    if (!ready) process.exitCode = 1;
  } else if (command === 'typefile') {
    const text = readFileSync(rest[0], 'utf8').trim();
    await evaluate(
      send,
      `(() => { const e = document.querySelector('.ql-editor'); if (!e) throw new Error('no editor'); e.focus(); document.execCommand('selectAll', false, null); document.execCommand('delete', false, null); return true; })()`,
    );
    await sleep(200);
    await send('Input.insertText', { text });
    await sleep(500);
    const editorText = await evaluate(send, `document.querySelector('.ql-editor').innerText`);
    console.log(JSON.stringify({ typed: editorText.slice(0, 120), length: editorText.length }));
  } else if (command === 'type') {
    const prompts = loadPrompts();
    const idx = Number(rest[0]);
    const text = rest.slice(1).join(' ') || prompts[idx];
    if (!text) throw new Error(`no prompt ${idx}`);
    await evaluate(
      send,
      `(() => { const e = document.querySelector('.ql-editor'); if (!e) throw new Error('no editor'); e.focus(); document.execCommand('selectAll', false, null); document.execCommand('delete', false, null); return true; })()`,
    );
    await sleep(200);
    await send('Input.insertText', { text });
    await sleep(500);
    const editorText = await evaluate(send, `document.querySelector('.ql-editor').innerText`);
    console.log(JSON.stringify({ typed: editorText.slice(0, 120), length: editorText.length }));
  } else if (command === 'send') {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    console.log('sent');
  } else if (command === 'waitimg') {
    const target = Number(rest[0]) || 1;
    const timeoutMs = (Number(rest[1]) || 120) * 1000;
    const deadline = Date.now() + timeoutMs;
    let ready = false;
    let last = null;
    while (Date.now() < deadline) {
      last = await evaluate(
        send,
        `({
          count: [...document.querySelectorAll('img')].filter(i => (i.alt || '').includes('KI-generiert') && i.naturalWidth > 300).length,
          stop: !!document.querySelector('button[aria-label="Antwort stoppen"]'),
          limit: /Limit erreicht|limit reached|You've reached/i.test((document.querySelector('main')?.innerText || '') + ' ' + [...document.querySelectorAll('mat-snack-bar-container, .cdk-overlay-container')].map(e => e.innerText || '').join(' ')),
          tail: document.body.innerText.slice(-250)
        })`,
      );
      if (last.limit) {
        console.log(JSON.stringify({ ready: false, limit: true, ...last }, null, 2));
        process.exitCode = 1;
        last = null;
        break;
      }
      if (last.count >= target && !last.stop) {
        ready = true;
        break;
      }
      await sleep(1000);
    }
    if (last !== null) {
      console.log(JSON.stringify({ ready, ...last }, null, 2));
      if (!ready) process.exitCode = 1;
    }
  } else if (command === 'screenshot') {
    const path = rest[0] || 'screenshot.png';
    const result = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path, Buffer.from(result.data, 'base64'));
    console.log(path);
  } else if (command === 'eval') {
    const value = await evaluate(send, rest.join(' '));
    console.log(JSON.stringify(value, null, 2));
  } else if (command === 'click') {
    const aria = rest.join(' ');
    const res = await evaluate(
      send,
      `(() => { const b = [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || '').includes(${JSON.stringify(aria)})); if (!b) return false; b.click(); return true; })()`,
    );
    console.log(JSON.stringify({ clicked: res }));
  } else if (command === 'upload') {
    const file = rest[0];
    const { root } = await send('DOM.getDocument', { depth: -1 });
    const { nodeId } = await send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: 'input.hidden-file-input[accept^="image"]',
    });
    if (!nodeId) throw new Error('image file input not found');
    await send('DOM.setFileInputFiles', { nodeId, files: [file] });
    console.log('uploaded', file);
  } else if (command === 'download') {
    const dest = resolve(rest[0]);
    const dir = dirname(dest);
    mkdirSync(dir, { recursive: true });
    mkdirSync(DL_DIR, { recursive: true });
    await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL_DIR, eventsEnabled: true });
    const existing = new Set(readdirSync(DL_DIR).filter((f) => !f.endsWith('.crdownload')));
    const clicked = await evaluate(
      send,
      `(() => {
        const els = [...document.querySelectorAll('button, [role=button]')];
        const matches = els.filter(b => /herunterladen|download/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.innerText || '')));
        const b = matches[matches.length - 1];
        if (!b) return { ok: false, labels: els.map(e => e.getAttribute('aria-label')).filter(Boolean).slice(-30) };
        b.click();
        return { ok: true, label: b.getAttribute('aria-label') || b.innerText };
      })()`,
    );
    if (!clicked.ok) {
      console.log(JSON.stringify(clicked, null, 2));
      process.exit(1);
    }
    let saved;
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      await sleep(500);
      const files = readdirSync(DL_DIR).filter((f) => !existing.has(f));
      const done = files.find((f) => !f.endsWith('.crdownload') && statSync(join(DL_DIR, f)).size > 1000);
      if (done) {
        saved = join(DL_DIR, done);
        break;
      }
    }
    if (!saved) {
      console.log(JSON.stringify({ clicked: clicked.label, saved: null, dirFiles: readdirSync(DL_DIR) }, null, 2));
      process.exit(1);
    }
    if (existsSync(dest)) unlinkSync(dest);
    const { copyFileSync } = await import('node:fs');
    copyFileSync(saved, dest);
    unlinkSync(saved);
    console.log(JSON.stringify({ clicked: clicked.label, saved: dest, bytes: statSync(dest).size }, null, 2));
  } else {
    console.error('usage: gemini.mjs state|newchat|typefile <path>|type <idx> [text]|send|waitimg <n> <sec>|screenshot <path>|eval <expr>|click <aria>|upload <path>|download <path>');
    process.exit(1);
  }
} finally {
  ws.close();
}
