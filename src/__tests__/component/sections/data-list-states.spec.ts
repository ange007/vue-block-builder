// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../../views/Render.vue';
import { renderPage } from '../ssrRenderPage';

const ADAPTERS = ['native', 'bootstrap-vue3', 'tailwind-vue3'];
const SOURCE = { url: '/api/rows', path: 'data' };
const FETCH_FAILED = '[PB][DataSource] Fetch failed:';

type TAnswer = (request: { url: string }) => Promise<unknown>;

async function mountList(
  adapter: string,
  identifier: string,
  answer: TAnswer,
  source: Record<string, unknown> = {},
  main: Record<string, unknown> = {},
  locale = 'en'
): Promise<{ page: VueWrapper; fetch: ReturnType<typeof vi.fn> }> {
  const pinia = createPinia();

  setActivePinia(pinia);

  const fetch = vi.fn(answer);
  const page = mount(Render, {
    attachTo: document.body,
    global: { plugins: [pinia], mocks: { $i18n: { locale, fallbackLocale: 'en' } } },
    props: {
      adapter,
      schema: [{ identifier, data: { main, 'data-source': { ...SOURCE, ...source } } }],
      dataSourceFetch: fetch
    }
  } as never);

  await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
  await flushPromises();

  return { page, fetch };
}

const rows = (data: unknown[]) => () => Promise.resolve({ data });
const failure = () => Promise.reject(new Error('down'));

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe.each(ADAPTERS)('data-list states, %s render', adapter => {
  it('a section shows a skeleton with aria-busy while the client fetches, and neither once the rows are in', async () => {
    let answer: (value: unknown) => void = () => {};

    const waiting = new Promise(resolve => (answer = resolve));
    const { page } = await mountList(adapter, 'cards', () => waiting);

    expect(page.find('.pb-data-skeleton').exists()).toBe(true);
    expect(page.find('[aria-busy="true"]').exists()).toBe(true);

    answer({ data: [{ title: 'Guard post' }] });
    await flushPromises();

    expect(page.find('.pb-data-skeleton').exists()).toBe(false);
    expect(page.find('[aria-busy="true"]').exists()).toBe(false);
  });

  it('an empty answer shows the empty text of the page language', async () => {
    const text = { en: 'No reviews yet', uk: 'Поки що немає відгуків' };
    const { page } = await mountList(adapter, 'testimonial', rows([]), { 'empty-text': text }, {}, 'uk');

    expect(page.find('.pb-data-empty').text()).toBe('Поки що немає відгуків');
  });

  it('statistics with no rows shows the empty text and no number', async () => {
    const { page } = await mountList(adapter, 'statistics', rows([]), { 'empty-text': 'No figures yet' });

    expect(page.find('.pb-data-empty').text()).toBe('No figures yet');
    expect(page.text()).not.toMatch(/\d/);
  });

  it('the author can hide the whole section when there are no rows', async () => {
    const source = { 'empty-text': 'No reviews yet', 'empty-mode': 'section' };
    const { page } = await mountList(adapter, 'testimonial', rows([]), source, { title: 'Reviews' });

    expect(page.text()).not.toContain('Reviews');
    expect(page.find('.pb-data-empty').exists()).toBe(false);
  });

  it('a failed request shows the error text, and falls back to the empty text without one', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const withError = await mountList(adapter, 'faq', failure, { 'error-text': 'Try later', 'empty-text': 'Empty' });

    expect(withError.page.find('.pb-data-empty').text()).toBe('Try later');

    const without = await mountList(adapter, 'faq', failure, { 'empty-text': 'Empty' });

    expect(without.page.find('.pb-data-empty').text()).toBe('Empty');
  });

  describe('Load more', () => {
    const paging = { 'page-param': 'page', 'limit-param': 'limit', 'page-size': 2 };
    const pages: Record<string, unknown[]> = {
      '1': [{ title: 'Alpha' }, { title: 'Beta' }],
      '2': [{ title: 'Gamma' }]
    };
    const pageOf = (url: string): string => new URL(url, 'http://x').searchParams.get('page') ?? '';
    const byPage: TAnswer = ({ url }) => Promise.resolve({ data: pages[pageOf(url)] ?? [] });
    const button = (page: VueWrapper) => page.find('.pb-data-more__button');

    it('asks for the first page, appends the next one on click and hides the button after a short page', async () => {
      const { page, fetch } = await mountList(adapter, 'cards', byPage, paging);

      expect(fetch.mock.calls[0][0].url).toBe('/api/rows?page=1&limit=2');
      await vi.waitFor(() => expect(page.text()).toContain('Beta'));

      await button(page).trigger('click');
      await flushPromises();

      expect(fetch.mock.calls[1][0].url).toBe('/api/rows?page=2&limit=2');
      await vi.waitFor(() => expect(page.text()).toContain('Gamma'));
      expect(page.text()).toContain('Alpha');
      expect(button(page).exists()).toBe(false);
    });

    it('announces how many items were added and moves focus to the status line when the button goes', async () => {
      const { page } = await mountList(adapter, 'cards', byPage, paging);

      await button(page).trigger('click');
      await flushPromises();

      const status = page.find('.pb-data-more__status');

      expect(status.attributes('role')).toBe('status');
      expect(status.text()).toContain('1 items added');
      expect(document.activeElement).toBe(status.element);
    });

    it('stops at the total of a configured JSON path, even when the page is short', async () => {
      const answer: TAnswer = ({ url }) =>
        Promise.resolve({
          meta: { total: 4 },
          data: pageOf(url) === '1' ? [{ title: 'A1' }, { title: 'A2' }] : [{ title: 'B1' }, { title: 'B2' }]
        });
      const { page } = await mountList(adapter, 'cards', answer, { 'page-param': 'page', 'total-path': 'meta.total' });

      expect(button(page).exists()).toBe(true);

      await button(page).trigger('click');
      await flushPromises();

      expect(button(page).exists()).toBe(false);
    });

    it('keeps the button and warns once when "Load more" fails twice', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const answer: TAnswer = ({ url }) => (pageOf(url) === '1' ? byPage({ url }) : failure());
      const { page } = await mountList(adapter, 'cards', answer, paging);

      await button(page).trigger('click');
      await flushPromises();
      await button(page).trigger('click');
      await flushPromises();

      expect(button(page).exists()).toBe(true);
      expect(warn.mock.calls.filter(call => call[0] === FETCH_FAILED)).toHaveLength(1);
    });
  });
});

describe('data-list states under SSR', () => {
  const schema = (source: Record<string, unknown>) => [
    { identifier: 'testimonial', data: { main: {}, 'data-source': { ...SOURCE, ...source } } }
  ];

  it('the server markup holds the fetched rows and no skeleton', async () => {
    const html = await renderPage(schema({}), {
      dataSourceFetch: rows([{ name: 'Mira', quote: 'Fast and clear' }])
    });

    expect(html).not.toContain('pb-data-skeleton');
    expect(html).not.toContain('aria-busy');
  });

  it('the server markup holds the empty text, not a skeleton, when the endpoint has no rows', async () => {
    const html = await renderPage(schema({ 'empty-text': 'No reviews yet' }), { dataSourceFetch: rows([]) });

    expect(html).toContain('No reviews yet');
    expect(html).not.toContain('pb-data-skeleton');
  });
});
