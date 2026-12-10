import { pickShot } from '../contact/build';

const [episode = '001', ...choices] = process.argv.slice(2);

if (choices.length === 0) {
  console.error('usage: npm run pick -- 001 01b 02a 03c ...');
  process.exit(1);
}

const rawDir = `shots/${episode}/raw`;
const pickedDir = `shots/${episode}/picked`;

for (const choice of choices) {
  const dest = pickShot(rawDir, pickedDir, choice);
  console.log(`${choice} -> ${dest}`);
}
