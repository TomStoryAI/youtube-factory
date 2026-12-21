import { loadPipelineConfig } from '../config';
import { buildContactSheet } from '../contact/build';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';
import { loadPlan } from '../episodes/plan';

const episode = process.argv[2] ?? '001';
const paths = episodePaths(episode, resolveEpisodeSlug(episode));

let shots: Parameters<typeof buildContactSheet>[2] = [];
try {
  const config = await loadPipelineConfig();
  const plan = loadPlan(episode, '.', config);
  shots = plan.shots.map((shot) => ({
    id: shot.id,
    beat: shot.beat,
    scriptLine: shot.scriptLine,
    prompt: shot.prompt,
    durationHint: shot.durationHint,
  }));
} catch {
  // No plan yet: fall back to the plain image-only contact sheet.
}

const groups = buildContactSheet(paths.rawShots, paths.contact, shots);
const total = groups.reduce((sum, group) => sum + group.options.length, 0);
console.log(`Wrote ${paths.contact}: ${shots.length || groups.length} shots, ${total} options.`);
if (groups.length > 0) {
  console.log(groups.map((group) => `${group.shot}(${group.options.length})`).join(' '));
}
