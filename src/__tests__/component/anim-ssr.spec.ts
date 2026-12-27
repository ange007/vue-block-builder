import { test, expect } from 'vitest';
import { renderPage } from './ssrRenderPage';

test('the server markup of a scroll-animated section is not hidden', async () => {
  const html: string = await renderPage([
    {
      identifier: 'cta',
      data: { main: {}, additional: { animation: { type: 'fade', trigger: 'scroll', duration: 600 } } }
    }
  ]);

  expect(html).toContain('pb-anim-trigger-scroll');
  expect(html).not.toMatch(/opacity:\s*0/);
  expect(html).not.toContain('pb-anim-ready');
});
