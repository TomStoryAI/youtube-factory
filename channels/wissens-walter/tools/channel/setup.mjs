// Human-in-the-loop account setup wizard for a channel.
//
// What it DOES: starts the right Chrome profile/port, opens the right signup
// page, prints an exact checklist, waits for the human to finish the manual
// steps (captcha, SMS, password, e-mail code), detects the logged-in state,
// then fills what is safe to automate (bio / name / description) and stores
// the result in channels/<slug>/channel.json.
//
// What it deliberately does NOT do: create accounts automatically, solve
// captchas, or use SMS-activation services. Instagram/TikTok ToS forbid
// automated account creation; the human performs signup inside a normal
// browser window that the script opens for them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import {
  STUDIO_ROOT,
  channelDir,
  loadChannel,
  platformSession,
  updatePlatform,
} from './config.mjs';
import { cdpAlive, connect, hasCookie, launchChrome, openTab, sleep } from './browser.mjs';
import { writeBrief } from './brief.mjs';

const RULE = '='.repeat(64);

function banner(title, lines) {
  console.log(`\n${RULE}\n  HUMAN STEP — ${title}\n${RULE}`);
  for (const line of lines) console.log(`  ${line}`);
  console.log(`${RULE}\n`);
}

async function waitForHuman(rl, title, lines) {
  banner(title, lines);
  await rl.question('  → ENTER drücken, sobald du fertig bist … ');
}

async function ensureConnected(slug, platform) {
  const channel = loadChannel(slug);
  const session = platformSession(channel, platform);
  await launchChrome({ port: session.port, profileDir: session.profileDir });
  const { browser, context } = await connect(session.port);
  return { channel, session, browser, context };
}

// ------------------------------------------------------------------ YouTube

const CHANNEL_ID_RE = /UC[0-9A-Za-z_-]{22}/;

async function detectYoutubeChannelId(context, session) {
  const fromPages = () => {
    for (const page of context.pages()) {
      const match = page.url().match(CHANNEL_ID_RE);
      if (match) return match[0];
    }
    return '';
  };
  let found = fromPages();
  if (found) return found;

  // Ask YouTube who is signed in by opening the channel switcher / studio.
  const page = await openTab(context, 'https://www.youtube.com/channel_switcher');
  await sleep(3500);
  found = fromPages();
  if (found) return found;

  // Studio redirects to the most recently used channel.
  await page.goto('https://studio.youtube.com', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await sleep(5000);
  found = fromPages();
  if (found) return found;

  // Last resort: inspect links on the switcher page for channel IDs.
  try {
    const html = await page.content();
    const match = html.match(CHANNEL_ID_RE);
    if (match) return match[0];
  } catch {
    // ignore
  }
  return '';
}

async function setupYoutube(slug, rl) {
  const { session, context, browser } = await ensureConnected(slug, 'youtube');
  try {
    if (!(await cdpAlive(session.port))) throw new Error(`CDP port ${session.port} not reachable`);
    const page = await openTab(context, 'https://www.youtube.com/channel_switcher');
    await waitForHuman(rl, 'YouTube Brand-Channel anlegen', [
      'Chrome ist offen (bestehendes Google-Profil, Port ' + session.port + ').',
      '1. Auf der Seite „Kanal erstellen" / „Create a channel" wählen.',
      '2. Namen und Handle aus setup-brief.html eintragen (npm run channel:assets zeigt die Vorlagen).',
      '3. Falls Captcha oder Telefon-Verifizierung (SMS-Code) kommt: selbst abschließen.',
      '   (Merke: Eine Telefonnummer verifiziert max. 2 Channels pro Jahr.)',
      '4. Der neue Channel muss im Kanal-Wechsler auswählbar sein.',
    ]);

    let channelId = await detectYoutubeChannelId(context, session);
    while (!channelId) {
      const answer = (
        await rl.question(
          '  Channel-ID nicht automatisch gefunden. Channel-ID oder Studio-URL einfügen (oder leer = überspringen): ',
        )
      ).trim();
      if (!answer) break;
      const match = answer.match(CHANNEL_ID_RE);
      if (match) channelId = match[0];
      else console.log('  Keine gültige Channel-ID (UC…, 24 Zeichen) erkannt.');
    }

    if (!channelId) {
      console.log('  YouTube übersprungen — später erneut: npm run channel:setup -- ' + slug + ' --platform youtube');
      return false;
    }

    const channel = loadChannel(slug);
    updatePlatform(slug, 'youtube', {
      ...channel.youtube,
      channelId,
      status: 'done',
      updatedAt: new Date().toISOString(),
    });
    console.log(`  ✓ YouTube-Channel-ID gespeichert: ${channelId}`);
    console.log(`  Tipp: Beschreibung aus setup-brief.html in Studio → Anpassung einfügen (Avatar/Banner aus channels/${slug}/assets/).`);
    try {
      await page.close();
    } catch {
      // ignore
    }
    return true;
  } finally {
    // Leave the human's Chrome window open — the CDP connection ends with this process.
    void browser;
  }
}

// ---------------------------------------------------------------- Instagram

async function instagramLoggedIn(context) {
  return hasCookie(context, 'sessionid', 'instagram.com');
}

async function tryFillInstagram(context, channel) {
  const report = [];
  const page = await openTab(context, 'https://www.instagram.com/accounts/edit/');
  await sleep(4000);
  try {
    const fullName = page.locator('input[name="full_name"], input[aria-label*="full name" i], input[aria-label*="Name" i]').first();
    if (await fullName.count()) {
      await fullName.fill(channel.name);
      report.push('Name gesetzt');
    }
  } catch (error) {
    report.push(`Name: manuell (${error.message.split('\n')[0]})`);
  }
  try {
    const bio = page.locator('textarea[name="biography"], textarea[aria-label*="bio" i], textarea').first();
    if (await bio.count()) {
      await bio.fill(channel.bio ?? '');
      report.push('Bio gesetzt');
    }
  } catch (error) {
    report.push(`Bio: manuell (${error.message.split('\n')[0]})`);
  }
  try {
    const submit = page.getByRole('button', { name: /submit|save|speichern|übermitteln|fertig/i }).first();
    if (await submit.count()) {
      await submit.click();
      await sleep(2500);
      report.push('gespeichert');
    }
  } catch (error) {
    report.push(`Speichern: manuell (${error.message.split('\n')[0]})`);
  }
  await page.close().catch(() => {});
  return report;
}

async function setupInstagram(slug, rl) {
  const { session, context, browser } = await ensureConnected(slug, 'instagram');
  try {
    const channel = loadChannel(slug);
    const account = session.account || channel.slug;
    let loggedIn = await instagramLoggedIn(context);
    if (!loggedIn) {
      await openTab(context, 'https://www.instagram.com/accounts/emailsignup/');
      await waitForHuman(rl, 'Instagram-Konto anlegen & einloggen', [
        `Chrome ist offen (Channel-Profil ${session.profileDir}, Port ${session.port}).`,
        `1. Konto manuell anlegen: frische E-Mail, Bestätigungscode, Passwort, Username „${account}".`,
        '2. Captcha / SMS-Code selbst lösen.',
        '3. Danach eingeloggt lassen (bei „Profil speichern?" → Ja).',
        'Hinweis: Automatische Konto-Erstellung verbietet die Instagram-ToS — Anlage ist bewusst manuell.',
      ]);
      for (let i = 0; i < 20 && !loggedIn; i++) {
        loggedIn = await instagramLoggedIn(context);
        if (!loggedIn) await sleep(1000);
      }
    }
    if (!loggedIn) {
      console.log('  ⚠ Kein Instagram-Login-Cookie gefunden. Bitte einloggen und erneut ausführen.');
      return false;
    }
    console.log('  ✓ Instagram-Login erkannt.');
    const report = await tryFillInstagram(context, channel);
    console.log(`  Profil-Befüllung: ${report.join(' · ') || 'nichts automatisch gefunden'}`);
    console.log(`  Manuell prüfen: Avatar (channels/${slug}/assets/avatar.png), Bio, Link.`);
    const current = loadChannel(slug);
    updatePlatform(slug, 'instagram', {
      ...current.instagram,
      account,
      status: 'done',
      profileFilled: report.length > 0,
      updatedAt: new Date().toISOString(),
    });
    console.log(`  ✓ Instagram gespeichert: @${account}`);
    return true;
  } finally {
    // Leave the human's Chrome window open — the CDP connection ends with this process.
    void browser;
  }
}

// ------------------------------------------------------------------- TikTok

async function tiktokLoggedIn(context) {
  return (
    (await hasCookie(context, 'sessionid', 'tiktok.com')) ||
    (await hasCookie(context, 'sessionid_ss', 'tiktok.com'))
  );
}

async function tryFillTiktok(context, channel) {
  const report = [];
  const page = await openTab(context, 'https://www.tiktok.com/profile');
  await sleep(5000);
  try {
    const edit = page.getByRole('button', { name: /edit profile|profil bearbeiten|bearbeiten|edit/i }).first();
    if (await edit.count()) {
      await edit.click();
      await sleep(2000);
      const nickname = page.locator('input[placeholder*="Nickname" i], input[name="nickname"]').first();
      if (await nickname.count()) {
        await nickname.fill(channel.name);
        report.push('Name gesetzt');
      }
      const bio = page.locator('textarea[placeholder*="Bio" i], textarea').first();
      if (await bio.count()) {
        await bio.fill(channel.bio ?? '');
        report.push('Bio gesetzt');
      }
      const save = page.getByRole('button', { name: /^save$|speichern/i }).first();
      if (await save.count()) {
        await save.click();
        await sleep(2500);
        report.push('gespeichert');
      }
    } else {
      report.push('Bearbeiten-Button nicht gefunden — manuell');
    }
  } catch (error) {
    report.push(`manuell (${error.message.split('\n')[0]})`);
  }
  await page.close().catch(() => {});
  return report;
}

async function setupTiktok(slug, rl) {
  const { session, context, browser } = await ensureConnected(slug, 'tiktok');
  try {
    const channel = loadChannel(slug);
    const account = session.account || channel.slug;
    let loggedIn = await tiktokLoggedIn(context);
    if (!loggedIn) {
      await openTab(context, 'https://www.tiktok.com/signup');
      await waitForHuman(rl, 'TikTok-Konto anlegen & einloggen', [
        `Chrome ist offen (Channel-Profil ${session.profileDir}, Port ${session.port}).`,
        `1. Konto manuell anlegen: https://www.tiktok.com/signup → E-Mail + Geburtsdatum + Passwort.`,
        `2. Code aus der E-Mail eingeben, Username „${account}" wählen.`,
        '3. Captcha / SMS-Code selbst lösen (echte Nummer, keine Wegwerf-/VoIP-Dienste).',
        '4. Danach eingeloggt lassen. (1 E-Mail = 1 Konto.)',
      ]);
      for (let i = 0; i < 20 && !loggedIn; i++) {
        loggedIn = await tiktokLoggedIn(context);
        if (!loggedIn) await sleep(1000);
      }
    }
    if (!loggedIn) {
      console.log('  ⚠ Kein TikTok-Login-Cookie gefunden. Bitte einloggen und erneut ausführen.');
      return false;
    }
    console.log('  ✓ TikTok-Login erkannt.');
    const report = await tryFillTiktok(context, channel);
    console.log(`  Profil-Befüllung: ${report.join(' · ') || 'nichts automatisch gefunden'}`);
    console.log(`  Manuell prüfen: Avatar (channels/${slug}/assets/avatar.png), Bio, Name.`);
    const current = loadChannel(slug);
    updatePlatform(slug, 'tiktok', {
      ...current.tiktok,
      account,
      status: 'done',
      profileFilled: report.length > 0,
      updatedAt: new Date().toISOString(),
    });
    console.log(`  ✓ TikTok gespeichert: @${account}`);
    return true;
  } finally {
    // Leave the human's Chrome window open — the CDP connection ends with this process.
    void browser;
  }
}

// --------------------------------------------------------------------- main

export async function runSetup(slug, { platforms } = {}) {
  const channel = loadChannel(slug);
  const brief = writeBrief(slug);
  console.log(`Channel: ${channel.name} (${slug})`);
  console.log(`Setup-Brief: ${brief}`);
  console.log(`  Öffne den Brief im Browser (Doppelklick) — dort stehen alle Texte zum Kopieren.`);
  const targets = platforms?.length ? platforms : ['youtube', 'instagram', 'tiktok'];
  const rl = createInterface({ input, output });
  try {
    for (const platform of targets) {
      if (platform === 'youtube') await setupYoutube(slug, rl);
      else if (platform === 'instagram') await setupInstagram(slug, rl);
      else if (platform === 'tiktok') await setupTiktok(slug, rl);
      else console.log(`  unbekannte Plattform: ${platform}`);
    }
  } finally {
    rl.close();
  }
  console.log('\nFertig. Status ansehen: npm run channel:list');
}
