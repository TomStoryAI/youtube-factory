import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Static G2 contact sheet: one card per plan shot with its preview image
 * (`stills/<id>.png` for scenes, `picked/<id>.png` for captures), the beat,
 * source, scene kind and the spoken line. Self-contained, no external assets.
 */
export function renderEpisodeContactHtml(
  plan: EpisodePlan,
  stills: Record<string, string>,
): string {
  const cards = plan.shots
    .map((shot) => {
      const isScene = shot.source === 'scene';
      const src = isScene ? (stills[shot.id] ?? `stills/${shot.id}.png`) : `picked/${shot.id}.png`;
      const kind = isScene ? (shot.scene?.kind ?? 'scene') : 'capture';
      const sfx = (shot.sfx ?? []).map((cue) => cue.cue).join(', ');
      return `<article class="card">
  <img src="${escapeHtml(src)}" alt="Shot ${escapeHtml(shot.id)}" loading="lazy">
  <div class="meta">
    <div class="head"><span class="id">${escapeHtml(shot.id)}</span><span class="beat">${escapeHtml(shot.beat)}</span></div>
    <div class="tags"><span class="tag">${escapeHtml(shot.source ?? 'capture')}</span><span class="tag">${escapeHtml(kind)}</span>${sfx ? `<span class="tag">${escapeHtml(sfx)}</span>` : ''}</div>
    <p class="line">${escapeHtml(shot.scriptLine)}</p>
  </div>
</article>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(plan.title)} — G2 contact sheet</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #F3E7C9; color: #2B2118; font-family: "Trebuchet MS", system-ui, sans-serif; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  p.sub { margin: 0 0 20px; color: #5E4F3F; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; }
  .card { background: #FBF6EA; border: 3px solid #2B2118; border-radius: 14px; box-shadow: 6px 6px 0 #2B2118; overflow: hidden; display: flex; flex-direction: column; }
  .card img { width: 100%; aspect-ratio: 9 / 16; object-fit: cover; display: block; background: #EADBB8; border-bottom: 3px solid #2B2118; }
  .meta { padding: 12px 14px 14px; }
  .head { display: flex; align-items: baseline; gap: 8px; }
  .id { font-family: ui-monospace, Consolas, monospace; font-weight: 700; background: #F08A24; border: 2px solid #2B2118; border-radius: 6px; padding: 1px 7px; }
  .beat { font-weight: 700; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  .tag { font-family: ui-monospace, Consolas, monospace; font-size: 12px; text-transform: uppercase; background: #F2C14E; border: 2px solid #2B2118; border-radius: 6px; padding: 1px 6px; }
  .line { margin: 6px 0 0; font-size: 14px; color: #5E4F3F; }
</style>
</head>
<body>
<h1>${escapeHtml(plan.title)} — G2 contact sheet</h1>
<p class="sub">Episode ${escapeHtml(plan.id)} · ${plan.shots.length} shots · target ${plan.targetDuration}s · check captures redacted before G2 ok.</p>
<div class="grid">
${cards}
</div>
</body>
</html>
`;
}
