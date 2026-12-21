import { existsSync } from 'node:fs';
import type { EpisodePaths } from '../episodes/paths';
import type { EpisodePlan } from '../episodes/plan';

export interface ExpectedImage {
  shotId: string;
  option: string;
  path: string;
}

const OPTION_LETTERS = ['a', 'b', 'c', 'd'];

function optionCount(plan: EpisodePlan, options?: number): number {
  return options ?? plan.imageOptions;
}

/** Every image file the image stage expects, in shot order. */
export function expectedImages(
  plan: EpisodePlan,
  paths: EpisodePaths,
  options?: number,
): ExpectedImage[] {
  const result: ExpectedImage[] = [];

  for (const shot of plan.shots) {
    const letters = OPTION_LETTERS.slice(0, optionCount(plan, options));
    for (const option of letters) {
      result.push({
        shotId: shot.id,
        option,
        path: `${paths.rawShots}/${shot.id}${option}.png`,
      });
    }
  }

  return result;
}

/**
 * Reports which expected options are already on disk. Any of `.png`, `.jpg`
 * or `.jpeg` counts, because Gemini and Antigravity disagree on extensions.
 */
export function verifyImages(
  plan: EpisodePlan,
  paths: EpisodePaths,
  options?: number,
): { missing: string[]; present: number } {
  const missing: string[] = [];
  let present = 0;

  for (const image of expectedImages(plan, paths, options)) {
    const base = image.path.replace(/\.png$/i, '');
    const found = ['.png', '.jpg', '.jpeg'].some((extension) =>
      existsSync(`${base}${extension}`),
    );
    if (found) {
      present += 1;
    } else {
      missing.push(`${image.shotId}${image.option}`);
    }
  }

  return { present, missing };
}

/**
 * The manual-mode prompt sheet. Every prompt is copy-paste ready and every
 * option has the exact path the human must save it to.
 */
export function renderPromptSheet(
  plan: EpisodePlan,
  paths: EpisodePaths,
  options?: number,
): string {
  const perShot = optionCount(plan, options);
  const sections = plan.shots.map((shot) => {
    const images = expectedImages(plan, paths, perShot).filter(
      (image) => image.shotId === shot.id,
    );
    const refs =
      shot.refs.length === 0
        ? '—'
        : shot.refs
            .map((key) => {
              const files = plan.refs?.[key];
              return files && files.length > 0 ? `${key} (${files.join(', ')})` : key;
            })
            .join('; ');

    return `## ${shot.id} — ${shot.beat}

Zeile: ${shot.scriptLine}
Referenzen: ${refs}
Bewegung: ${shot.motion}

${shot.prompt}

Speichern:
${images.map((image) => `- ${image.path}`).join('\n')}
`;
  });

  return `# Episode ${plan.id} — Shot-Prompts

Erzeuge ${perShot} Option${perShot === 1 ? '' : 'en'} pro Shot. Jeder Prompt endet bereits mit
dem Style-Suffix aus der Look-Bible. Speichere jede Option unter dem exakten Pfad bei „Speichern".

Im manuellen Modus: in Gemini generieren, die Downloads an diese Pfade speichern und danach
\`npm run episode:images -- ${plan.id}\` erneut ausführen, um zu prüfen, was vorhanden ist.

---

${sections.join('\n---\n\n')}
`;
}

/**
 * Extracts the prompt paragraph for every `## <shotId> — <beat>` section.
 * The prompt is everything between the metadata header and `Speichern:`.
 */
export function parsePromptSheet(markdown: string): Map<string, string> {
  const prompts = new Map<string, string>();
  const lines = markdown.split(/\r?\n/);
  let currentId: string | null = null;
  let started = false;
  let body: string[] = [];

  const flush = () => {
    if (!currentId) return;
    const rows = [...body];
    while (rows.length > 0 && rows[0].trim() === '') rows.shift();
    while (rows.length > 0 && rows[rows.length - 1].trim() === '') rows.pop();
    if (rows.length === 0) {
      throw new Error(`prompt sheet: shot ${currentId} has an empty prompt`);
    }
    prompts.set(currentId, rows.join('\n').trim());
  };

  for (const line of lines) {
    const heading = /^##\s+(\S+)/.exec(line);
    if (heading) {
      flush();
      currentId = heading[1];
      started = false;
      body = [];
      continue;
    }
    if (currentId === null) continue;
    if (line.startsWith('Speichern:')) {
      flush();
      currentId = null;
      body = [];
      continue;
    }
    if (!started) {
      if (/^(Zeile|Referenzen|Bewegung):/.test(line)) continue;
      if (line.trim() === '') continue;
      started = true;
    }
    body.push(line);
  }
  flush();

  return prompts;
}

/**
 * Merges prompt text from an edited sheet back into a plan. Only the prompt
 * field changes; every other plan field stays untouched.
 */
export function applyPromptSheet(
  plan: EpisodePlan,
  markdown: string,
): { plan: EpisodePlan; changed: string[] } {
  const prompts = parsePromptSheet(markdown);
  const shotIds = new Set(plan.shots.map((shot) => shot.id));
  for (const id of prompts.keys()) {
    if (!shotIds.has(id)) throw new Error(`prompt sheet: unknown shot ${id}`);
  }

  const changed: string[] = [];
  const shots = plan.shots.map((shot) => {
    const next = prompts.get(shot.id);
    if (next === undefined) return shot;
    if (!next.includes(plan.styleSuffix)) {
      throw new Error(`prompt sheet: shot ${shot.id} prompt is missing the style suffix`);
    }
    if (next !== shot.prompt) {
      changed.push(shot.id);
      return { ...shot, prompt: next };
    }
    return shot;
  });

  return changed.length > 0 ? { plan: { ...plan, shots }, changed } : { plan, changed };
}
