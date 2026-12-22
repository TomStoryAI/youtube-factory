// One-off redesign: Wissens-Walter is an anthropomorphic WALRUS professor
// (user feedback 2026-12-19: "sympathischer Walross-Professor statt echtem
// Menschen"). Rewrites the character identity in content.md, look.md and
// docs/wiki/format-strategy.md consistently.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');

const OLD_ID =
  'Wissens-Walter, the same recurring character: a stocky German man in his late 50s with a round friendly face, rosy cheeks, a big bushy grey walrus moustache, thick grey eyebrows, a bald crown with short grey hair at the sides, round brass wire-rimmed glasses, wearing a mustard-yellow tweed jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie, brown corduroy trousers, a small plain round blue enamel pin on his lapel, and a yellow pencil tucked behind his left ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking.';

const NEW_ID =
  'Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking.';

const OLD_ID_VARIANT =
  'a stocky German man in his late 50s with a round friendly face, rosy cheeks, a big bushy grey walrus moustache, thick grey eyebrows, a bald crown with short grey hair at the sides, round brass wire-rimmed glasses, wearing a mustard-yellow tweed jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie, a small plain round blue enamel pin on his lapel, and a yellow pencil tucked behind his left ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking.';
const NEW_ID_VARIANT = NEW_ID.replace('Wissens-Walter, the same recurring character: ', '');

const common = [
  [OLD_ID, NEW_ID],
  [OLD_ID_VARIANT, NEW_ID_VARIANT],
  [
    'same face, moustache, glasses, bald crown with grey side hair, mustard-yellow tweed jacket, teal bow tie, blue pin and yellow pencil',
    'same walrus face, bushy cream-white moustache, two short ivory tusks, round brass glasses, mustard-yellow tweed professor jacket, teal bow tie, blue pin and yellow pencil',
  ],
  [
    'same face, moustache, glasses, jacket, bow tie, pin and pencil',
    'same walrus face, moustache, tusks, glasses, jacket, bow tie, pin and pencil',
  ],
  ['right index finger raised', 'right flipper-hand raised with one finger pointing up'],
  [
    'both hands raised beside his face with fingers spread',
    'both flipper-hands raised beside his face',
  ],
  ['bald crown with grey side hair', 'walrus head with ivory tusks and whisker dots'],
  ['Walters Hand (Senf-Ärmel)', 'Walters Hand (Senf-Ärmel)'],
];

const files = {
  'episodes/001-tuereffekt-warum-du-alles-vergisst/content.md': common,
  'content/bible/look.md': [
    ...common,
    [
      '## The character: Wissens-Walter (identity-locked)\n\nRecurring host, the same man in every episode.',
      '## The character: Wissens-Walter (identity-locked)\n\nRecurring host: a kindly anthropomorphic **walrus professor**, the same walrus in every episode. Never a human, never a realistic animal — a flat-gouache storybook walrus in a tweed jacket.',
    ],
  ],
  'docs/wiki/format-strategy.md': [
    ...common,
    [
      'ein trocken-humorvoller Besserwisser Ende 50 mit buschigem grauem Schnauzbart, runder Messingbrille, Senfgelb-Tweedjacke, Bleistift hinterm Ohr und blauem Emaille-Pin.',
      'ein sympathischer anthropomorpher **Walross-Professor** Ende 50 mit buschigem cremeweißem Walross-Schnauzbart, zwei kurzen Elfenbein-Stoßzähnen, runder Messingbrille, Senfgelb-Tweedjacke mit Ellbogenflicken, Bleistift hinterm Ohr und blauem Emaille-Pin.',
    ],
    [
      'Wissens-Walter, Ende 50, gemütlicher deutscher Besserwisser mit Herz. Rundes, freundliches Gesicht, rosige Wangen, buschiger grauer Schnauzbart, dichte graue Augenbrauen, Glatze mit kurzem grauem Seitenhaar, runde Messing-Drahtbrille. Senfgelbe Tweedjacke mit braunen Ellbogenflicken, cremefarbenes Hemd, dunkelgrüne/teal gestrickte Fliege, braune Cordhose, gelber Bleistift hinterm linken Ohr, kleiner runder blauer Emaille-Pin am Revers.',
      'Wissens-Walter, Ende 50, gemütlicher **anthropomorpher Walross-Professor** mit Herz — ausdrücklich kein Mensch. Rundlicher, graubrauner Walross-Körper, großes buschiges cremeweißes Walross-Schnauzbart-Gesicht, zwei kurze Elfenbein-Stoßzähne, die darunter hervorlugen, dichte graue Augenbrauen, runde Messing-Drahtbrille, kleine freundliche dunkle Augen, Schnurrhaar-Punkte auf den Wangen. Senfgelbe Tweed-Professor-Jacke mit braunen Ellbogenflicken, cremefarbenes Hemd, dunkelgrüne/teal gestrickte Fliege, gelber Bleistift hinters Ohr geklemmt, kleiner runder blauer Emaille-Pin am Revers; runde flossenartige Hände.',
    ],
    [
      'Alle 6 Bilder müssen dieselbe Person und dieselbe gemalte Welt zeigen. Abweichende Gesichter, Bart, Brille oder Jacke → neu generieren.',
      'Alle 6 Bilder müssen dasselbe Walross und dieselbe gemalte Welt zeigen. Abweichende Gesichter, Stoßzähne, Brille oder Jacke → neu generieren.',
    ],
  ],
};

let total = 0;
for (const [rel, replacements] of Object.entries(files)) {
  const path = join(ROOT, rel);
  let text = readFileSync(path, 'utf8');
  for (const [from, to] of replacements) {
    if (from === to) continue;
    if (!text.includes(from)) {
      console.log(`  (not present in ${rel}: "${from.slice(0, 50)}…")`);
      continue;
    }
    const count = text.split(from).length - 1;
    text = text.split(from).join(to);
    total += count;
    console.log(`  ${rel}: ${count}× "${from.slice(0, 42)}…"`);
  }
  writeFileSync(path, text);
}
console.log(`walrus redesign applied (${total} replacements)`);
