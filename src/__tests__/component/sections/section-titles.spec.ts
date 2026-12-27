// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

// Simple string-based adapter - same approach render.spec.ts uses, so the bootstrap
// containers/rows/cols render as plain elements in jsdom.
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

import CardsBootstrap from '../../../sections/render/bootstrap/Cards.vue';
import FaqBootstrap from '../../../sections/render/bootstrap/Faq.vue';
import PriceBootstrap from '../../../sections/render/bootstrap/Price.vue';
import TeamBootstrap from '../../../sections/render/bootstrap/Team.vue';
import TestimonialBootstrap from '../../../sections/render/bootstrap/Testimonial.vue';
import VerticalCardsBootstrap from '../../../sections/render/bootstrap/VerticalCards.vue';
import CardsNative from '../../../sections/render/native/Cards.vue';
import FaqNative from '../../../sections/render/native/Faq.vue';
import PriceNative from '../../../sections/render/native/Price.vue';
import TeamNative from '../../../sections/render/native/Team.vue';
import TestimonialNative from '../../../sections/render/native/Testimonial.vue';
import VerticalCardsNative from '../../../sections/render/native/VerticalCards.vue';

/** Minimal element stub - same as render.spec.ts, satisfies IBaseElement for render tests */
function makeElement(data: Record<string, any> = {}) {
  const element = {
    _data: { main: {}, additional: {}, ...data },
    _items: [] as any[],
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

function mountSection(component: any, elementData: Record<string, any> = {}) {
  setActivePinia(createPinia());

  return mount(component, {
    mocks: {
      $i18n: { locale: 'en', fallbackLocale: 'en' }
    },
    propsData: {
      id: 'test-id',
      element: makeElement(elementData)
    }
  });
}

describe.each([
  ['bootstrap Cards', CardsBootstrap],
  ['bootstrap Faq', FaqBootstrap],
  ['bootstrap Price', PriceBootstrap],
  ['bootstrap Team', TeamBootstrap],
  ['bootstrap Testimonial', TestimonialBootstrap],
  ['bootstrap VerticalCards', VerticalCardsBootstrap],
  ['native Cards', CardsNative],
  ['native Faq', FaqNative],
  ['native Price', PriceNative],
  ['native Team', TeamNative],
  ['native Testimonial', TestimonialNative],
  ['native VerticalCards', VerticalCardsNative]
] as const)('%s - section title', (_name, Section) => {
  test('renders the title inside an <h2 class="pb-section-title"> by default', () => {
    const wrapper = mountSection(Section, { main: { title: 'T' } });

    expect(wrapper.find('h2.pb-section-title').text()).toBe('T');
    expect(wrapper.find('div.pb-section-title').exists()).toBe(false);
  });

  test('renders an <h3> when main.title-tag is "h3"', () => {
    const wrapper = mountSection(Section, { main: { title: 'T', 'title-tag': 'h3' } });

    expect(wrapper.find('h3.pb-section-title').text()).toBe('T');
    expect(wrapper.find('h2.pb-section-title').exists()).toBe(false);
    expect(wrapper.find('div.pb-section-title').exists()).toBe(false);
  });

  test.each(['section', 'div'])('falls back to <h2> for the invalid title-tag "%s"', tag => {
    const wrapper = mountSection(Section, { main: { title: 'T', 'title-tag': tag } });

    expect(wrapper.find('h2.pb-section-title').text()).toBe('T');
    expect(wrapper.find('div.pb-section-title').exists()).toBe(false);
  });

  test('renders the multi-lang title for the active locale', () => {
    const wrapper = mountSection(Section, { main: { title: { en: 'T', uk: 'У' } } });

    const title = wrapper.find('h2.pb-section-title').text();

    expect(title).toContain('T');
    expect(title).not.toContain('У');
  });
});
