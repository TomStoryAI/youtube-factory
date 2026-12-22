import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { validateWiki } from '../wiki/validate';

function findRepoRoot(startDir = import.meta.dirname): string {
  let dir = resolve(startDir);
  while (true) {
    const pkgFile = join(dir, 'package.json');
    if (existsSync(pkgFile)) {
      try {
        const parsed = JSON.parse(readFileSync(pkgFile, 'utf8')) as { workspaces?: unknown };
        if (parsed.workspaces) return dir;
      } catch {
        // unreadable package.json: keep walking up
      }
    }
    const parent = dirname(dir);
    if (parent === dir) return resolve(startDir);
    dir = parent;
  }
}

const repoRoot = findRepoRoot();
const channelsDir = join(repoRoot, 'channels');
const channelBundles = existsSync(channelsDir)
  ? readdirSync(channelsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => ({
        label: `${entry.name} channel wiki`,
        dir: join(channelsDir, entry.name, 'docs', 'wiki'),
      }))
      .filter((bundle) => existsSync(bundle.dir))
  : [];

const bundles = [{ label: 'shared wiki', dir: join(repoRoot, 'wiki') }, ...channelBundles];

let failed = false;
for (const bundle of bundles) {
  const report = validateWiki(bundle.dir, { repoRoot });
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
