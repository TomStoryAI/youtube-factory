/** What the comment helper may do. No browser here, so that every rule can be tested. */
import { createHash } from 'node:crypto';

/** Only a channel whose channel.json says "commentHelper": true may be read or answered. */
export function mayHelp(channel) {
  if (channel.commentHelper !== true)
    throw new Error(`${channel.slug}: the comment helper is not switched on in channel.json`);
}

export const MAX_REPLY = 200;
export const MAX_ANSWERS = 25;

const DOT = '[.\\u3002\\uff61\\u00b7\\u2027\\u2219\\u22c5]';
const COMMON = 'com|net|org|xyz|shop|info|biz|io|de|co|ly|gg|ru|cn|top|click';
// Real files people talk about; "md" and "py" would otherwise be country domains.
const FILES =
  /(?<![\p{L}\p{N}./-])(?:(?:CLAUDE|AGENTS|README|SKILL|DESIGN)\.md|[\w-]+\.(?:js|mjs|cjs|ts|mts|tsx|jsx|json|jsonl|yml|yaml|css|html|txt|ps1|mp4))(?![\p{L}\p{N}/]|\.[\p{L}\p{N}])/giu;
const ABBREVIATIONS = /(?<!\p{L})(?:e\.g|i\.e|z\.B|d\.h|u\.a|a\.k\.a)\.?(?!\p{L})/giu;
const LINKS = [
  new RegExp(`(?<!\\d)\\d{1,3}(?:${DOT}\\d{1,3}){3}(?!\\d)`, 'u'),
  /h\s*(?:tt|xx)\s*ps?\s*:|:\/\/|\bwww\b/iu,
  new RegExp(`[\\p{L}\\p{N}-]${DOT}\\p{L}{2,}`, 'iu'),
  new RegExp(`[\\p{L}\\p{N}]\\s*[[({]\\s*(?:${DOT}|dot|punkt)\\s*[\\])}]\\s*\\p{L}{2,}`, 'iu'),
  new RegExp(`[\\p{L}\\p{N}]\\s+(?:dot|punkt)\\s+(?:${COMMON})\\b`, 'iu'),
  new RegExp(`[\\p{L}\\p{N}]\\s*${DOT}\\s*(?:com|net|org|xyz|shop)\\b`, 'iu'),
];
const PHONES = [
  /(?:\+|\b00)\d(?:[\s()/-]*\d){6,}/u,
  /\b0\d(?:[\s()/-]*\d){6,}/u,
  /\b\d(?:[\s()/.-]*\d){8,}/u,
];
const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Why this text must not go out, or null. One rule for every way a reply can leave this computer: what a model wrote and what a
 * person typed. The model may have been talked into anything, so this never asks where the text comes from.
 */
export function replyProblem(text, { max = MAX_REPLY, allowedLinks = [] } = {}) {
  const raw = String(text).trim();
  if (!raw || raw.length > max || /[\r\n\u2028\u2029]/.test(raw))
    return `one line, 1 to ${max} characters`;
  // Emoji are glued together with U+200D; every other invisible character only hides something.
  const visible = raw.replace(
    /(?<=\p{Extended_Pictographic}|\p{Emoji_Modifier}|\ufe0f)\u200d(?=\p{Extended_Pictographic})/gu,
    '',
  );
  if (/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/u.test(visible)) return 'no invisible characters';
  let plain = visible.normalize('NFKC');
  for (const link of allowedLinks)
    plain = plain.replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}./@-])(?:https://)?${literal(link)}(?=[.,!?)]?(?:\\s|$))`,
        'giu',
      ),
      ' ',
    );
  if (/@\s*[\p{L}\p{N}_]/u.test(plain)) return 'no links and no @names';
  const words = plain.replace(FILES, ' ').replace(ABBREVIATIONS, ' ');
  if (LINKS.some((rule) => rule.test(words))) return 'no links and no @names';
  if (PHONES.some((rule) => rule.test(plain))) return 'no phone numbers';
  if (/whats\s?app|telegram/iu.test(plain)) return 'no other messengers';
  if (/<\s*[/a-z!]/iu.test(plain)) return 'no HTML';
  return null;
}

export const keyOf = ({ author, text, video }) =>
  createHash('sha1')
    .update(JSON.stringify([author, text, video]))
    .digest('hex')
    .slice(0, 12);

/** Looks at a whole list of answers before anything is posted; throws at the first bad one. */
export function checkAnswers(answers, open, done = new Set()) {
  if (!Array.isArray(answers)) throw new Error('answers must be a list');
  if (answers.length > MAX_ANSWERS) throw new Error(`at most ${MAX_ANSWERS} answers in one go`);
  const known = new Set(open.map((c) => c.key));
  const seen = new Set();
  const replies = new Set();
  return answers.map((a) => {
    if (!known.has(a.key)) throw new Error(`no open comment ${a.key}`);
    if (seen.has(a.key)) throw new Error(`${a.key} stands there twice`);
    seen.add(a.key);
    const reply = a.reply === undefined ? undefined : String(a.reply).trim();
    if (reply !== undefined) {
      const problem = replyProblem(reply);
      if (problem) throw new Error(`${a.key}: ${problem}`);
      // The same sentence under many comments is spam.
      if (replies.has(reply.toLowerCase())) throw new Error(`${a.key}: this reply is used twice`);
      replies.add(reply.toLowerCase());
    }
    return { key: a.key, reply: done.has(a.key) ? undefined : reply, like: a.like === true };
  });
}
