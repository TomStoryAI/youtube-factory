import { expect, it } from 'vitest';
import { createRoot, DEFAULT_LOOK_THEME } from './index';

it('creates a Remotion root from a configurable theme', () => {
  expect(DEFAULT_LOOK_THEME.colors.background).toMatch(/^#/);
  expect(DEFAULT_LOOK_THEME.colors.caption).toMatch(/^#/);
  expect(DEFAULT_LOOK_THEME.colors.captionHighlight).toMatch(/^#/);
  expect(DEFAULT_LOOK_THEME.font.length).toBeGreaterThan(0);
  expect(DEFAULT_LOOK_THEME.captionPosition.top).toMatch(/%$/);
  const Root = createRoot({ ...DEFAULT_LOOK_THEME, font: 'Test Font' });
  expect(typeof Root).toBe('function');
});
