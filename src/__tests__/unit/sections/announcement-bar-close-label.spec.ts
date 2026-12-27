// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => ({ name: 'test', components: { button: 'button', container: 'div', row: 'div', col: 'div' } }),
  provideUIAdapter: () => {},
  useAdapterComponent: () => 'div'
}));
vi.mock('../../../composables/useBlock', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useBlock: () => ({
    getData: (_k: string, def?: unknown) => def,
    readStyles: () => ({}),
    getMultiLangData: () => '',
    getChild: () => null,
    readClasses: () => [],
    readAttrs: () => ({})
  })
}));
vi.mock('../../../composables/useDataSource', () => ({ useDataSource: () => {} }));

import Bootstrap from '../../../sections/render/bootstrap/AnnouncementBar.vue';
import Native from '../../../sections/render/native/AnnouncementBar.vue';
import Tailwind from '../../../sections/render/tailwind/AnnouncementBar.vue';

const PassThrough = defineComponent({
  setup:
    (_p, { slots }) =>
    () =>
      h('div', slots.default?.())
});
const element = { getId: () => 'bar', getChildren: () => [], getData: (_k: string, def?: unknown) => def };

describe('announcement bar close button', () => {
  // vue-i18n answers a missing key with the key itself, so `$t(key) || 'Close'` never fell back and screen
  // readers announced "page-builder.editor.close" on a host that does not ship the builder's messages.
  it.each([
    ['bootstrap', Bootstrap],
    ['native', Native],
    ['tailwind', Tailwind]
  ])('%s: is labelled in words when the host lacks the builder messages', (_name, component) => {
    const wrapper = mount(component as never, {
      props: { id: 'bar', element },
      global: { mocks: { $t: (key: string) => key }, stubs: { ChildRender: true, 'pb-element': PassThrough } }
    });
    const labels = wrapper.findAll('[aria-label]').map(node => node.attributes('aria-label'));

    expect(labels).toContain('Close');
    expect(labels).not.toContain('page-builder.editor.close');
  });

  // A landing page renders the bar with no builder translator and, on some hosts, no `$t` at all: the
  // bundled table must follow the page language, not always English.
  it('is labelled in the page language from <html lang> when the host has no $t', () => {
    document.documentElement.lang = 'uk';
    try {
      const wrapper = mount(Native as never, {
        props: { id: 'bar', element },
        global: { stubs: { ChildRender: true, 'pb-element': PassThrough } }
      });

      expect(wrapper.find('[aria-label]').attributes('aria-label')).toBe('Закрити');
    } finally {
      document.documentElement.lang = '';
    }
  });

  it("is labelled in the host i18n's current language when the host has no builder messages", () => {
    const wrapper = mount(Native as never, {
      props: { id: 'bar', element },
      global: {
        config: { globalProperties: { $i18n: { locale: 'uk' } } as never },
        stubs: { ChildRender: true, 'pb-element': PassThrough }
      }
    });

    expect(wrapper.find('[aria-label]').attributes('aria-label')).toBe('Закрити');
  });
});
