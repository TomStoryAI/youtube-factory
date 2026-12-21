// Setup brief: one local HTML cheat-sheet per channel with every text the
// human needs while creating accounts by hand (handles, bio, description,
// avatar/banner paths) and click-to-copy buttons.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { channelDir, loadChannel, platformSession, STUDIO_ROOT } from './config.mjs';

const esc = (text) =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function copyRow(label, value) {
  return `<div class="row"><div class="label">${esc(label)}</div><div class="value"><code>${esc(value)}</code><button onclick="navigator.clipboard.writeText(this.previousElementSibling.textContent)">Kopieren</button></div></div>`;
}

export function renderBriefHtml(channel) {
  const slug = channel.slug;
  const ig = platformSession(channel, 'instagram');
  const tt = platformSession(channel, 'tiktok');
  const yt = platformSession(channel, 'youtube');
  const status = (value) =>
    value ? `<span class="ok">erledigt</span>` : `<span class="todo">offen</span>`;
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><title>${esc(channel.name)} — Account-Setup</title>
<style>
  body{font-family:Segoe UI,Arial,sans-serif;background:#F4E9D2;color:#1E1B18;margin:0;padding:32px;line-height:1.45}
  main{max-width:920px;margin:0 auto}
  h1{font-size:40px;margin:0 0 4px;letter-spacing:.5px}
  .sub{color:#1F5C63;font-weight:700;margin-bottom:28px}
  section{background:#fff8ea;border:3px solid #1E1B18;border-radius:18px;padding:20px 24px;margin:18px 0;box-shadow:6px 6px 0 #1F5C63}
  h2{margin:0 0 12px;font-size:24px}
  .row{display:flex;gap:12px;padding:6px 0;border-bottom:1px dashed #d8cba9;align-items:center}
  .label{width:190px;color:#1F5C63;font-weight:700}
  .value{flex:1;display:flex;gap:10px;align-items:center}
  code{background:#fff;padding:4px 8px;border-radius:6px;border:1px solid #d8cba9;font-size:15px;white-space:pre-wrap}
  button{background:#E0A526;border:2px solid #1E1B18;border-radius:8px;padding:4px 10px;font-weight:700;cursor:pointer}
  ol{margin:8px 0 0 20px;padding:0} li{margin:6px 0}
  .ok{background:#1F5C63;color:#fff;padding:2px 10px;border-radius:99px;font-size:13px}
  .todo{background:#D6452F;color:#fff;padding:2px 10px;border-radius:99px;font-size:13px}
  .note{font-size:14px;color:#4b4b4b;margin-top:10px}
  .paths{display:flex;gap:16px;flex-wrap:wrap;margin-top:10px}
  .paths figure{margin:0}.paths img{border:3px solid #1E1B18;border-radius:12px;background:#fff}
  .avatar{width:170px;height:170px}.banner{width:420px;height:auto}
  .warn{background:#fff1ee;border-color:#D6452F}
</style></head><body><main>
<h1>${esc(channel.name)} — Account-Setup</h1>
<div class="sub">${esc(channel.tagline || 'Der wahre Grund hinter deinem Alltag.')}</div>

<section><h2>1 · Copy-Vorlagen</h2>
${copyRow('Kanalname / Anzeigename', channel.name)}
${copyRow('Handle (Ziel)', channel.handle)}
${copyRow('Bio / Kurzbeschreibung', channel.bio)}
${copyRow('Kanalbeschreibung (YouTube)', channel.description)}
</section>

<section><h2>2 · YouTube ${status(channel.youtube?.channelId)}</h2>
<ol>
<li>Im bestehenden Chrome (Profil <code>${esc(yt.profileDir)}</code>, Port ${yt.port}) als Google-Konto eingeloggt sein.</li>
<li><code>https://www.youtube.com/channel_switcher</code> öffnen → <b>Kanal erstellen</b> → Name + Handle eingeben.</li>
<li>Falls Captcha/Telefon-Verifizierung (SMS-Code): <b>selbst abschließen</b>. (Eine Nummer verifiziert max. 2 Channels pro Jahr.)</li>
<li>Danach in diesem Terminal: <code>npm run channel:setup -- ${esc(slug)} --platform youtube</code> — das Skript erkennt die Channel-ID automatisch und speichert sie.</li>
</ol>
<p class="note">Channel-ID: <code>${esc(channel.youtube?.channelId || '— noch nicht erkannt —')}</code></p>
</section>

<section><h2>3 · Instagram ${status(channel.instagram?.status === 'done')}</h2>
<ol>
<li>Terminal: <code>npm run channel:launch -- ${esc(slug)} --site instagram</code> — startet das Channel-Chrome (Profil <code>${esc(ig.profileDir)}</code>, Port ${ig.port}).</li>
<li>Im Fenster <b>Konto manuell anlegen</b> (frische E-Mail, Bestätigungscode, Passwort, Username <code>${esc(ig.account)}</code>). Captcha/SMS selbst lösen.</li>
<li>Eingeloggt lassen. Terminal: <code>npm run channel:setup -- ${esc(slug)} --platform instagram</code> — prüft Login, setzt Avatar/Bio/Name, speichert den Status.</li>
</ol>
<p class="note">Kein Passwort in Dateien speichern — Passwort-Manager nutzen. Ein Profil = ein Account (kein Account-Switching).</p>
</section>

<section><h2>4 · TikTok ${status(channel.tiktok?.status === 'done')}</h2>
<ol>
<li>Terminal: <code>npm run channel:launch -- ${esc(slug)} --site tiktok</code> — Channel-Chrome (Profil <code>${esc(tt.profileDir)}</code>, Port ${tt.port}).</li>
<li>Im Fenster <b>Konto manuell anlegen</b>: <code>https://www.tiktok.com/signup</code> → E-Mail + Geburtsdatum + Passwort → Code aus E-Mail → Username <code>${esc(tt.account)}</code>. (1 E-Mail = 1 Konto.)</li>
<li>Eingeloggt lassen. Terminal: <code>npm run channel:setup -- ${esc(slug)} --platform tiktok</code> — prüft Login, setzt Avatar/Bio/Name, speichert den Status.</li>
</ol>
</section>

<section><h2>5 · Kanal-Assets</h2>
<div class="paths">
<figure><img class="avatar" src="assets/avatar.png" alt="Avatar"><figcaption>Avatar 1080×1080</figcaption></figure>
<figure><img class="banner" src="assets/banner.png" alt="Banner"><figcaption>Banner 2048×1152</figcaption></figure>
</div>
<p class="note">Dateien: <code>${esc(relative(STUDIO_ROOT, join(channelDir(slug), 'assets', 'avatar.png')))}</code> und <code>.../banner.png</code>. Neu erzeugen: <code>npm run channel:assets -- ${esc(slug)}</code>.</p>
</section>

<section class="warn"><h2>Regeln</h2>
<ul>
<li>Nie Captcha-Solving-Dienste, SMS-Aktivierungen, gekaufte Konten oder Anti-Detect-Browser verwenden.</li>
<li>Konten immer selbst anlegen (ToS von Instagram/TikTok verbietet automatisierte Konto-Erstellung; Captcha/SMS sind menschliche Schritte).</li>
<li>KI-Kennzeichnung auf allen Plattformen aktivieren; pro Channel eigenständige Inhalte, keine 1:1-Duplikate.</li>
</ul></section>
</main></body></html>
`;
}

export function writeBrief(slug) {
  const channel = loadChannel(slug);
  const out = join(channelDir(slug), 'setup-brief.html');
  mkdirSync(channelDir(slug), { recursive: true });
  writeFileSync(out, renderBriefHtml(channel));
  return out;
}

export function briefExists(slug) {
  return existsSync(join(channelDir(slug), 'setup-brief.html'));
}
