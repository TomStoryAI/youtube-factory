import { buildContactSheet } from '../contact/build';

const episode = process.argv[2] ?? '001';
const rawDir = `shots/${episode}/raw`;
const outHtml = `shots/${episode}/contact.html`;

const groups = buildContactSheet(rawDir, outHtml);
const total = groups.reduce((sum, group) => sum + group.options.length, 0);
console.log(`Wrote ${outHtml}: ${groups.length} shots, ${total} options.`);
console.log(groups.map((group) => `${group.shot}(${group.options.length})`).join(' '));
