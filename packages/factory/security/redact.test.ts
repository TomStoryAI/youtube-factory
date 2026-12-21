import { expect, it } from 'vitest';
import { redactSecrets } from './redact';

it('redacts common token shapes while keeping readable context', () => {
  const secrets = [
    'ya29.a0AfH6SMBx-secret',
    'EAAabc123XYZsecret',
    'GOCSPX-secretvalue',
    '1//0gRefreshTokenValue',
    'tok.abc_def-ghi',
    'supersecretvalue',
    'encodedSecret%3Dvalue',
  ];
  const input =
    'request failed: ya29.a0AfH6SMBx-secret EAAabc123XYZsecret GOCSPX-secretvalue ' +
    '1//0gRefreshTokenValue Bearer tok.abc_def-ghi access_token=supersecretvalue ' +
    'refresh_token=encodedSecret%3Dvalue while refreshing';
  const out = redactSecrets(input);
  for (const secret of secrets) expect(out).not.toContain(secret);
  expect(out).toContain('request failed:');
  expect(out).toContain('while refreshing');
  expect(out).toContain('[redacted]');
});

it('leaves ordinary messages untouched', () => {
  expect(redactSecrets('invalid request body')).toBe('invalid request body');
});
