import { describe, it, expect, vi } from 'vitest';
import { createPluginRegistry } from 'vue-edit-form-inputs';
import { defineComponent, h } from 'vue';

import { renderPage } from '../ssrRenderPage';

const fields = [
  {
    key: 'service',
    label: 'Service',
    type: 'select',
    options: 'plumber|Plumber\nelectrician|Electrician',
    required: true
  },
  { key: 'settlement', label: 'Settlement', type: 'autocomplete', 'options-url': '/api/settlements' },
  { key: 'region', label: 'Region', type: 'region-picker' }
];
const page = [{ identifier: 'search', data: { main: { fields, title: 'Find a pro', 'trust-text': 'No sign-up' } } }];

describe('search section, server render', () => {
  it('draws a real form with a label for every field and the static options in the markup', async () => {
    const html = await renderPage(page);

    expect(html).toMatch(/<form[^>]*role="search"/);
    expect(html).toContain('<option value="plumber"');
    expect(html).toContain('<option value="electrician"');
    expect(html).toContain('No sign-up');

    for (const key of ['service', 'settlement', 'region']) {
      const id = html.match(
        new RegExp(
          `<(?:input|select)[^>]*id="([^"]+)"[^>]*name="${key}"|<(?:input|select)[^>]*name="${key}"[^>]*id="([^"]+)"`
        )
      );
      const control = id?.[1] ?? id?.[2];

      expect(control, key).toBeTruthy();
      expect(html).toContain(`<label for="${control}"`);
    }
  });

  it('the autocomplete is a combobox that controls a closed listbox', async () => {
    const html = await renderPage(page);
    const combobox = html.match(/<input[^>]*role="combobox"[^>]*>/)![0];

    expect(combobox).toContain('aria-autocomplete="list"');
    expect(combobox).toContain('aria-expanded="false"');
    const listbox = combobox.match(/aria-controls="([^"]+)"/)![1];

    expect(html).toMatch(new RegExp(`<ul[^>]*id="${listbox}"[^>]*role="listbox"[^>]*style="display:none;?"`));
  });

  it('asks no endpoint on the server: options load on the client only', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue([]);

    await renderPage(
      [
        { identifier: 'search', data: { main: { fields: [{ ...fields[0], 'options-url': '/api/kinds' }, fields[1]] } } }
      ],
      { dataSourceFetch }
    );

    expect(dataSourceFetch).not.toHaveBeenCalled();
  });

  it('a field of a registered plugin type is drawn by that plugin in the server markup', async () => {
    const inputRegistry = createPluginRegistry();

    inputRegistry.register({
      name: 'region-picker',
      type: 'region-picker',
      component: defineComponent({
        props: ['id', 'name'],
        render() {
          return h('div', { id: (this as any).id, class: 'region-picker' }, 'pick a region');
        }
      })
    });
    const html = await renderPage(page, { inputRegistry });

    expect(html).toContain('class="region-picker"');
    expect(html).toContain('pick a region');
  });
});
