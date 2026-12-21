import { pickShot } from '../contact/build';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';

const [episode = '001', ...choices] = process.argv.slice(2);

if (choices.length === 0) {
  console.error('usage: npm run pick -- 001 01b 02a 03c ...');
  process.exit(1);
}

const paths = episodePaths(episode, resolveEpisodeSlug(episode));

for (const choice of choices) {
  const dest = pickShot(paths.rawShots, paths.pickedShots, choice);
  console.log(`${choice} -> ${dest}`);
}
