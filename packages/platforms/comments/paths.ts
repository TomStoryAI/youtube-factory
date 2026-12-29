import { posix } from 'node:path';

export interface CommentsPaths {
  dir: string;
  suggestions: string;
  history: string;
  cost: string;
  trace: string;
}

/** Every comment-reply path, always with forward slashes. */
export function commentsPaths(root = ''): CommentsPaths {
  const base = root.replace(/\\/g, '/');
  const dir = posix.join(base, 'content', 'comments');
  return {
    dir,
    suggestions: posix.join(dir, 'suggestions.json'),
    history: posix.join(dir, 'history.jsonl'),
    cost: posix.join(dir, 'cost.jsonl'),
    trace: posix.join(dir, 'trace.jsonl'),
  };
}
