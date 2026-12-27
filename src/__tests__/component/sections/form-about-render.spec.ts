// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

/**
 * The render templates the Vue 3 port reshaped mount and draw on both lines.
 *
 * The port moved Form's per-field condition into a computed - and nested that computed INSIDE
 * another computed's body, so `setup()` returned a name that did not exist and every bootstrap /
 * native Form section threw on mount. Tailwind About was given a keyed `<template v-for>`, which
 * the compiler rejects. Nothing mounted either template, so both suites stayed green.
 */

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

import FormBootstrap from '../../../sections/render/bootstrap/Form.vue';
import FormNative from '../../../sections/render/native/Form.vue';
import FormTailwind from '../../../sections/render/tailwind/Form.vue';
import AboutTailwind from '../../../sections/render/tailwind/About.vue';

function makeElement(identifier: string, main: Record<string, any>) {
  const data: any = { main, additional: {} };

  return {
    _items: [] as any[],
    view: null as any,
    initForView(v: any) {
      this.view = v;

      return this;
    },
    getData(key: string, def?: any) {
      let val: any = data;

      for (const p of key.split('.')) {
        val = val?.[p];
      }

      return val ?? def;
    },
    getMultiLangData(key: string, def?: any) {
      const val = this.getData(key, def);

      return val && typeof val === 'object' ? (val.en ?? def) : (val ?? def);
    },
    getAllData: () => data,
    readStyles: () => ({}),
    readClasses: () => [],
    readAttrs: () => ({}),
    getItems() {
      return { list: () => this._items, count: () => this._items.length };
    },
    getItemsCount: () => 0,
    getId: () => `${identifier}-id`,
    getIndex: () => 1,
    getIdentifier: () => identifier,
    canBeSelected: () => true,
    getProp: () => undefined
  };
}

function render(component: any, identifier: string, main: Record<string, any>) {
  setActivePinia(createPinia());

  return mount(component, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: `${identifier}-id`, element: makeElement(identifier, main) }
  });
}

const fields = [
  { label: 'Name', type: 'text' },
  { label: 'Company', type: 'text', 'show-if-key': 'Name', 'show-if-equals': 'acme' },
  { label: 'Email', type: 'email', required: true }
];

describe('Form section renders its fields', () => {
  test.each([
    ['bootstrap', FormBootstrap],
    ['native', FormNative]
  ])('%s: visible fields are drawn, a field hidden by show-if is not', (_name, component) => {
    const w = render(component, 'form', { fields });
    const text = w.text();

    expect(text).toContain('Name');
    expect(text).toContain('Email');
    expect(text).not.toContain('Company');
    expect(w.findAll('input').length).toBe(2);
    // The email field keeps its own index, so its type is the email's, not the hidden one's.
    expect(w.find('input[type="email"]').exists()).toBe(true);
  });

  test('tailwind: every field is drawn', () => {
    const w = render(FormTailwind, 'form', { fields: [fields[0], fields[2]] });

    expect(w.findAll('input').length).toBe(2);
  });
});

describe('tailwind About section', () => {
  test('draws an item with a title, skips an empty one', () => {
    const w = render(AboutTailwind, 'about', {
      items: [{ title: { en: 'First' } }, {}, { image: 'https://example.com/a.png' }]
    });

    expect(w.findAll('h3').length).toBe(1);
    expect(w.text()).toContain('First');
    expect(w.findAll('img').length).toBe(1);
  });
});
