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
import CtaRenderTailwind from '../../../sections/render/tailwind/Cta.vue';
import CtaRenderBootstrap from '../../../sections/render/bootstrap/Cta.vue';
import CtaRenderNative from '../../../sections/render/native/Cta.vue';

const HERO_FIXED_ROLES = ['badge', 'title', 'subtitle', 'image', 'button-primary', 'button-secondary'];
const CTA_FIXED_ROLES = ['title', 'subtitle', 'button-primary', 'button-secondary', 'image'];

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

function makeSection(type: 'hero' | 'cta', mainData: any = {}, children: any[] = []) {
  const fixedRoles = type === 'hero' ? HERO_FIXED_ROLES : CTA_FIXED_ROLES;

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
      return type === 'hero' ? 'hero-id' : 'cta-id';
    },
    getIndex() {
      return 1;
    },
    getIdentifier() {
      return type;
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

      return items.filter((child: any) => !fixedRoles.includes(child.getProp('role')));
    }
  };
}

function mountSection(Component: any, type: 'hero' | 'cta', mainData: any = {}, children: any[] = []) {
  setActivePinia(createPinia());

  return mount(Component, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: type === 'hero' ? 'hero-id' : 'cta-id', element: makeSection(type, mainData, children) }
  });
}

const SECTION_ADAPTERS: [string, 'hero' | 'cta', any][] = [
  ['hero-tailwind', 'hero', HeroRenderTailwind],
  ['hero-bootstrap', 'hero', HeroRenderBootstrap],
  ['hero-native', 'hero', HeroRenderNative],
  ['cta-tailwind', 'cta', CtaRenderTailwind],
  ['cta-bootstrap', 'cta', CtaRenderBootstrap],
  ['cta-native', 'cta', CtaRenderNative]
];

describe('Hero and Cta free-content slots', () => {
  test('Hero declares one free content slot (content, last)', async () => {
    const { default: Hero } = await import('../../../sections/Hero');
    const hero = new Hero(undefined, {});

    expect(hero.getFreeContentSlots()).toEqual([expect.objectContaining({ identifier: 'content', position: 'last' })]);
  }, 30000); // the first test pays the cold import of the section classes (Vue 3 line: over 5 s)

  test('Cta declares one free content slot (content, last)', async () => {
    const { default: Cta } = await import('../../../sections/Cta');
    const cta = new Cta(undefined, {});

    expect(cta.getFreeContentSlots()).toEqual([expect.objectContaining({ identifier: 'content', position: 'last' })]);
  });
});

describe.each(SECTION_ADAPTERS)('%s renders free-slot children after fixed role children', (_name, type, Component) => {
  const fixedRoles = type === 'hero' ? HERO_FIXED_ROLES : CTA_FIXED_ROLES;
  const wrapperClass = type === 'hero' ? '.pb-hero-free-slots' : '.pb-cta-free-slots';

  test('renders a third button and video inside the free-slot wrapper, after fixed role children', () => {
    const wrapper = mountSection(Component, type, {}, [
      ...(type === 'hero'
        ? [
            makeChild('title', 'header', { text: 'Title' }),
            makeChild('subtitle', 'sub', { text: 'Sub' }),
            makeChild('image', 'image', { src: 'img.jpg' }),
            makeChild('button-primary', 'button', { text: 'Get Started' }),
            makeChild('button-secondary', 'button', { text: 'Learn More' })
          ]
        : [
            makeChild('title', 'header', { text: 'Title' }),
            makeChild('subtitle', 'sub', { text: 'Sub' }),
            makeChild('button-primary', 'button', { text: 'Get Started' }),
            makeChild('button-secondary', 'button', { text: 'Learn More' }),
            makeChild('image', 'image', { src: 'img.jpg' })
          ]),
      makeChild('extra-button', 'extra-button', { text: 'Extra' }),
      makeChild('extra-video', 'extra-video', { text: 'Video' })
    ]);

    const freeSlots = wrapper.findAll(wrapperClass);

    expect(freeSlots.length).toBe(1);

    const freeSlot = (freeSlots as any).wrappers ? (freeSlots as any).wrappers[0] : freeSlots[0];

    expect(freeSlot.find('[data-role="extra-button"]').exists()).toBe(true);
    expect(freeSlot.find('[data-role="extra-video"]').exists()).toBe(true);

    // button-secondary is rendered last among fixed role children in both
    // Hero and Cta content columns, so the free-slot wrapper must follow it.
    const lastFixed = wrapper.find('[data-role="button-secondary"]');
    const lastFixedEl = lastFixed.element as Element;
    const freeSlotEl = freeSlot.element as Element;

    expect(lastFixedEl.compareDocumentPosition(freeSlotEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0);
  });

  test('does not render a free-slot wrapper when there are no free children', () => {
    const wrapper = mountSection(Component, type, {}, [
      ...(type === 'hero'
        ? [
            makeChild('title', 'header', { text: 'Title' }),
            makeChild('subtitle', 'sub', { text: 'Sub' }),
            makeChild('image', 'image', { src: 'img.jpg' }),
            makeChild('button-primary', 'button', { text: 'Get Started' }),
            makeChild('button-secondary', 'button', { text: 'Learn More' })
          ]
        : [
            makeChild('title', 'header', { text: 'Title' }),
            makeChild('subtitle', 'sub', { text: 'Sub' }),
            makeChild('button-primary', 'button', { text: 'Get Started' }),
            makeChild('button-secondary', 'button', { text: 'Learn More' }),
            makeChild('image', 'image', { src: 'img.jpg' })
          ])
    ]);

    expect(wrapper.find(wrapperClass).exists()).toBe(false);
  });
});
