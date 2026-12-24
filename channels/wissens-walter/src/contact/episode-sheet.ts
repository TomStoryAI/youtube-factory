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
 * G2 contact sheet for animated Walter episodes: one card per plan shot with
 * a looping clip of its own seconds (or a still), the beat, act and SFX cues,
 * and the spoken line. Self-contained, no external assets.
 */
export function renderEpisodeContactHtml(
  plan: EpisodePlan,
  stills: Record<string, string>,
  clips?: PreviewClips,
): string {
  const cards = plan.shots
    .map((shot) => {
      const src = stills[shot.id] ?? `stills/${shot.id}.png`;
      const kind =
        shot.source === 'scene'
          ? `${shot.scene?.kind ?? 'scene'} · ${
              (shot.scene?.props as { act?: string } | undefined)?.act ?? ''
            }`.trim()
          : 'capture';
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
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(plan.title)} — G2 contact sheet</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #F4E9D2; color: #1E1B18; font-family: "Trebuchet MS", system-ui, sans-serif; }
  h1 { margin: 0 0 4px; font-size: 24px; }
  p.sub { margin: 0 0 18px; color: #1F5C63; font-weight: 700; }
  .full { margin: 0 0 20px; display: flex; justify-content: center; }
  .full video { max-height: 78vh; width: auto; max-width: 100%; border-radius: 18px; border: 6px solid #1F5C63; background: #17474D; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 18px; }
  .card { background: #F8F1DD; border: 4px solid #1E1B18; border-radius: 18px; overflow: hidden; box-shadow: 8px 8px 0 rgba(31, 92, 99, 0.25); }
  .card video, .card img { display: block; width: 100%; aspect-ratio: 9 / 16; object-fit: cover; background: #1F5C63; }
  .meta { padding: 10px 12px 12px; }
  .head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 6px; }
  .id { font-size: 20px; font-weight: 900; color: #D6452F; }
  .beat { font-size: 13px; font-weight: 700; color: #1F5C63; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
  .tag { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; padding: 3px 7px; border-radius: 999px; background: #1F5C63; color: #F4E9D2; }
  .line { margin: 0; font-size: 14px; line-height: 1.35; }
</style>
</head>
<body>
<h1>${escapeHtml(plan.title)}</h1>
<p class="sub">Folge ${escapeHtml(plan.id)} · G2 · ${plan.shots.length} Szenen · ${clips ? 'animierte Vorschau, stumm' : 'nur Standbilder'}</p>
${player}
<main class="grid">
${cards}
</main>
${script}
</body>
</html>
`;
}
