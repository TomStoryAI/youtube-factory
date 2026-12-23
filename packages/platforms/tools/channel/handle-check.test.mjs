import { describe, expect, it } from 'vitest';
import { cleanHandles, formVerdict, pageVerdict } from './handle-check.mjs';

describe('pageVerdict', () => {
  it('treats an existing page as taken', () => {
    expect(pageVerdict(200)).toBe('taken');
  });

  it('never calls a missing page free, because YouTube also refuses reserved handles', () => {
    expect(pageVerdict(404)).toBe('unknown');
    expect(pageVerdict(429)).toBe('unknown');
  });
});

describe('formVerdict', () => {
  it('is free only when YouTube would let us create the channel', () => {
    expect(formVerdict({ typed: true, createEnabled: true })).toBe('free');
    expect(formVerdict({ typed: true, createEnabled: false })).toBe('taken');
  });

  it('stays unknown when the handle did not land in the field', () => {
    expect(formVerdict({ typed: false, createEnabled: true })).toBe('unknown');
  });
});

describe('cleanHandles', () => {
  it('drops the @ sign and refuses handles YouTube does not allow', () => {
    expect(cleanHandles(['@renderbots', 'my-channel'])).toEqual(['renderbots', 'my-channel']);
    expect(() => cleanHandles(['no spaces'])).toThrow('invalid handle');
    expect(() => cleanHandles([])).toThrow('usage');
  });
});
