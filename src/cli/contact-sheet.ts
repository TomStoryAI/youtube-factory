import { buildContactSheet } from '../contact/build';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';

const episode = process.argv[2] ?? '001';
const paths = episodePaths(episode, resolveEpisodeSlug(episode));

const groups = buildContactSheet(paths.rawShots, paths.contact);
const total = groups.reduce((sum, group) => sum + group.options.length, 0);
console.log(`Wrote ${paths.contact}: ${groups.length} shots, ${total} options.`);
console.log(groups.map((group) => `${group.shot}(${group.options.length})`).join(' '));
