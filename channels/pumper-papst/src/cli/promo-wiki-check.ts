import { resolve } from 'node:path';
import { promoPaths } from '../promo/paths';
import { validateWiki } from '../promo/wiki';

const bundles = [
  { label: 'channel wiki', dir: promoPaths().wikiDir },
  { label: 'shared wiki', dir: resolve(import.meta.dirname, '../../../../wiki') },
];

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
    console.log(`- ${bundle.label}: ${concept.id} (${concept.type}) [${concept.trust}] ${concept.status}`);
  }
}
if (failed) process.exit(1);
