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

Line: ${shot.scriptLine}
Refs: ${refs}
Motion: ${shot.motion}

${shot.prompt}

Save:
${images.map((image) => `- ${image.path}`).join('\n')}
`;
  });

  return `# Episode ${plan.id} — Shot Prompts

Generate ${perShot} option${perShot === 1 ? '' : 's'} per shot. Every prompt already ends with
the look bible's style suffix. Save each option to the exact path listed under "Save".

In manual mode: generate in Gemini, save the downloads to those paths, then rerun
\`npm run episode:images -- ${plan.id}\` to verify what is present.

---

${sections.join('\n---\n\n')}
`;
}
