import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { readReplyHistory } from './history';

it('reports the line number of a corrupt history record', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'yf-history-')), 'history.jsonl');
  writeFileSync(path, '{"ts":"ok"}\n{not json}\n');
  expect(() => readReplyHistory(path)).toThrow(/line 2/);
});
