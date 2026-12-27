// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../../views/Render.vue';

const ADAPTERS = ['native', 'bootstrap-vue3', 'tailwind-vue3'];
const SOURCE = { url: '/api/rows', path: 'data' };

/** A section that saved a data source and nothing else, and what the page does once the endpoint has answered. */
async function mountWithSource(
  adapter: string,
  identifier: string,
  answer: () => Promise<unknown>,
  props: Record<string, unknown> = {},
  main: Record<string, unknown> = {},
  items?: unknown[]
): Promise<VueWrapper> {
  const pinia = createPinia();

  setActivePinia(pinia);

  const dataSourceFetch = vi.fn(answer);
  const page = mount(Render, {
    attachTo: document.body,
    global: { plugins: [pinia], mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } } },
    props: {
      adapter,
      schema: [{ identifier, data: { main, 'data-source': SOURCE }, ...(items ? { items } : {}) }],
      dataSourceFetch,
      ...props
    }
  } as never);

  await vi.waitFor(() => expect(dataSourceFetch).toHaveBeenCalled());
  await flushPromises();

  return page;
}

const rows = (data: unknown[]) => () => Promise.resolve({ data });
const failure = () => Promise.reject(new Error('down'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe.each(ADAPTERS)('a section with a data source and no rows of its own, %s render', adapter => {
  it.each([
    ['statistics', '100+'],
    ['gallery', '<figure'],
    ['cards', 'Card 1'],
    ['testimonial', 'Alice Johnson'],
    ['team', 'Alex Brown'],
    ['faq', 'Question 1'],
    ['steps', 'Step one'],
    ['price', 'Basic'],
    ['timeline', 'Founded'],
    ['blog-list', 'How we built it']
  ])('%s shows none of its sample rows when the endpoint fails', async (identifier, sample) => {
    const page = await mountWithSource(adapter, identifier, failure);

    expect(page.html()).not.toContain(sample);
  });

  it('statistics shows none of its sample rows when the answer holds nothing at the configured path', async () => {
    const page = await mountWithSource(adapter, 'statistics', () => Promise.resolve({}));

    expect(page.html()).not.toContain('100+');
  });

  it('cards: a row sets the button text and address and an extra line of text', async () => {
    const page = await mountWithSource(
      adapter,
      'cards',
      rows([
        {
          title: 'Guard post',
          content: 'Round the clock',
          'button-text': 'Details',
          'button-url': '/guard',
          note: 'from 450'
        }
      ])
    );

    // A row's block and its parts are async components: they are drawn a moment after the rows are in.
    await vi.waitFor(() => expect(page.find('a[href="/guard"]').text()).toBe('Details'));
    await vi.waitFor(() => expect(page.text()).toContain('from 450'));
    expect(page.text()).toContain('Guard post');
    expect(page.text()).toContain('Round the clock');
  });

  it('cards: a row without a button draws no button', async () => {
    const page = await mountWithSource(adapter, 'cards', rows([{ title: 'Guard post', content: 'Round the clock' }]));

    await vi.waitFor(() => expect(page.text()).toContain('Round the clock'));
    expect(page.find('.pb-card a, .pb-card button, .card a, .card button').exists()).toBe(false);
  });
});

// The tailwind Steps template does not draw the heading slot at all.
describe.each(['native', 'bootstrap-vue3'])('a section with rows of its own and a data source, %s render', adapter => {
  it('steps: the heading of the section stays when the rows replace the saved ones', async () => {
    const saved = [
      { identifier: 'header', props: { role: 'title' }, data: { main: { text: 'Our process' } } },
      { identifier: 'step-item', data: { main: { title: 'Saved step' } } }
    ];
    const page = await mountWithSource(adapter, 'steps', rows([{ title: 'Call us' }]), {}, {}, saved);

    await vi.waitFor(() => expect(page.text()).toContain('Call us'));
    expect(page.text()).toContain('Our process');
    expect(page.text()).not.toContain('Saved step');
  });
});

describe('FAQ structured data in the browser', () => {
  const faqRows = rows([{ question: 'Remote?', answer: '<p>Yes.</p>' }]);

  type TFaqPage = { mainEntity?: Array<{ name: string }> };

  const names = (blocks: TFaqPage[]): string[] => (blocks[0]?.mainEntity ?? []).map(entry => entry.name);

  it('the host hook is told again when the rows of a data source arrive after mount', async () => {
    const onStructuredData = vi.fn();

    await mountWithSource('native', 'faq', faqRows, { onStructuredData }, { 'json-ld': true });
    await vi.waitFor(() => expect(names(onStructuredData.mock.lastCall?.[0] ?? [])).toEqual(['Remote?']));
  });

  it("the page's own script holds the rows that arrived after mount", async () => {
    const page = await mountWithSource('native', 'faq', faqRows, {}, { 'json-ld': true });

    await vi.waitFor(() => expect(page.find('script[type="application/ld+json"]').exists()).toBe(true));
    expect(names([JSON.parse(page.find('script[type="application/ld+json"]').element.innerHTML)])).toEqual(['Remote?']);
  });
});
