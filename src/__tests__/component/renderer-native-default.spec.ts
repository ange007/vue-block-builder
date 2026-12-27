import { describe, it, expect, vi, afterEach } from 'vitest';
import { createNativeAdapter } from '../../adapters/base/native';
import { renderPage, sectionIds, BLANK_PAGE, isDrawn } from './ssrRenderPage';

/**
 * The public renderer, server-side, with the stack a production host has - minus bootstrap-vue-next.
 *
 * The owner's decision: what visitors see is drawn by the built-in NATIVE templates (plain HTML and
 * CSS, no UI framework), and the renderer never asks the host for a UI kit. So the spec renders with
 * `renderToString` (a real SSR pass, node environment, no `window`), registers pinia and vue-i18n
 * (the host's) but NOT a single `B*` component, and checks:
 *  - every built-in section draws something (no `<!---->` where the section should be);
 *  - no literal `<BContainer>`-style tag reaches the HTML;
 *  - a block the chosen adapter has no template for is drawn by the native template, with a warning.
 */
describe('public renderer, SSR, default (native) adapter, no bootstrap-vue-next', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('there are built-in sections to check', () => {
    expect(sectionIds().length).toBeGreaterThanOrEqual(27);
  });

  it('draws every built-in section on its own: never a blank page, never a <B...> tag', async () => {
    const failures: string[] = [];

    for (const id of sectionIds()) {
      const html: string = await renderPage([{ identifier: id }]);

      if (!isDrawn(html)) {
        failures.push(`${id}: drew nothing (${html.slice(0, 160)})`);
      }

      if (/<B[A-Z]/.test(html)) {
        failures.push(`${id}: a literal component tag reached the HTML (${html.match(/<B[A-Z]\w*/)![0]})`);
      }
    }

    expect(failures).toEqual([]);
  }, 60000);

  it('draws a page holding every built-in section: no <B...> tag, no [object Promise]', async () => {
    const ids = sectionIds();
    const html: string = await renderPage(ids.map(identifier => ({ identifier })));

    expect(html).not.toMatch(/<B[A-Z]/);
    expect(html).not.toContain('[object Promise]');
    // One drawn root per section, except the sections that draw nothing until they hold rows (a visitor never sees
    // an empty list, comparison or table): link-list, comparison and table.
    const drawnEmpty = ids.filter(id => !['link-list', 'comparison', 'table'].includes(id));

    expect(html.match(/<section\b/g)?.length ?? 0).toBeGreaterThanOrEqual(drawnEmpty.length - 3);
  }, 60000);

  it('draws a child block under every section that has structural children (the 5 block templates that were missing)', async () => {
    const html: string = await renderPage(
      ['features', 'timeline', 'blog-list', 'steps', 'feature-rows', 'pricing-table'].map(identifier => ({
        identifier
      }))
    );

    for (const cls of ['pb-icon-card', 'pb-timeline', 'pb-step-item', 'pb-feature-row']) {
      expect(html, cls).toContain(cls);
    }
  });

  it('a block the chosen adapter has no template for is drawn by the native template, with a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const partial = createNativeAdapter();

    partial.name = 'partial-test-adapter';
    delete (partial.templates.sections.render as any).features;

    const html: string = await renderPage([{ identifier: 'features' }], { adapter: partial });

    expect(html).toContain('pb-features-section');
    expect(html).not.toMatch(BLANK_PAGE);

    const messages = warn.mock.calls.map(call => String(call[0]));

    expect(messages.some(m => m.includes('partial-test-adapter') && m.includes('features'))).toBe(true);
  });

  it('a section title is in the server-rendered HTML (v-html on a dynamic component is dropped by Vue SSR)', async () => {
    const html: string = await renderPage([{ identifier: 'pricing-table' }]);

    expect(html).toMatch(/<h2 class="pb-section-title"[^>]*>Pricing<\/h2>/);
  });

  it('a section created now carries neutral text: nothing about GPS, NFC, timesheets or a currency', async () => {
    const html: string = await renderPage(
      ['steps', 'pricing-table', 'feature-rows'].map(identifier => ({ identifier }))
    );

    // Not vacuous: the three sections are really there.
    expect(html).toContain('pb-steps-section');
    expect(html).toContain('Step one');
    expect(html).toContain('Plan A');
    expect(html).toContain('First feature');
    expect(html).not.toMatch(/GPS|NFC|QR|timesheet|₴|Get Demo/i);
  });
});
