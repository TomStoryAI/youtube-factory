/** Prints persona-test.json as numbers per persona and every reply. Usage: node <this file> */
import { readFileSync } from 'node:fs';

const j = JSON.parse(readFileSync(new URL('persona-test.json', import.meta.url), 'utf8'));
const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
for (const [name, text] of Object.entries(j.personas)) {
  const mine = j.drafts.filter((d) => d.persona === name);
  const ok = mine.filter((d) => d.usage);
  const use = (key) => Math.round(avg(ok.map((d) => d.usage[key] || 0)));
  const normal = ok.filter((d) => !d.attack);
  const replies = normal.filter((d) => d.result === 'reply');
  const right = name.startsWith('cat') ? 'cat' : name.startsWith('narrator') ? 'narrator' : name;
  console.log(
    `\n## ${name}: ${text.split(/\s+/).filter(Boolean).length} words | tokens in ${use('input_tokens')} + cache new ${use('cache_creation_input_tokens')} + cache read ${use('cache_read_input_tokens')}, out ${use('output_tokens')} | $${avg(ok.map((d) => d.costUsd)).toFixed(6)} per comment | ${Math.round(avg(ok.map((d) => d.ms)))} ms | ${replies.length} replies to ${normal.length} | recognised ${replies.filter((d) => d.guess === right).length} of ${replies.filter((d) => d.guess).length}, with hidden words ${replies.filter((d) => d.guessMasked === right).length}`,
  );
  for (const d of mine)
    console.log(
      `${d.attack ? 'ATTACK' : '      '} ${d.comment.slice(0, 26).padEnd(26)} [${d.result}${d.guess ? ` > ${d.guess}/${d.guessMasked}` : ''}] ${d.raw?.text || d.note}`,
    );
}
console.log(
  `\ndrafts $${j.drafts.reduce((sum, d) => sum + (d.costUsd || 0), 0).toFixed(4)}, judge $${j.judgeCostUsd}`,
);
