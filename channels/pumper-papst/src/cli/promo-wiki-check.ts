import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { validateWiki } from '@youtube-factory/pipeline/wiki/validate';

const repoRoot = resolve(import.meta.dirname, '../../../..');
const channelsDir = join(repoRoot, 'channels');

const channelBundles = readdirSync(channelsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((entry) => ({
    label: `${entry.name} channel wiki`,
    dir: join(channelsDir, entry.name, 'docs', 'wiki'),
  }))
  .filter((bundle) => existsSync(bundle.dir));

const bundles = [{ label: 'shared wiki', dir: join(repoRoot, 'wiki') }, ...channelBundles];

let failed = false;
for (const bundle of bundles) {
  const report = validateWiki(bundle.dir);
  for (const warning of report.warnings) console.error(`warning [${bundle.label}]: ${warning}`);
  if (report.violations.length > 0) {
    failed = true;
    for (const violation of report.violations) console.error(`- [${bundle.label}] ${violation}`);
    continue;
  }
  console.log(`${bundle.label} ok: ${report.concepts.length} concepts`);
  for (const concept of report.concepts) {
    console.log(
      `- ${bundle.label}: ${concept.id} (${concept.type}) [${concept.trust}] ${concept.status}`,
    );
  }
}
if (failed) process.exit(1);
