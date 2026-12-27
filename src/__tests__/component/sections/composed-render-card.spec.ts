// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: { button: 'button', card: 'div', cardBody: 'div', cardText: 'p' }
};

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (k: string) => (_testAdapter.components as any)[k]
}));

import CardRender from '../../../blocks/render/bootstrap/Card.vue';

function makeChild(role: string, identifier: string, mainData: any = {}) {
  return {
    _data: { main: mainData, additional: {} },
    _items: [],
    _props: { role },
    getId() {
      return `child-${role}`;
    },
    getIndex() {
      return 1;
    },
    getIdentifier() {
      return identifier;
    },
    getProp(k: string) {
      return (this._props as any)[k];
    },
    getData(key: string, def?: any) {
      const parts = key.split('.');
      let val: any = this._data;

      for (const p of parts) {
        val = val?.[p];
      }

      return val ?? def;
    },
    getMultiLangData(k: string, def?: any) {
      const v = this.getData(k, def);

      return v && typeof v === 'object' ? (v.en ?? v.uk ?? def) : (v ?? def);
    },
    readStyles() {
      return {};
    },
    getItems() {
      return { list: () => this._items, count: () => this._items.length };
    },
    getItemsCount() {
      return this._items.length;
    },
    getRenderTemplate() {
      const r = role;

      return {
        data: () => ({ r }),
        template: '<i :data-role="r">{{ r }}</i>'
      };
    },
    canBeSelected() {
      return true;
    },
    initForView() {
      return this;
    }
  };
}

function makeCard(mainData: any = {}, children: any[] = []) {
  return {
    _data: { main: mainData, additional: {} },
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
    getMultiLangData(k: string, def?: any) {
      const v = this.getData(k, def);

      return v && typeof v === 'object' ? (v.en ?? v.uk ?? def) : (v ?? def);
    },
    readStyles() {
      return {};
    },
    getItems() {
      return { list: () => this._items, count: () => this._items.length };
    },
    getItemsCount() {
      return this._items.length;
    },
    getId() {
      return 'card-id';
    },
    getIndex() {
      return 1;
    },
    getIdentifier() {
      return 'card';
    },
    canBeSelected() {
      return true;
    },
    getProp() {
      return undefined;
    },
    findChildByRole(role: string) {
      return this._items.find((c: any) => c.getProp('role') === role);
    },
    hasRole(role: string) {
      return !!this.findChildByRole(role);
    }
  };
}

function mountCard(mainData: any = {}, children: any[] = []) {
  setActivePinia(createPinia());

  return mount(CardRender, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: 'card-id', element: makeCard(mainData, children) }
  });
}

describe('Card composed render', () => {
  test('renders all 6 children when present', () => {
    const w = mountCard({}, [
      makeChild('header-bar', 'text', { text: 'H' }),
      makeChild('image', 'image', { src: '/foo.jpg' }),
      makeChild('title', 'header', { text: 'T' }),
      makeChild('content', 'text', { text: 'C' }),
      makeChild('footer-bar', 'text', { text: 'F' }),
      makeChild('button', 'button', { text: 'Go' })
    ]);

    for (const role of ['header-bar', 'image', 'title', 'content', 'footer-bar', 'button']) {
      expect(w.find(`[data-role="${role}"]`).exists()).toBe(true);
    }
  });

  test('image-position=none hides image child', () => {
    const w = mountCard({ 'image-position': 'none' }, [
      makeChild('image', 'image', { src: '/foo.jpg' }),
      makeChild('title', 'header', { text: 'T' }),
      makeChild('content', 'text', { text: 'C' })
    ]);

    expect(w.find('[data-role="image"]').exists()).toBe(false);
    expect(w.find('[data-role="title"]').exists()).toBe(true);
  });
});
