// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: {
    button: 'button',
    container: 'div',
    row: 'div',
    col: 'div',
    badge: 'span'
  }
};

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (k: string) => (_testAdapter.components as any)[k]
}));

import HeroRender from '../../../sections/render/bootstrap/Hero.vue';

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
      const _role = role;

      return {
        data: () => ({ r: _role }),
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

function makeHero(mainData: any = {}, children: any[] = []) {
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
      return 'hero-id';
    },
    getIndex() {
      return 1;
    },
    getIdentifier() {
      return 'hero';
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

function mountHero(mainData: any = {}, children: any[] = []) {
  setActivePinia(createPinia());

  return mount(HeroRender, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: 'hero-id', element: makeHero(mainData, children) }
  });
}

describe('Hero composed render', () => {
  test('renders title + subtitle children', () => {
    const wrapper = mountHero({}, [
      makeChild('title', 'header', { text: 'Title' }),
      makeChild('subtitle', 'text', { text: 'Sub' })
    ]);

    expect(wrapper.find('[data-role="title"]').exists()).toBe(true);
    expect(wrapper.find('[data-role="subtitle"]').exists()).toBe(true);
  });

  test('image-position=left adds flex-row-reverse class (image visually on left)', () => {
    const wrapper = mountHero({ 'image-position': 'left' }, [
      makeChild('image', 'image', { src: '/foo.jpg' }),
      makeChild('title', 'header', { text: 'T' })
    ]);

    expect(wrapper.html()).toContain('flex-row-reverse');
  });

  test('image-position=right omits flex-row-reverse class (image visually on right)', () => {
    const wrapper = mountHero({ 'image-position': 'right' }, [
      makeChild('image', 'image', { src: '/foo.jpg' }),
      makeChild('title', 'header', { text: 'T' })
    ]);

    expect(wrapper.html()).not.toContain('flex-row-reverse');
  });

  test('image-position=none hides image col', () => {
    const wrapper = mountHero({ 'image-position': 'none' }, [
      makeChild('image', 'image', { src: '/foo.jpg' }),
      makeChild('title', 'header', { text: 'T' })
    ]);

    expect(wrapper.find('[data-role="image"]').exists()).toBe(false);
  });

  test('content-align=center applies text-center class', () => {
    const wrapper = mountHero({ 'content-align': 'center' }, [makeChild('title', 'header', { text: 'T' })]);

    expect(wrapper.html()).toContain('text-center');
  });
});
