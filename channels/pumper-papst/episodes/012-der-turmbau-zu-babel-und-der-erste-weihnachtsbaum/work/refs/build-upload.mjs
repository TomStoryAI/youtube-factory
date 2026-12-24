// Writes upload.md, work/upload.json and work/post-release.json for episode 012.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const epDir = resolve(here, '../..');
const epDirName = '012-der-turmbau-zu-babel-und-der-erste-weihnachtsbaum';
const spoken = readFileSync(resolve(epDir, 'spoken.md'), 'utf8')
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith('<!--'));
const story = spoken.join(' ');
const hook = spoken[0];

const title = 'Der Turmbau zu Babel: Der erste Weihnachtsbaum der Welt | Predigt 012';
const hashtagsYt = '#PumperPapst #Bodybuilding #GymHumor #GymTok #FitnessHumor #PushPullLegs #EgoLifting #Shorts';
const hashtagsSocial = '#gymtok #bodybuilding #gymhumor #fitnesshumor #pushpulllegs #egolifting #meme #wheymen';

const description = `${story}\n\nPredigt 012 des Pumper Papstes. Wheymen.\n\n${hashtagsYt}`;
const instaCaption = `${hook} Der erste Weihnachtsbaum der Welt war neunhundertneunundneunzig Meter hoch — aus Ziegelsteinen, mit sechshunderttausend eisernen Kugeln und zwei Millionen Lichtern. Dann kam Ego-Lifting. Und seither gibt es Push, Pull und Legs.\nMerke: Nie Ego-Lifting. Wheymen.\nPredigt 012 des Pumper Papstes.\n${hashtagsSocial}`;
const tiktokCaption = `${story}\nPredigt 012 des Pumper Papstes.\n${hashtagsSocial}`;

const upload = {
  title,
  description,
  tags: [
    'Pumper Papst',
    'Bodybuilding Humor',
    'Gym Humor',
    'GymTok',
    'Fitness Humor',
    'Comedy',
    'Meme',
    'Push Pull Legs',
    'Ego Lifting',
    'Gains',
    'Wheymen',
    'Shorts',
    'Workout',
  ],
  category: 'Comedy',
  language: 'Deutsch',
  madeForKids: false,
  paidPromotion: false,
  alteredContent: true,
  visibility: 'scheduled',
  publishAt: '2026-12-26T13:00:00+01:00',
};
writeFileSync(resolve(epDir, 'work/upload.json'), `${JSON.stringify(upload, null, 2)}\n`);

const postRelease = {
  playlist: 'Die Fibel',
  pinnedComment: `GOTT SPRACH ZU NIMROD: „NIMROD. WEIHNACHTSBAUM."\nMerke: Nie Ego-Lifting. 💪\nPredigt 011 (Adam und der erste Cheat Day): https://www.youtube.com/shorts/qusTCLvlFK8`,
  cover: `episodes/${epDirName}/work/cover.jpg`,
};
writeFileSync(resolve(epDir, 'work/post-release.json'), `${JSON.stringify(postRelease, null, 2)}\n`);

const uploadMd = `# Der Turmbau zu Babel und der erste Weihnachtsbaum — Upload Sheet (v1)

## Title (pick one, <=100 chars)

1. Der Turmbau zu Babel: Der erste Weihnachtsbaum der Welt | Predigt 012
2. Gott sprach zu Nimrod: „Nimrod. Weihnachtsbaum." | Predigt 012
3. Warum es Push, Pull und Legs gibt | Predigt 012

**Recommended:** 1 — „Der Turmbau zu Babel" ist die bekannte Geschichte (Suche + sofortiges Kopfkino), „Der erste Weihnachtsbaum der Welt" ist der Weihnachts-Anlass für den 26.12. und die Pointe; „Predigt 012" bleibt als Serien-Marke hinten dran. Erste Caption-Zeile auf allen Plattformen ist der Hook. Option 3 ist die Gym-Neugier-Variante („Warum gibt es Push-Pull-Legs?").

## Description

${story}

Predigt 012 des Pumper Papstes. Wheymen.

${hashtagsYt}

<!-- Hashtags/Tags: nur Gym/Humor/Marke (${hashtagsYt}). KEINE religiösen oder bibelbezogenen Hashtags/Tags (#Predigt, #Bibel, #Bibelparodie, #Gott, #Weihnachten, #Weihnachtsgeschichte, #Weihnachtsbaum, #Nimrod, #Babel, #Turm) — Regel: docs/wiki/rules/hashtags-und-tags.md -->

## Instagram Reel

**Caption:**
> ${instaCaption.replaceAll('\n', '\n> ')}

## TikTok

**Caption:**
> ${tiktokCaption.replaceAll('\n', '\n> ')}

## Settings

| Field | Value |
|---|---|
| Category | Comedy |
| Language | German |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | YouTube: Schedule 26.12.2026, 13:00 (Europe/Berlin, UTC+1) — Instagram & TikTok: public now |
| Cover | Thumbnail in YouTube Studio (Videodetails → Thumbnail: Datei hochladen, 1080×1920 < 2 MB, oder Aus Video auswählen) |
| Cover frame | Shot 01 (Nimrod vor dem Weihnachtsbaum-Turm) — \`work/cover.jpg\` |
| Playlist | Die Fibel |

## Checklist before upload

- [x] Final render passes (1080×1920, 30 fps, 80,0 s, QA ok: \`qa -- 012\`)
- [x] \`work/captions.json\` is non-empty (77 pages) and checked by eye against the audio
- [x] No text artifacts inside any image; all text comes from Remotion
- [x] Characters consistent across shots; reference sheets respected
- [x] First frame readable as a hook without sound
- [x] AI disclosure enabled
- [x] Instagram Reel caption filled in under \`## Instagram Reel\`
- [x] TikTok caption filled in under \`## TikTok\`
- [x] Licensing checked for every asset
`;
writeFileSync(resolve(epDir, 'upload.md'), uploadMd);
console.log('wrote upload.md, work/upload.json, work/post-release.json');
console.log(JSON.stringify({ titleLen: title.length, descLen: description.length, instaLen: instaCaption.length, tiktokLen: tiktokCaption.length }));
