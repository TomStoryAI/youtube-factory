import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Loops every card inside its own seconds, only while it is on screen. */
const CLIP_SCRIPT = `
for (const video of document.querySelectorAll('video.clip')) {
  const start = Number(video.dataset.start) + 0.02;
  const end = Number(video.dataset.end) - 0.05;
  video.addEventListener('timeupdate', () => { if (video.currentTime >= end) video.currentTime = start; });
  video.addEventListener('ended', () => { video.currentTime = start; video.play(); });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return video.pause();
    if (video.currentTime < start || video.currentTime >= end) video.currentTime = start;
    video.play().catch(() => {});
  }).observe(video);
}
`;

/** One preview video of the whole episode plus the seconds each shot covers. */
export interface PreviewClips {
  src: string;
  ranges: Record<string, [number, number]>;
}

/**
 * G2 contact sheet: one card per plan shot with its preview (`stills/<id>.png`
 * for scenes, `picked/<id>.png` for captures), the beat, source, scene kind and
 * the spoken line. With `clips`, animated scenes loop their own part of the
 * preview video. Self-contained, no external assets.
 */
export function renderEpisodeContactHtml(
  plan: EpisodePlan,
  stills: Record<string, string>,
  clips?: PreviewClips,
): string {
  const cards = plan.shots
    .map((shot) => {
      const isScene = shot.source === 'scene';
      const src = isScene ? (stills[shot.id] ?? `stills/${shot.id}.png`) : `picked/${shot.id}.png`;
      const kind = isScene ? (shot.scene?.kind ?? 'scene') : 'capture';
      const sfx = (shot.sfx ?? []).map((cue) => cue.cue).join(', ');
      const range = clips?.ranges[shot.id];
      const media =
        clips && range
          ? `<video class="clip" muted playsinline preload="metadata" src="${escapeHtml(clips.src)}" poster="${escapeHtml(src)}" data-start="${range[0]}" data-end="${range[1]}"></video>`
          : `<img src="${escapeHtml(src)}" alt="Shot ${escapeHtml(shot.id)}" loading="lazy">`;
      return `<article class="card">
  ${media}
  <div class="meta">
    <div class="head"><span class="id">${escapeHtml(shot.id)}</span><span class="beat">${escapeHtml(shot.beat)}</span></div>
    <div class="tags"><span class="tag">${escapeHtml(shot.source ?? 'capture')}</span><span class="tag">${escapeHtml(kind)}</span>${sfx ? `<span class="tag">${escapeHtml(sfx)}</span>` : ''}</div>
    <p class="line">${escapeHtml(shot.scriptLine)}</p>
  </div>
</article>`;
    })
    .join('\n');
  const player = clips
    ? `<section class="full"><video controls loop muted playsinline src="${escapeHtml(clips.src)}"></video></section>`
    : '';
  const script = clips ? `<script>${CLIP_SCRIPT}</script>` : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(plan.title)} — G2 contact sheet</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #EFFBF6; color: #08313D; font-family: "Trebuchet MS", system-ui, sans-serif; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  p.sub { margin: 0 0 20px; color: #17737A; }
  .full video { height: min(78vh, 900px); aspect-ratio: 9 / 16; border-radius: 22px; background: #08313D; margin-bottom: 26px; display: block; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; }
  .card { background: #fff; border-radius: 22px; overflow: hidden; display: flex; flex-direction: column; }
  .card img, .card video { width: 100%; aspect-ratio: 9 / 16; object-fit: cover; display: block; background: #0F4F5C; }
  .meta { padding: 12px 14px 14px; }
  .head { display: flex; align-items: baseline; gap: 8px; }
  .id { font-family: ui-monospace, Consolas, monospace; font-weight: 700; background: #FFC94A; border-radius: 6px; padding: 1px 7px; }
  .beat { font-weight: 700; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  .tag { font-family: ui-monospace, Consolas, monospace; font-size: 12px; text-transform: uppercase; background: #D8F1EC; border-radius: 6px; padding: 1px 6px; }
  .line { margin: 6px 0 0; font-size: 16px; color: #0F4F5C; }
</style>
</head>
<body>
<h1>${escapeHtml(plan.title)} — G2 contact sheet</h1>
<p class="sub">Episode ${escapeHtml(plan.id)} · ${plan.shots.length} shots · target ${plan.targetDuration}s · check captures redacted before G2 ok.</p>
${player}
<div class="grid">
${cards}
</div>
${script}
</body>
</html>
`;
}
