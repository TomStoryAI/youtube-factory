import { promoPaths } from '../promo/paths';
import { validateWiki } from '../promo/wiki';

const report = validateWiki(promoPaths().wikiDir);

for (const warning of report.warnings) console.error(`warning: ${warning}`);
if (report.violations.length > 0) {
  for (const violation of report.violations) console.error(`- ${violation}`);
  process.exit(1);
}

console.log(`wiki ok: ${report.concepts.length} concepts`);
for (const concept of report.concepts) {
  console.log(`- ${concept.id} (${concept.type}) [${concept.trust}] ${concept.status}`);
}
