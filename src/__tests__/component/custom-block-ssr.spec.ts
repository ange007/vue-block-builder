import { describe, it, expect, vi, afterEach } from 'vitest';
import { createNativeAdapter } from '../../adapters/base/native';
import { renderPage } from './ssrRenderPage';
import '../unit/public-api/example/promoBanner';

/**
 * A custom block defined with `defineBlock()` (the example of docs/page-builder/extending.md),
 * server-side with the public renderer, which draws with the native adapter by default.
 */
describe('custom block, SSR, native renderer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('draws the native template with the page data and the section classes', async () => {
    const html: string = await renderPage([
      {
        identifier: 'promo-banner',
        data: { main: { title: { en: 'Big news' }, tone: 'warning', 'button-url': '/go' } }
      }
    ]);

    expect(html).toContain('pb-promo-banner pb-promo-banner--warning');
    expect(html).toContain('Big news');
    expect(html).toContain('href="/go"');
    expect(html).not.toMatch(/<B[A-Z]/);
    expect(html).not.toContain('[object Promise]');
  });

  it('a new instance draws its default data', async () => {
    const html: string = await renderPage([{ identifier: 'promo-banner' }]);

    expect(html).toContain('Spring sale: 20% off');
    expect(html).toContain('Shop now');
  });

  it('is drawn next to built-in sections on the same page', async () => {
    const html: string = await renderPage([{ identifier: 'promo-banner' }, { identifier: 'pricing-table' }]);

    expect(html).toContain('pb-promo-banner');
    expect(html).toContain('pb-section-title');
  });

  it('another adapter with its own template draws that one', async () => {
    const html: string = await renderPage([{ identifier: 'promo-banner' }], { adapter: 'tailwind-vue3' });

    expect(html).toContain('tw-promo-banner');
    expect(html).not.toContain('pb-promo-banner__title');
  });

  it('an adapter without a template for it falls back to the native one, with a development warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const other = createNativeAdapter();

    other.name = 'my-ui-kit';

    const html: string = await renderPage([{ identifier: 'promo-banner' }], { adapter: other });

    expect(html).toContain('pb-promo-banner__title');
    expect(
      warn.mock.calls.some(call => String(call[0]).includes('my-ui-kit') && String(call[0]).includes('promo-banner'))
    ).toBe(true);
  });
});
