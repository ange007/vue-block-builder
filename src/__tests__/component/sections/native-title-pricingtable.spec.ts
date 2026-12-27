// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

// Simple string-based adapter — same approach render.spec.ts uses, so the native
// containers render as plain elements in jsdom.
const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: {
    button: 'button',
    buttonGroup: 'div',
    dropdown: 'div',
    dropdownItem: 'button',
    dropdownDivider: 'hr',
    card: 'div',
    cardBody: 'div',
    cardText: 'p',
    modal: 'div',
    tabs: 'div',
    tab: 'div',
    icon: 'span',
    link: 'a',
    tooltip: 'span',
    sidebar: 'div',
    row: 'div',
    col: 'div',
    container: 'div',
    avatar: 'div',
    badge: 'span',
    listGroup: 'ul',
    listGroupItem: 'li'
  }
};

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (key: string) => (_testAdapter.components as any)[key]
}));

import PricingTableNative from '../../../sections/render/native/PricingTable.vue';

/** Minimal element stub — same as render.spec.ts, satisfies IBaseElement for render tests */
function makeElement(data: Record<string, any> = {}, children: any[] = []) {
  const element = {
    _data: { main: {}, additional: {}, ...data },
    _items: children,
    view: null,
    initForView(v: any) {
      this.view = v;

      return this;
    },
    getData(key: string, def?: any) {
      const parts = key.split('.');
      let val: any = this._data;

      for (const p of parts) {
        val = val?.[p];
      }

      return val ?? def;
    },
    getMultiLangData(key: string, def?: any) {
      const val = this.getData(key, def);

      if (val && typeof val === 'object') {
        return val['en'] ?? val['uk'] ?? def;
      }

      return val ?? def;
    },
    readStyles() {
      return {};
    },
    getItems() {
      return {
        list: () => this._items,
        count: () => this._items.length
      };
    },
    getItemsCount() {
      return this._items.length;
    },
    getId() {
      return 'test-id';
    },
    getIndex() {
      return 1;
    },
    getIdentifier() {
      return 'test';
    },
    canBeSelected() {
      return true;
    },
    getProp() {
      return undefined;
    }
  };

  return element;
}

function mountSection(component: any, elementData: Record<string, any> = {}, children: any[] = []) {
  setActivePinia(createPinia());

  return mount(component, {
    mocks: {
      $i18n: { locale: 'en', fallbackLocale: 'en' }
    },
    propsData: {
      id: 'test-id',
      element: makeElement(elementData, children)
    }
  });
}

describe('Native PricingTable — section title', () => {
  test('renders the title inside an <h2 class="pb-section-title"> by default', () => {
    const wrapper = mountSection(PricingTableNative, { main: { title: 'T' } });

    const h2 = wrapper.find('h2.pb-section-title');

    expect(h2.exists()).toBe(true);
    expect(h2.text()).toBe('T');
    expect(wrapper.find('div.pb-section-title').exists()).toBe(false);
  });

  test('renders an <h3> when main.title-tag is "h3"', () => {
    const wrapper = mountSection(PricingTableNative, { main: { title: 'T', 'title-tag': 'h3' } });

    const h3 = wrapper.find('h3.pb-section-title');

    expect(h3.exists()).toBe(true);
    expect(h3.text()).toBe('T');
    expect(wrapper.find('div.pb-section-title').exists()).toBe(false);
  });

  test('falls back to <h2> for an invalid title-tag', () => {
    const wrapper = mountSection(PricingTableNative, { main: { title: 'T', 'title-tag': 'section' } });

    expect(wrapper.find('h2.pb-section-title').exists()).toBe(true);
    expect(wrapper.find('div.pb-section-title').exists()).toBe(false);
  });

  test('renders the multi-lang title for the active locale', () => {
    const wrapper = mountSection(PricingTableNative, { main: { title: { en: 'T', uk: 'У' } } });

    expect(wrapper.find('h2.pb-section-title').exists()).toBe(true);
    expect(wrapper.text()).toContain('T');
  });
});
