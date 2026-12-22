import { expect, it } from 'vitest';
import { DEFAULT_PIPELINE_CONFIG, definePipelineConfig } from './config';

it('allows any language code in the brand config', () => {
  const config = definePipelineConfig({
    slug: 'test-channel',
    format: DEFAULT_PIPELINE_CONFIG.format,
    brand: {
      ...DEFAULT_PIPELINE_CONFIG.brand,
      name: 'Test Channel',
      language: 'fr',
    },
  });
  expect(config.brand.language).toBe('fr');
});
