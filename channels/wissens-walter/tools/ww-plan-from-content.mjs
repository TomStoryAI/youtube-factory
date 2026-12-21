// Builds episodes/<id>-<slug>/work/plan.json from a Wissens-Walter content page
// (content.md): reads the shot prompts in section "4.2 Shot-Prompts", the
// timed beats table in section "3" and the spoken text block in section "3".
//
// Usage: node tools/ww-plan-from-content.mjs 001
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? '001';

const episodesDir = join(ROOT, 'episodes');
const { readdirSync } = await import('node:fs');
const folder = readdirSync(episodesDir).find((name) => name === id || name.startsWith(`${id}-`));
if (!folder) throw new Error(`no episode folder for ${id}`);
const slug = folder === id ? '' : folder.slice(id.length + 1);
const dir = join(episodesDir, folder);
const contentPath = join(dir, 'content.md');
const content = readFileSync(contentPath, 'utf8');

const look = readFileSync(join(ROOT, 'content/bible/look.md'), 'utf8');
const styleSuffix = look.match(/```\n(vertical 9:16[^\n]+)\n```/)?.[1];
if (!styleSuffix) throw new Error('style suffix not found in content/bible/look.md');

// --- timed beats from section 3 table -------------------------------------
const beatsSection = content.split('## 3. Vollständiges Skript')[1].split('### Sprechtext')[0];
const beatRows = new Map();
for (const line of beatsSection.split(/\r?\n/)) {
  const cells = line.split('|').map((cell) => cell.trim());
  if (cells.length < 8 || !/^\*\*\d+/.test(cells[1])) continue;
  const shotNo = cells[1].match(/S(\d+)/)?.[1];
  if (!shotNo) continue;
  const time = cells[2].replace(/,/g, '.');
  const [startRaw, endRaw] = time.split('–').map((part) => part.trim());
  const toSec = (stamp) => {
    const [m, s] = stamp.split(':');
    return Number(m) * 60 + Number(s);
  };
  const vo = (cells[3].match(/„(.+)"$/) ?? [])[1] ?? '';
  beatRows.set(shotNo, {
    start: toSec(startRaw),
    end: toSec(endRaw),
    vo,
    headline: cells[4]
      .replace(/\*\*/g, '')
      .replace(/\(.*?\)/g, '')
      .trim(),
  });
}

// --- shot prompts from section 4.2 ----------------------------------------
const promptSection = content.split('### 4.2 Shot-Prompts')[1].split('### 4.3')[0];
const blocks = promptSection
  .split(/\r?\n(?=\*\*S\d+ — )/)
  .map((block) => block.trim())
  .filter(Boolean);
const shots = [];
for (const block of blocks) {
  const header = block.split('\n')[0];
  const shotNo = header.match(/^\*\*S(\d+) — ([^*]+)\*\*/);
  const prompt = block.match(/```\n([\s\S]*?)\n```/)?.[1]?.trim();
  if (!shotNo || !prompt) continue;
  const no = shotNo[1];
  const beat = beatRows.get(no);
  if (!beat) throw new Error(`no timed beat for shot S${no}`);
  const motion = header.match(/Motion `(\w+)`/)?.[1] ?? 'zoomIn';
  const sfxSegment = header.match(/· SFX ([^·]+?)(?: ·|$)/)?.[1] ?? '';
  const gainDb = Number(header.match(/−(\d+) dB/)?.[1] ?? 0)
    ? -Number(header.match(/−(\d+) dB/)?.[1])
    : undefined;
  const cues = [...sfxSegment.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]);
  const refSegment = header.match(/Ref: ([^·]+?)(?: ·|$)/)?.[1] ?? '';
  const refKeys = [...refSegment.matchAll(/`([a-z]+)`/g)].map((m) => m[1]);
  const sfx = cues.map((cue, index) => ({
    cue,
    at: index === 0 ? '+0' : `+${(index * 0.4).toFixed(1)}`,
    ...(gainDb ? { gainDb } : {}),
  }));
  if (!prompt.endsWith(styleSuffix)) {
    throw new Error(`shot S${no}: prompt does not end with the look.md style suffix`);
  }
  shots.push({
    id: no,
    beat: shotNo[2].trim(),
    scriptLine: beat.vo,
    keywords: [
      ...new Set(
        beat.vo
          .replace(/[„"–—.,:!?]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 4),
      ),
    ].slice(0, 4),
    prompt,
    refs: refKeys,
    motion,
    ...(sfx.length ? { sfx } : {}),
    durationHint: Number((beat.end - beat.start).toFixed(2)),
  });
}

if (shots.length === 0) throw new Error('no shot prompts parsed from content.md');

// --- spoken text from the ElevenLabs block --------------------------------
const spokenBlock = content
  .match(/### Sprechtext für ElevenLabs[\s\S]*?```\n([\s\S]*?)\n```/)?.[1]
  ?.trim();
if (!spokenBlock) throw new Error('spoken text block not found');

const title = content.match(/^# Episode \d+ — (.+)$/m)?.[1]?.trim() ?? 'Wissens-Walter';
const totalDuration = Math.max(...shots.map((_, i) => beatRows.get(shots[i].id).end));

const refs = {
  walter: [
    'content/bible/walter/01-front.png',
    'content/bible/walter/02-erklaert.png',
    'content/bible/walter/03-denkt.png',
    'content/bible/walter/04-tuerrahmen.png',
    'content/bible/walter/05-staunt.png',
    'content/bible/walter/06-mit-flasche.png',
  ],
};

const planPath = join(dir, 'work/plan.json');
const existing = existsSync(planPath) ? JSON.parse(readFileSync(planPath, 'utf8')) : {};
const plan = {
  id,
  title,
  slug,
  sourceScript: `episodes/${folder}/script.md`,
  script: `episodes/${folder}/spoken.md`,
  targetDuration: Math.min(55, Math.ceil(totalDuration)),
  imageOptions: 1,
  styleSuffix,
  refs,
  shots,
  audio: {
    vo: `episodes/${folder}/work/audio/vo/raw.mp3`,
    ...(existing.audio?.music ? { music: existing.audio.music } : {}),
    musicGainDb: -21,
    sfxDir: `episodes/${folder}/work/audio/sfx`,
  },
};
writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`);
writeFileSync(
  join(dir, 'spoken.md'),
  `# ${title} — Sprechtext\n\n<!-- One line per spoken sentence. No stage directions, no speaker labels. This is what goes into ElevenLabs and what the captions align to. -->\n\n${spokenBlock}\n`,
);
console.log(
  `wrote ${planPath}: ${shots.length} shots, target ${plan.targetDuration}s (content table ends ${totalDuration}s)`,
);
for (const [no, _beat] of beatRows) {
  if (!shots.some((shot) => shot.id === no))
    console.log(`  warning: beat S${no} has no shot prompt`);
}
