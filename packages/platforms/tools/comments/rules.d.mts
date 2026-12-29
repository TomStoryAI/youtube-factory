export interface CheckedAnswer {
  key: string;
  reply: string | undefined;
  like: boolean;
}
export const MAX_REPLY: number;
export const MAX_ANSWERS: number;
export function mayHelp(channel: { slug?: string; commentHelper?: unknown }): void;
export function keyOf(comment: { author: string; text: string; video: string }): string;
export function checkAnswers(
  answers: ReadonlyArray<{ key: string; reply?: string; like?: boolean }>,
  open: ReadonlyArray<{ key: string }>,
  done?: ReadonlySet<string>,
): CheckedAnswer[];
export function replyProblem(
  text: string,
  options?: { max?: number; allowedLinks?: readonly string[] },
): string | null;
