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

import HeroRenderTailwind from '../../../sections/render/tailwind/Hero.vue';
import HeroRenderBootstrap from '../../../sections/render/bootstrap/Hero.vue';
import HeroRenderNative from '../../../sections/render/native/Hero.vue';

const FIXED_ROLES = ['badge', 'title', 'subtitle', 'image', 'button-primary', 'button-secondary'];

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
    },
    getFreeSlotChildren(list?: any[]) {
      const items = list ?? this._items;

      return items.filter((child: any) => !FIXED_ROLES.includes(child.getProp('role')));
    }
  };
}

function mountHero(Component: any, mainData: any = {}, children: any[] = []) {
  setActivePinia(createPinia());

  return mount(Component, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: 'hero-id', element: makeHero(mainData, children) }
  });
}

const ADAPTERS = [
  ['tailwind', HeroRenderTailwind],
  ['bootstrap', HeroRenderBootstrap],
  ['native', HeroRenderNative]
] as [string, any][];

describe.each(ADAPTERS)('Hero free-slot render (%s)', (name, Component) => {
  test('renders free children after the secondary button inside .pb-hero-free-slots', () => {
    const wrapper = mountHero(Component, {}, [
      makeChild('title', 'header', { text: 'Title' }),
      makeChild('button-primary', 'button', { text: 'Get Started' }),
      makeChild('button-secondary', 'button', { text: 'Learn More' }),
      makeChild('extra-button', 'extra-button', { text: 'Extra' }),
      makeChild('extra-video', 'extra-video', { text: 'Video' })
    ]);

    const freeSlots = wrapper.findAll('.pb-hero-free-slots');

    expect(freeSlots.length).toBe(1);

    const freeSlot = (freeSlots as any).wrappers ? (freeSlots as any).wrappers[0] : freeSlots[0];

    expect(freeSlot.find('[data-role="extra-button"]').exists()).toBe(true);
    expect(freeSlot.find('[data-role="extra-video"]').exists()).toBe(true);

    const secondary = wrapper.find('[data-role="button-secondary"]');
    const secondaryEl = secondary.element as Element;
    const freeSlotEl = freeSlot.element as Element;

    expect(secondaryEl.compareDocumentPosition(freeSlotEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0);
  });

  test('does not render .pb-hero-free-slots when there are no free children', () => {
    const wrapper = mountHero(Component, {}, [
      makeChild('title', 'header', { text: 'Title' }),
      makeChild('button-primary', 'button', { text: 'Get Started' }),
      makeChild('button-secondary', 'button', { text: 'Learn More' })
    ]);

    expect(wrapper.find('.pb-hero-free-slots').exists()).toBe(false);
  });
});
