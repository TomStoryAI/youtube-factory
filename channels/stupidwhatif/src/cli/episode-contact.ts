import { execFile } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { loadPipelineConfig } from '@youtube-factory/pipeline/config';
import { remotionCli } from '@youtube-factory/pipeline/episodes/build';
import { episodePaths } from '@youtube-factory/pipeline/episodes/paths';
import { loadPlan } from '@youtube-factory/pipeline/episodes/plan';
import { buildPreviewManifest } from '@youtube-factory/pipeline/episodes/preview';
import { checkShots } from '../cartoon/schema';

/** Small silent preview of the whole episode plus a page with one looping card per shot. */
const id = process.argv[2];
if (!id) {
  console.error('usage: npm run episode:contact -- <id>');
  process.exit(1);
}
const run = promisify(execFile);
const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

async function main() {
  const config = await loadPipelineConfig();
  const plan = loadPlan(id, '.', config);
  const problems = checkShots(plan.shots);
  if (problems.length > 0) throw new Error(problems.join('\n'));

  const paths = episodePaths(id, plan.slug);
  const manifest = buildPreviewManifest(plan, paths, config);
  mkdirSync(paths.stillsDir, { recursive: true });
  mkdirSync('build/public', { recursive: true });
  writeFileSync(paths.previewManifest, `${JSON.stringify({ ...manifest, fps: 15 }, null, 2)}\n`);
  // A quick look at 15 fps; the film itself is drawn at the rate of the channel.
  // Three workers at most, so other work keeps running.
  await run(
    process.execPath,
    [
      ...[remotionCli(process.cwd()), 'render', config.format.renderEntry, 'Episode'],
      ...[`${paths.stillsDir}/preview.mp4`, `--props=${paths.previewManifest}`],
      ...['--scale=0.5', '--concurrency=3', '--muted'],
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  );

  const cards = plan.shots.map((shot) => {
    const timed = manifest.shots.find((candidate) => candidate.id === shot.id);
    return `<article><video muted playsinline src="stills/preview.mp4" data-start="${timed?.start}" data-end="${timed?.end}"></video><p><b>${escapeHtml(shot.id)}</b> ${escapeHtml(shot.scriptLine)}</p></article>`;
  });
  writeFileSync(
    paths.contact,
    `<!doctype html><html lang="en"><meta charset="utf-8"><title>${escapeHtml(plan.title)}</title>
<style>body{margin:0;padding:24px;background:#F6E7C8;color:#2A2320;font:17px/1.4 Georgia,serif}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:18px}article{background:#FFF7E3;border:3px solid;border-radius:10px;overflow:hidden}p{margin:10px 12px}article video{width:100%;display:block}#all{height:82vh;border:3px solid;border-radius:10px;display:block;margin:0 0 24px}</style>
<h1>${escapeHtml(plan.title)}</h1><p>Silent preview. Timing changes once the voice exists.</p>
<video id="all" controls loop muted playsinline src="stills/preview.mp4"></video><main>${cards.join('\n')}</main>
<script>for(const v of document.querySelectorAll('article video')){const a=+v.dataset.start+.02,b=+v.dataset.end-.05;v.addEventListener('timeupdate',()=>{if(v.currentTime>=b)v.currentTime=a});new IntersectionObserver(([e])=>{if(!e.isIntersecting)return v.pause();v.currentTime=a;v.play().catch(()=>{})}).observe(v)}</script></html>`,
  );
  console.log(`wrote ${paths.contact} (${plan.shots.length} shots)`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
