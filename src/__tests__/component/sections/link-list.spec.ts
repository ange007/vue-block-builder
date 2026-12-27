// @vitest-environment jsdom
import { describe, test, expect, vi, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';

import { ADAPTERS, mountSections, respond } from './mountDataSection';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each(ADAPTERS)('link-list fed by an endpoint, %s render', adapter => {
  test('draws one link per row, mapped to the item fields', async () => {
    respond({ data: [{ name: 'Kyiv', slug: '/okhorona/kyiv', firms: '124' }] });
    const page = await mountSections(
      [
        {
          identifier: 'link-list',
          data: {
            main: {},
            'data-source': {
              url: '/api/cities',
              path: 'data',
              mapping: [
                { from: 'name', to: 'label' },
                { from: 'slug', to: 'url' },
                { from: 'firms', to: 'badge' }
              ]
            }
          }
        }
      ],
      { adapter }
    );

    await vi.waitFor(() => expect(page.find('a[href="/okhorona/kyiv"]').exists()).toBe(true));
    expect(page.find('a[href="/okhorona/kyiv"]').text()).toContain('Kyiv');
    expect(page.find('.pb-link-list__badge').text()).toBe('124');
  });
});

describe('link-list in the editor', () => {
  test('does not fetch its data source', async () => {
    const fetchSpy = respond({ data: [{ label: 'Never' }] });
    const page = await mountSections(
      [
        {
          identifier: 'link-list',
          data: { main: { items: [{ label: 'Own', url: '/own' }] }, 'data-source': { url: '/api/x', path: 'data' } }
        }
      ],
      { editor: true }
    );

    await vi.waitFor(() => expect(page.findAll('section')).toHaveLength(1));
    await flushPromises();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(page.text()).toContain('Own');
  });

  test('an empty list shows a hint to the author and nothing to a visitor', async () => {
    const editor = await mountSections([{ identifier: 'link-list', data: { main: {} } }], { editor: true });

    await vi.waitFor(() => expect(editor.find('.pb-data-empty').exists()).toBe(true));
    await flushPromises();

    const visitor = await mountSections([{ identifier: 'link-list', data: { main: {} } }]);

    await flushPromises();

    expect(visitor.find('.pb-data-empty').exists()).toBe(false);
    expect(visitor.find('section').exists()).toBe(false);
  });
});
