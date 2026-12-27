import { describe, it, expect, vi } from 'vitest';

import { BLANK_PAGE, load, renderPage } from '../ssrRenderPage';

const reference = (ref: string) => ({ identifier: 'global-section', data: { main: { ref } } });
const text = (value: string) => ({ identifier: 'text', data: { main: { text: value } } });
const footer = {
  identifier: 'footer',
  data: { main: { brand: { en: 'Acme Inc' }, copyright: { en: '© Acme' } } }
};
const faqGlobal = {
  identifier: 'faq',
  data: { main: { 'json-ld': true } },
  items: [{ identifier: 'faq-item', data: { main: { question: 'Why?', answer: '<p>Because.</p>' } } }]
};
const globals = { footer: [footer], nested: [reference('footer'), footer], faq: [faqGlobal] };

describe('global section, server render', () => {
  vi.setConfig({ testTimeout: 30000 });

  it('draws the nodes of the referenced global in place of the reference', async () => {
    const html = await renderPage([text('Intro'), reference('footer')], { globalSections: globals });

    expect(html).toContain('Acme Inc');
    expect(html.indexOf('Intro')).toBeLessThan(html.indexOf('Acme Inc'));
    expect(html).not.toContain('global-section');
  });

  it.each(['bootstrap-vue3', 'tailwind-vue3', 'native'])(
    'draws the referenced section with the %s render set',
    async adapter => {
      const html = await renderPage([reference('footer')], { globalSections: globals, adapter }, await bootstrap());

      expect(html).toContain('Acme Inc');
    }
  );

  it.each([
    ['a key the host did not supply', { globalSections: globals, schema: [reference('gone')] }],
    ['no global-sections prop at all', { schema: [reference('footer')] }],
    ['a reference without a key', { globalSections: globals, schema: [{ identifier: 'global-section' }] }]
  ])('draws nothing, and no hint, for %s', async (_label, props) => {
    const { schema, ...rest } = props as { schema: unknown[] };
    const html = await renderPage(schema, rest);

    expect(html).toMatch(BLANK_PAGE);
    expect(html).not.toMatch(/not found|gone/i);
  });

  it('does not expand a reference found inside a global: one level only', async () => {
    const html = await renderPage([reference('nested')], { globalSections: globals });

    expect(html.match(/Acme Inc/g)).toHaveLength(1);
  });

  it('puts the FAQ structured data of a global into the page JSON-LD', async () => {
    const blocks: unknown[][] = [];
    const html = await renderPage([reference('faq')], {
      globalSections: globals,
      onStructuredData: (data: unknown[]) => {
        blocks.push(data);

        return false;
      }
    });

    expect(html).toContain('Why?');
    expect(JSON.stringify(blocks)).toContain('FAQPage');
    expect(JSON.stringify(blocks)).toContain('Because.');
  });
});

async function bootstrap(): Promise<Record<string, unknown>> {
  const bvn = await import(/* @vite-ignore */ 'bootstrap-vue-next');

  return Object.fromEntries(
    Object.entries(bvn).filter(([name, value]) => /^B[A-Z]/.test(name) && value && typeof value === 'object')
  );
}
