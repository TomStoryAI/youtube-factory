import { normalizeWord } from '../captions/align';
import type { CaptionPage } from '../captions/group';
import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
import { episodePaths, type EpisodePaths } from './paths';
import type { EpisodePlan, PlanShot } from './plan';
import type { Episode, Shot } from './schema';

const MIN_SHOT_SECONDS = 0.4;
const MIN_ANCHOR_GAP_SECONDS = 0.2;
/** Default closing segment that re-shows the first shot for a seamless loop. */
export const LOOP_BACK_SECONDS = 0.8;

interface HeardToken {
  key: string;
  startMs: number;
}

interface Anchor {
  index: number;
  time: number;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function flatten(captions: CaptionPage[]): HeardToken[] {
  return captions
    .flatMap((page) => page.tokens)
    .map((word) => ({ key: normalizeWord(word.text), startMs: word.startMs }))
    .filter((token) => token.key.length > 0)
    .sort((a, b) => a.startMs - b.startMs);
}

function lastCaptionEndMs(captions: CaptionPage[]): number {
  let end = 0;
  for (const page of captions) {
    for (const token of page.tokens) end = Math.max(end, token.endMs);
  }
  return end;
}

/**
 * The whole line and its shortest useful prefixes first, then the single
 * keywords as fallback. Line matches must win over keywords: a keyword can
 * already occur in the previous shot and would otherwise pull the cut to the
 * wrong place.
 */
function phrasesFor(shot: PlanShot): string[][] {
  const phrases: string[][] = [];
  const add = (text: string) => {
    const words = text
      .split(/\s+/)
      .map(normalizeWord)
      .filter((word) => word.length > 0);
    if (words.length > 0) phrases.push(words);
  };

  const line = shot.scriptLine
    .split(/\s+/)
    .map(normalizeWord)
    .filter((word) => word.length > 0);
  if (line.length > 0) {
    phrases.push(line);
    if (line.length > 5) phrases.push(line.slice(0, 5));
    if (line.length > 3) phrases.push(line.slice(0, 3));
  }

  for (const keyword of shot.keywords) add(keyword);

  const seen = new Set<string>();
  return phrases.filter((phrase) => {
    const key = phrase.join(' ');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** First match of one phrase at or after fromMs, searched in time order. */
function findPhrase(
  heard: HeardToken[],
  phrase: string[],
  fromMs: number,
): number | undefined {
  const startIndex = heard.findIndex((token) => token.startMs >= fromMs - 0.001);
  if (startIndex < 0) return undefined;

  for (let i = startIndex; i + phrase.length <= heard.length; i++) {
    let matches = true;
    for (let k = 0; k < phrase.length; k++) {
      if (heard[i + k].key !== phrase[k]) {
        matches = false;
        break;
      }
    }
    if (matches) return heard[i].startMs / 1000;
  }

  return undefined;
}

/** Where the search for the next shot starts: after this line, if it is spoken word for word from here. */
function afterLine(heard: HeardToken[], shot: PlanShot, startMs: number): number {
  const line = shot.scriptLine
    .split(/\s+/)
    .map(normalizeWord)
    .filter((word) => word.length > 0);
  const first = heard.findIndex((token) => token.startMs >= startMs - 1);
  const spoken = first >= 0 && line.length > 0 && line.every((w, k) => heard[first + k]?.key === w);
  return (spoken ? heard[first + line.length - 1].startMs : startMs) + 1;
}

/** Phrases are tried in priority order; each phrase is searched in time order. */
function findMatch(
  heard: HeardToken[],
  phrases: string[][],
  fromMs: number,
): number | undefined {
  for (const phrase of phrases) {
    const found = findPhrase(heard, phrase, fromMs);
    if (found !== undefined) return found;
  }
  return undefined;
}

/**
 * Seamless loop-back: the closing segment re-shows the opening shot so the
 * last frame matches frame 0. A capture S01 must open at scale 1 (`zoomIn` or
 * `static`); a scene S01 is re-rendered frozen on local frame 0. The loop-back
 * segment is `static` and carries no overlays or sfx.
 */
function addLoopBack(shots: Shot[], loopBackSeconds: number): Shot[] {
  if (loopBackSeconds <= 0 || shots.length < 2) return shots;
  const first = shots[0];
  const last = shots[shots.length - 1];

  if (!first.scene && first.motion.type !== 'zoomIn' && first.motion.type !== 'static') {
    throw new Error(
      `loop-back needs shot ${first.id} to open at scale 1 (motion "zoomIn"), got "${first.motion.type}"`,
    );
  }
  if (first.scene && !first.scene.props) {
    throw new Error(`loop-back needs shot ${first.id} to carry a scene`);
  }

  const loopStart = round3(last.end - loopBackSeconds);
  if (loopStart < last.start + MIN_SHOT_SECONDS) return shots;

  for (const overlay of last.overlays ?? []) {
    if (overlay.end > loopStart) {
      throw new Error(
        `loop-back cut at ${loopStart}s would split overlay "${overlay.text}" (ends ${overlay.end}s) in shot ${last.id}`,
      );
    }
  }

  const source: Pick<Shot, 'image' | 'scene'> = first.scene
    ? { scene: { ...first.scene, frozenFrame: 0 } }
    : { image: first.image };

  const loopShot: Shot = {
    id: `${last.id}-loop`,
    start: loopStart,
    end: last.end,
    loopBack: true,
    ...source,
    motion: { type: 'static' },
  };

  return [...shots.slice(0, -1), { ...last, end: loopStart }, loopShot];
}

/**
 * Places every shot on the caption timeline. Shot starts are anchored to the
 * first spoken keyword at or after the previous anchor; shots without a match
 * are interpolated by their durationHint. The last shot ends exactly at
 * plan.targetDuration; its final loop-back segment re-shows the first shot so
 * the episode loops seamlessly.
 */
export function buildTimeline(
  plan: EpisodePlan,
  captions: CaptionPage[],
  paths: EpisodePaths = episodePaths(plan.id, plan.slug),
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): Shot[] {
  const overrun = lastCaptionEndMs(captions) / 1000;
  if (overrun > plan.targetDuration + 0.05) {
    throw new Error(
      `voice-over ends at ${overrun.toFixed(2)}s, longer than the ${plan.targetDuration}s target`,
    );
  }

  const heard = flatten(captions);
  const shots = plan.shots;
  const boundaries: number[] = new Array(shots.length + 1).fill(0);
  boundaries[0] = 0;
  boundaries[shots.length] = plan.targetDuration;

  const anchors: Anchor[] = [{ index: 0, time: 0 }];
  for (let index = 1; index < shots.length; index++) {
    const previous = anchors[anchors.length - 1];
    const from = afterLine(heard, shots[previous.index], previous.time * 1000);
    const found = findMatch(heard, phrasesFor(shots[index]), from);
    if (found !== undefined && found > previous.time + MIN_ANCHOR_GAP_SECONDS) {
      anchors.push({ index, time: round3(found) });
    }
  }

  const withEnd: Anchor[] = [...anchors, { index: shots.length, time: plan.targetDuration }];
  for (let a = 0; a < withEnd.length - 1; a++) {
    const from = withEnd[a];
    const to = withEnd[a + 1];
    boundaries[from.index] = round3(from.time);
    boundaries[to.index] = round3(to.time);

    const indexes: number[] = [];
    for (let index = from.index; index < to.index; index++) indexes.push(index);
    if (indexes.length === 0) continue;

    const weights = indexes.map((index) => shots[index].durationHint ?? 1);
    const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
    const span = to.time - from.time;

    let prefix = 0;
    for (let k = 0; k < indexes.length - 1; k++) {
      prefix += weights[k];
      boundaries[indexes[k] + 1] = round3(from.time + (span * prefix) / total);
    }
  }

  for (let index = 1; index <= shots.length; index++) {
    if (boundaries[index] < boundaries[index - 1] + MIN_SHOT_SECONDS) {
      boundaries[index] = round3(boundaries[index - 1] + MIN_SHOT_SECONDS);
    }
  }

  if (boundaries[shots.length] > plan.targetDuration + 0.001) {
    throw new Error(`timeline cannot fit ${shots.length} shots in ${plan.targetDuration}s`);
  }

  const placed = shots.map((shot, index) => {
    const start = boundaries[index];
    const end = boundaries[index + 1];
    const base = { id: shot.id, start, end, motion: { type: 'static' as const } };

    let result: Shot;
    if (shot.source === 'scene') {
      if (!shot.scene) throw new Error(`shot ${shot.id}: scene source needs a scene spec`);
      result = { ...base, scene: shot.scene };
    } else {
      result = {
        ...base,
        image: `public/${paths.pickedShots}/${shot.id}.png`,
        motion: { type: shot.motion ?? 'zoomIn' },
      };
    }

    const sfx = (shot.sfx ?? []).map((cue) => {
      let at: number;
      if (typeof cue.at === 'string' && cue.at.startsWith('+')) {
        const offset = Number(cue.at.slice(1));
        if (!Number.isFinite(offset)) {
          throw new Error(`shot ${shot.id} sfx ${cue.cue} has invalid at ${cue.at}`);
        }
        at = round3(start + offset);
      } else {
        at = Number(cue.at);
      }
      return {
        file: `public/${paths.sfxDir}/${cue.cue}.mp3`,
        at,
        gainDb: cue.gainDb ?? -8,
      };
    });

    if (sfx.length > 0) result.sfx = sfx;
    return result;
  });

  return addLoopBack(placed, config.format.loopBackSeconds);
}

/** Builds the render manifest for episodes/<id>/work/episode.json. */
export function buildManifest(
  plan: EpisodePlan,
  captions: CaptionPage[],
  paths: EpisodePaths,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): Episode {
  return {
    id: plan.id,
    title: plan.title,
    width: 1080,
    height: 1920,
    fps: 60,
    ...(config.format.silent ? {} : { vo: `public/${paths.vo}` }),
    ...(plan.audio.music
      ? { music: { file: `public/${plan.audio.music}`, gainDb: plan.audio.musicGainDb ?? -18 } }
      : {}),
    shots: buildTimeline(plan, captions, paths, config),
    ...(config.format.silent ? {} : { captionsFile: paths.captions }),
  };
}
