/** What the comment helper may do. No browser here, so that every rule can be tested. */
import { createHash } from 'node:crypto';

/** Only a channel whose channel.json says "commentHelper": true may be read or answered. */
export function mayHelp(channel) {
  if (channel.commentHelper !== true)
    throw new Error(`${channel.slug}: the comment helper is not switched on in channel.json`);
}

export const MAX_REPLY = 200;
export const MAX_ANSWERS = 25;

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
      if (!reply || reply.length > MAX_REPLY || /[\r\n]/.test(reply))
        throw new Error(`${a.key}: one line, 1 to ${MAX_REPLY} characters`);
      if (/https?:|www\.|\b[a-z0-9-]+\.(com|net|org|de|io|ly|gg|me|be)\b|@\w/i.test(reply))
        throw new Error(`${a.key}: no links and no @names`);
      // The same sentence under many comments is spam.
      if (replies.has(reply.toLowerCase())) throw new Error(`${a.key}: this reply is used twice`);
      replies.add(reply.toLowerCase());
    }
    return { key: a.key, reply: done.has(a.key) ? undefined : reply, like: a.like === true };
  });
}
