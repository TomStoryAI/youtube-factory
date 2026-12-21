import { existsSync } from 'node:fs';
import type { EpisodePaths } from './paths';
import type { EpisodePlan } from './plan';

/** Picked captures that are still missing for `source: capture` shots. */
export function missingCaptures(plan: EpisodePlan, paths: EpisodePaths): string[] {
  const missing: string[] = [];
  for (const shot of plan.shots) {
    if (shot.source !== 'capture') continue;
    const file = `${paths.pickedShots}/${shot.id}.png`;
    if (!existsSync(file)) missing.push(file);
  }
  return missing;
}

/**
 * Human-readable G2 sheet: one table row per shot (source, scene kind or
 * capture target, hint, sfx), the capture redaction checklist and the full
 * scene JSON for every scene shot.
 */
export function renderShotSheet(plan: EpisodePlan): string {
  const lines: string[] = [];
  lines.push(`# ${plan.title} — Shot Sheet`, '');
  lines.push('| Shot | Beat | Source | Scene / Capture | Hint (s) | SFX |');
  lines.push('|---|---|---|---|---|---|');
  for (const shot of plan.shots) {
    const target =
      shot.source === 'scene'
        ? (shot.scene?.kind ?? 'missing scene')
        : `picked/${shot.id}.png`;
    const sfx = (shot.sfx ?? []).map((cue) => cue.cue).join(', ') || '-';
    lines.push(
      `| ${shot.id} | ${shot.beat} | ${shot.source} | ${target} | ${shot.durationHint ?? '-'} | ${sfx} |`,
    );
  }
  lines.push('');
  lines.push('## Capture checklist (G2)', '');
  lines.push('- [ ] Save every capture as `work/shots/picked/<id>.png` (e.g. picked/03.png), 1080×1920 or cropped to fit');
  lines.push('- [ ] Redact secrets, tokens, API keys, private paths/names/e-mails and Chrome profiles before picking');
  lines.push('- [ ] No DeepSeek/Claude logo, no browser chrome with personal data');
  lines.push('- [ ] Note the screenshot source and redaction confirmation in `work/captures-notes.md`');
  lines.push('');
  lines.push('## Scene props (JSON)', '');
  for (const shot of plan.shots) {
    if (shot.source !== 'scene' || !shot.scene) continue;
    lines.push(`### ${shot.id} — ${shot.scene.kind}`, '');
    lines.push('```json');
    lines.push(JSON.stringify({ kind: shot.scene.kind, props: shot.scene.props }, null, 2));
    lines.push('```', '');
  }
  return `${lines.join('\n')}\n`;
}
