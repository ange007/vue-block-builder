// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

// Integration spec: the Card free-slot API (Card.getFreeSlotChildren in
// src/blocks/Card.ts) and the three render templates work together. Each
// mount uses a stub element whose getFreeSlotChildren DELEGATES to a real
// Card instance, so the classification code under test is the shipped one.
//
// The three adapters: tailwind, bootstrap, and the unopinionated `native`
// render set — the "bulma" third adapter of the parent task (see
// card-bulma-free-slots.spec.ts). The single adapter mock carries the union
// of components all three templates resolve.
const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: {
    button: 'button',
    container: 'div',
    row: 'div',
    col: 'div',
    badge: 'span',
    card: 'div',
    cardBody: 'div',
    cardText: 'p'
  }
};

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (k: string) => (_testAdapter.components as any)[k]
}));

import CardRenderTailwind from '../../../blocks/render/tailwind/Card.vue';
import CardRenderBootstrap from '../../../blocks/render/bootstrap/Card.vue';
import CardRenderNative from '../../../blocks/render/native/Card.vue';
import Card from '../../../blocks/Card';

// The fixed roles declared by Card.getChildSlots() — must stay unchanged.
const FIXED_ROLES = ['header-bar', 'image', 'title', 'content', 'footer-bar', 'button'];

function makeChild(role: string | undefined, identifier: string, mainData: any = {}) {
  return {
    _data: { main: mainData, additional: {} },
    _props: role != null ? { role } : {},
    getId() {
      return `child-${identifier}-${this._id}`;
    },
    _id: `${identifier}`,
    getIndex() {
      return 0;
    },
    getIdentifier() {
      return identifier;
    },
    getProp(k: string) {
      return (this._props as any)[k];
    },
    getMeta() {
      return {};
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
    readClasses() {
      return [];
    },
    getItems() {
      return { list: () => [], count: () => 0 };
    },
    getItemsCount() {
      return 0;
    },
    getRenderTemplate() {
      const _role = role;
      const _id = identifier;

      return {
        data: () => ({ r: _role, n: _id }),
        template: '<i :data-role="r" :data-id="n">{{ n }}</i>'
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

/** Card instance stub: mirrors what the template reads off the real block. */
function makeCard(mainData: any = {}, children: any[] = []) {
  // The classification API under test: a real Card, used only for
  // getFreeSlotChildren (its auto-init'd items are never read — the
  // templates always pass the explicit list).
  const realCard = new Card(undefined, {});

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
    readClasses() {
      return [];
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
      return 0;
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
      return this._items.find((c: any) => c.getProp('role') === role) ?? null;
    },
    hasRole(role: string) {
      return !!this.findChildByRole(role);
    },
    // Delegates to the real Card's free-slot classification.
    getFreeSlotChildren(list?: any[]) {
      return realCard.getFreeSlotChildren(list ?? this._items);
    }
  };
}

function mountCard(Component: any, mainData: any = {}, children: any[] = []) {
  setActivePinia(createPinia());

  return mount(Component, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: 'card-id', element: makeCard(mainData, children) }
  });
}

const ADAPTERS = [
  ['tailwind', CardRenderTailwind],
  ['bootstrap', CardRenderBootstrap],
  ['bulma (native)', CardRenderNative]
] as [string, any][];

describe.each(ADAPTERS)('Card free-slot render (%s adapter)', (name, Component) => {
  test('renders free-slot children after all fixed roles in one .pb-card-free-slots block', () => {
    // image-position 'none': the image slot is not rendered; the other five
    // fixed roles each get a child. In all three templates the footer-bar
    // is the last fixed-role child in document order.
    const children = [
      makeChild('header-bar', 'text', { text: 'Header bar' }),
      makeChild('title', 'header', { text: 'Card Title' }),
      makeChild('content', 'text', { text: 'Card content goes here.' }),
      makeChild('footer-bar', 'text', { text: 'Footer bar' }),
      makeChild('button', 'button', { text: 'Read more' }),
      // two extra free-slot children, in a declared order
      makeChild(undefined, 'video', { text: 'Free video' }),
      makeChild('extra', 'raw', { text: 'Free raw' })
    ];
    const wrapper = mountCard(Component, { 'image-position': 'none' }, children);

    const freeSlots = wrapper.findAll('.pb-card-free-slots');

    expect(freeSlots.length).toBe(1);

    const freeSlot = (freeSlots as any).wrappers ? (freeSlots as any).wrappers[0] : (freeSlots as any)[0];

    // both land inside the free-slot block, order preserved
    expect(freeSlot.findAll('[data-id]').length).toBe(2);
    expect(freeSlot.find('[data-id="video"]').exists()).toBe(true);
    expect(freeSlot.find('[data-id="raw"]').exists()).toBe(true);
    expect(
      freeSlot.find('[data-id="video"]').element.compareDocumentPosition(freeSlot.find('[data-id="raw"]').element) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeGreaterThan(0);

    // role structure intact: every fixed role that has a child still renders, and only once
    const presentFixedRoles = children
      .map((c: any) => c.getProp('role'))
      .filter((role: any) => role && FIXED_ROLES.includes(role));

    for (const role of presentFixedRoles) {
      const fixed = wrapper.findAll(`[data-role="${role}"]`);

      expect(fixed.length).toBe(1);
    }

    // the free children come AFTER the last fixed-role child
    const footerBar = wrapper.find('[data-role="footer-bar"]');
    const freeSlotEl = freeSlot.element as Element;

    expect(footerBar.exists()).toBe(true);
    expect(
      (footerBar.element as Element).compareDocumentPosition(freeSlotEl) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeGreaterThan(0);
  });

  test('renders no .pb-card-free-slots when every child carries a fixed role', () => {
    const wrapper = mountCard(Component, { 'image-position': 'none' }, [
      makeChild('title', 'header', { text: 'Card Title' }),
      makeChild('content', 'text', { text: 'Card content goes here.' }),
      makeChild('button', 'button', { text: 'Read more' })
    ]);

    expect(wrapper.find('.pb-card-free-slots').exists()).toBe(false);

    // the fixed-card output is unchanged
    expect(wrapper.find('[data-role="title"]').exists()).toBe(true);
    expect(wrapper.find('[data-role="content"]').exists()).toBe(true);
  });
});
