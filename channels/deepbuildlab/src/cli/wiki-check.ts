import { resolve } from 'node:path';
import { validateWiki } from '@youtube-factory/pipeline/wiki/validate';

const bundles = [
  { label: 'channel wiki', dir: resolve(import.meta.dirname, '../../docs/wiki') },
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
    console.log(
      `- ${bundle.label}: ${concept.id} (${concept.type}) [${concept.trust}] ${concept.status}`,
    );
  }
}
if (failed) process.exit(1);
