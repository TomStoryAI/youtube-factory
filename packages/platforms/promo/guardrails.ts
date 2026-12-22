import type { PromoConfig } from './config';
import { type HistoryRecord, normalizeText, postedDecisions, tokenSimilarity } from './history';
import type { QueueEntry } from './queue';

const URL_RE = /https?:\/\/|\bwww\./i;
const DUPLICATE_THRESHOLD = 0.7;

export function commentTextFor(entry: QueueEntry): string | null {
  if (entry.verdict.kind === 'approve') return entry.text;
  if (entry.verdict.kind === 'edit') return entry.verdict.text;
  return null;
}

export function checkCommentGuards(
  text: string,
  ctx: { config: PromoConfig; history: HistoryRecord[] },
): string[] {
  const { config } = ctx;
  const violations: string[] = [];
  const trimmed = text.trim();
  if (!trimmed) violations.push('empty comment');
  if (trimmed.length > config.maxLength) {
    violations.push(`comment too long (${trimmed.length} > ${config.maxLength})`);
  }
  if (URL_RE.test(trimmed)) violations.push('contains URL');
  const lower = trimmed.toLowerCase();
  for (const phrase of config.bannedPhrases) {
    if (lower.includes(phrase.toLowerCase())) violations.push(`banned phrase "${phrase}"`);
  }
  const normalized = normalizeText(trimmed);
  for (const decision of postedDecisions(ctx.history)) {
    const previous = decision.finalText ?? decision.proposedText;
    if (!previous) continue;
    if (
      normalizeText(previous) === normalized ||
      tokenSimilarity(previous, trimmed) >= DUPLICATE_THRESHOLD
    ) {
      violations.push(`duplicate of ${decision.entryId}`);
      break;
    }
  }
  return violations;
}

export function checkRateGuards(
  history: HistoryRecord[],
  config: PromoConfig,
  now: Date,
): string[] {
  const violations: string[] = [];
  if (!config.requireApproval) violations.push('requireApproval must be true');
  const posted = postedDecisions(history);
  const today = now.toISOString().slice(0, 10);
  const postedToday = posted.filter((decision) => decision.at.slice(0, 10) === today).length;
  if (postedToday >= config.maxCommentsPerDay) {
    violations.push(`daily cap reached (${postedToday}/${config.maxCommentsPerDay})`);
  }
  const lastPost = posted
    .map((decision) => Date.parse(decision.at))
    .filter((ms) => !Number.isNaN(ms))
    .reduce((max, ms) => Math.max(ms, max), Number.NEGATIVE_INFINITY);
  if (Number.isFinite(lastPost)) {
    const spacingMs = config.minMinutesBetweenPosts * 60_000;
    if (now.getTime() - lastPost < spacingMs) {
      violations.push(`spacing: wait until ${new Date(lastPost + spacingMs).toISOString()}`);
    }
  }
  return violations;
}
