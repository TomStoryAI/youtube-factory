import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import { readReplyHistory } from './history';

it('reports the line number of a corrupt history record', () => {
  const path = join(tempDir('yf-history-'), 'history.jsonl');
  writeFileSync(path, '{"ts":"ok"}\n{not json}\n');
  expect(() => readReplyHistory(path)).toThrow(/line 2/);
});
