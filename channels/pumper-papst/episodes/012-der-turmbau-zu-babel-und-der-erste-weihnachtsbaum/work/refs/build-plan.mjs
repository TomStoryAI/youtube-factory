// Builds episodes/012-.../work/plan.json from script.md (Bild/Text/VO/Ton) + shot metadata (V3, 25 shots).
// Optionally merges work/refs/sfx.json ({ "02": [{cue, at, gainDb}], ... }).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const epDir = resolve(here, '../..');
const slug = 'der-turmbau-zu-babel-und-der-erste-weihnachtsbaum';
const epDirName = `012-${slug}`;
const script = readFileSync(resolve(epDir, 'script.md'), 'utf8');

const styleSuffix =
  'vertical 9:16, classical biblical oil painting, 19th-century Bible illustration, visible brushwork, aged varnish, warm ochre and muted blue, dramatic soft chiaroscuro, no text, no watermark';
const layout =
  'Die Hauptmotive füllen 60 bis 80 Prozent des Bildes, Kopfraum oben und klarer Freiraum im unteren Viertel für Untertitel, die rechten 12 Prozent optisch ruhig halten. Keine Schrift, keine Beschriftung, keine Buchstaben, keine Zahlen, kein Wasserzeichen.';

const beats = [
  'Hook: Erster Weihnachtsbaum — 999 Meter',
  'Und einundzwanzig Zentimeter',
  'Die Menschen wollten hoch hinaus',
  'Turm bis in den Himmel',
  'Ganz oben: ein Stern',
  'Unten: die Geschenke',
  '600.000 Kugeln',
  'Kugeln aus Eisen — 8 kg pro Kugel',
  'Lichterkette — 2 Millionen Lichter',
  'Jeden Tag mehr Leute',
  '40-kg-Ziegelsteine',
  'Alle sprachen dieselbe Sprache',
  'Alle riefen: Noch eine Wiederholung!',
  'Gott schaute herab — Ego-Lifting',
  'Gott verwirrt ihre Sprache',
  'Der eine: Push',
  'Der andere: Pull',
  'Der dritte: Legs',
  'Der vierte: Cardio',
  'Keiner versteht den anderen',
  'Sie stritten und gingen auseinander',
  'Seither gibt es Push-Pull-Legs',
  'Der erste Weihnachtsbaum der Welt',
  'Merke: Nie Ego-Lifting',
  'Wheymen',
];

const keywords = [
  ['erster Weihnachtsbaum', '999 Meter', 'Stufenturm', 'Stern', 'Geschenke', 'Volk'],
  ['einundzwanzig Zentimeter', 'Vermesser', 'Maßband', 'Turm'],
  ['Menschen', 'hoch hinaus', 'Turm', 'Ebene Sinear'],
  ['Turm', 'Himmel', 'Baustelle', 'Ziegelsteine'],
  ['Stern', 'Turmspitze', 'Weihnachtsstern'],
  ['Geschenke', 'Geschenkpakete', 'Turmfuß'],
  ['sechshunderttausend Kugeln', 'Christbaumschmuck', 'Kugeln'],
  ['Eisen', 'acht Kilo', 'Kugel', 'stemmen'],
  ['Lichterkette', 'zwei Millionen Lichter', 'Nacht', 'Turm'],
  ['jeden Tag', 'mehr Leute', 'Ochsenkarren', 'Baustelle'],
  ['Ziegelstein', 'vierzig Kilo', 'Arbeiter', 'Rampen'],
  ['alle', 'dieselbe Sprache', 'Menge', 'Versammlung'],
  ['Noch eine Wiederholung', 'Menge', 'Chor', 'Gerüst'],
  ['Gott schaute herab', 'Ego-Lifting', 'Lichtstrahl', 'Wolken', 'Turm'],
  ['Sprache verwirrt', 'Wirbel', 'Chaos', 'Baustelle'],
  ['Push', 'Arbeiter', 'Steinhantel', 'unverständig'],
  ['Pull', 'Seilzug', 'Gerüst', 'Arbeiter'],
  ['Legs', 'Kniebeuge', 'Ziegelstein', 'Arbeiter'],
  ['Cardio', 'Laufband', 'Arbeiter', 'entsetzt'],
  ['Keiner verstand', 'Wirrwarr', 'Gestik', 'Turm'],
  ['stritten', 'auseinander', 'Himmelsrichtungen', 'Turm'],
  ['Push-Pull-Legs', 'drei Gruppen', 'Bankdrücken', 'Klimmzüge', 'Kniebeugen'],
  ['erster Weihnachtsbaum der Welt', 'Stufenturm', 'Abend', 'Lichterkette', 'Stern'],
  ['Merke', 'Nie Ego-Lifting', 'Bauleiter', 'Turm'],
  ['Wheymen', 'goldener Stern', 'Steinaltar', 'Eisenkugel', 'Geschenk'],
];

const motions = [
  'zoomIn', 'zoomIn', 'panUp', 'panUp', 'zoomIn', 'zoomIn', 'panRight', 'zoomIn', 'zoomOut',
  'panRight', 'panLeft', 'zoomIn', 'zoomOut', 'panDown', 'zoomIn', 'panRight', 'panLeft',
  'zoomIn', 'zoomIn', 'zoomOut', 'panLeft', 'zoomIn', 'zoomOut', 'zoomIn', 'zoomIn',
];

const durations = [
  5.5, 2.5, 2.5, 3, 2, 2, 2.5, 2.5, 3, 2.5, 2.5, 2, 2.5, 2.5, 2.5, 2, 2, 2, 2, 2.5, 2.5, 2.5, 2.5,
  2.5, 3.5,
];

const sections = script.split(/^### (\d+) — (.+)$/m);
const parsed = [];
for (let i = 1; i < sections.length; i += 3) {
  const num = sections[i].trim();
  const heading = sections[i + 1].trim();
  const body = sections[i + 2] ?? '';
  const field = (name) => {
    const m = body.match(new RegExp(`^\\*\\*${name}:\\*\\* (.+)$`, 'm'));
    return m ? m[1].trim() : '';
  };
  parsed.push({ id: num.padStart(2, '0'), scriptLine: heading, bild: field('Bild').replaceAll('**', ''), text: field('Text'), vo: field('VO'), ton: field('Ton') });
}
if (parsed.length !== 25) throw new Error(`expected 25 shots, parsed ${parsed.length}`);

const sfxPath = resolve(here, 'sfx.json');
const sfxMap = existsSync(sfxPath) ? JSON.parse(readFileSync(sfxPath, 'utf8')) : {};

const shots = parsed.map((p, i) => {
  const prompt = `${p.bild} ${layout} ${styleSuffix}`;
  if (!prompt.includes(styleSuffix)) throw new Error(`shot ${p.id}: style suffix missing`);
  return {
    id: p.id,
    beat: beats[i],
    scriptLine: p.scriptLine,
    keywords: keywords[i],
    prompt,
    refs: [],
    motion: motions[i],
    ...(sfxMap[p.id] ? { sfx: sfxMap[p.id] } : { sfx: [] }),
    durationHint: durations[i],
  };
});

const plan = {
  id: '012',
  title: 'Der Turmbau zu Babel und der erste Weihnachtsbaum',
  slug,
  sourceScript: `episodes/${epDirName}/script.md`,
  script: `episodes/${epDirName}/spoken.md`,
  targetDuration: 72,
  imageOptions: 1,
  styleSuffix,
  refs: {},
  shots,
  audio: {
    vo: `episodes/${epDirName}/work/audio/vo/raw.mp3`,
    music: `episodes/${epDirName}/work/audio/music/organ.mp3`,
    musicGainDb: -40,
    sfxDir: `episodes/${epDirName}/work/audio/sfx`,
  },
};

writeFileSync(resolve(epDir, 'work/plan.json'), `${JSON.stringify(plan, null, 2)}\n`);
console.log(
  `plan written: ${shots.length} shots, refs ${JSON.stringify(plan.refs)}, sfx entries ${shots.reduce((n, s) => n + (s.sfx?.length ?? 0), 0)}, targetDuration ${plan.targetDuration}`,
);
