// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: { button: 'button', container: 'div', row: 'div', col: 'div', badge: 'span' }
};

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (k: string) => (_testAdapter.components as any)[k]
}));

import CtaRender from '../../../sections/render/bootstrap/Cta.vue';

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

function makeCta(mainData: any = {}, children: any[] = []) {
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
      return 'cta-id';
    },
    getIndex() {
      return 1;
    },
    getIdentifier() {
      return 'cta';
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

function mountCta(mainData: any = {}, children: any[] = []) {
  setActivePinia(createPinia());

  return mount(CtaRender, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: 'cta-id', element: makeCta(mainData, children) }
  });
}

describe('Cta composed render', () => {
  test('renders title + buttons', () => {
    const w = mountCta({}, [
      makeChild('title', 'header', { text: 'T' }),
      makeChild('button-primary', 'button', { text: 'Go' })
    ]);

    expect(w.find('[data-role="title"]').exists()).toBe(true);
    expect(w.find('[data-role="button-primary"]').exists()).toBe(true);
  });

  test('content-align=center applies text-center class', () => {
    const w = mountCta({ 'content-align': 'center' }, [makeChild('title', 'header', { text: 'T' })]);

    expect(w.html()).toContain('text-center');
  });

  test('content-align=end applies text-end class', () => {
    const w = mountCta({ 'content-align': 'end' }, [makeChild('title', 'header', { text: 'T' })]);

    expect(w.html()).toContain('text-end');
  });
});
