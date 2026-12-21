import { loadPipelineConfig } from '../config';
import { collectEpisodes } from '../episodes/status';

const config = await loadPipelineConfig();

const episodes = collectEpisodes('.', config);

if (episodes.length === 0) {
  console.log('no episodes yet — npm run episode:new -- <id> "<Titel>"');
  process.exit(0);
}

const idWidth = Math.max(3, ...episodes.map((e) => e.id.length));
const titleWidth = Math.max(5, ...episodes.map((e) => e.title.length));

console.log(`${'id'.padEnd(idWidth)}  ${'title'.padEnd(titleWidth)}  next`);
for (const episode of episodes) {
  console.log(
    `${episode.id.padEnd(idWidth)}  ${episode.title.padEnd(titleWidth)}  ${episode.next}`,
  );
}
