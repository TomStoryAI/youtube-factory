// Loaded before the shared renderer (see package.json): Chrome has to draw on the NVIDIA card, never on the slow Intel chip.
import { chromium } from 'playwright-core';

// The shared command starts the renderer as a program of its own, which has to load this file too.
process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ''} --import ${import.meta.url}`.trim();

const launch = chromium.launch.bind(chromium);
chromium.launch = async (options = {}) => {
  const browser = await launch({
    ...options,
    args: [...(options.args ?? []), '--force_high_performance_gpu'],
  });
  const page = await browser.newPage();
  const card = await page.evaluate(() => {
    const gl = document
      .createElement('canvas')
      .getContext('webgl2', { powerPreference: 'high-performance' });
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'no graphics card';
  });
  await page.close();
  console.log(`drawing on: ${card}`);
  if (!/NVIDIA/.test(card)) {
    await browser.close();
    throw new Error('this channel renders on the NVIDIA card only');
  }
  return browser;
};
