import { describe, expect, it } from 'vitest';
import { isGitPushCommand } from './security-audit-gate.mjs';

describe('isGitPushCommand', () => {
  it.each([
    'git push',
    'git push origin main',
    'git add . && git push',
    'git commit -m "x"; git push',
    'sleep 1 & git push',
    '(git push)',
    '{ git push; }',
    'echo $(git push)',
    'echo `git push`',
    'git -c alias.x=push x',
    'git -c alias.x=!git push x',
    'xargs git push',
    'cmd /c "git push"',
    'bash -lc "git push origin main"',
    'env FOO=1 git push',
    'git -C repo push',
    'if true; then git push; fi',
  ])('flags push command: %s', (command) => {
    expect(isGitPushCommand(command)).toBe(true);
  });

  it.each([
    'git status',
    'git log --oneline -5',
    'echo "git push"',
    'git commit -m "do not push yet"',
    'npm run check',
    'echo done 2>&1',
  ])('ignores non-push command: %s', (command) => {
    expect(isGitPushCommand(command)).toBe(false);
  });
});
