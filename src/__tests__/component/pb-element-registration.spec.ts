// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

/**
 * `<pb-element>` resolves in EVERY application, not only the first one.
 *
 * It is registered by useBlock on the application of the first template that renders. A single
 * module-level flag made that the first application of the process: a server render (a new app per
 * request) or a second mount drew `<pb-element>` as an unknown element from then on.
 */

vi.mock('../../composables/useUIAdapter', () => ({
  useUIAdapter: () => ({ name: 'test', components: {} }),
  provideUIAdapter: () => {},
  useAdapterComponent: () => 'div'
}));

import Button from '../../elements/render/native/Button.vue';

function makeElement() {
  const data: any = { main: { text: 'Go', url: 'https://example.com' }, additional: {} };

  return {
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
    getAllData: () => data,
    readStyles: () => ({}),
    readClasses: () => [],
    getItems: () => ({ list: () => [], count: () => 0 }),
    getItemsCount: () => 0,
    getId: () => 'button-id',
    getIndex: () => 1,
    getIdentifier: () => 'button',
    canBeSelected: () => true,
    getProp: () => undefined
  };
}

const render = () => {
  setActivePinia(createPinia());

  return mount(Button, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: 'button-id', element: makeElement() }
  });
};

describe('pb-element registration', () => {
  // Vue 3 only: there the registry is the app, and every mount (every server request) is a new
  // app. @vue/test-utils 1 mounts each component as its own
  // root on a copied constructor, which no registration made from inside setup() can reach.
  test('a second application resolves pb-element too', () => {
    const first = render();
    const second = render();

    expect(first.findComponent({ name: 'PbElement' }).exists()).toBe(true);
    expect(second.findComponent({ name: 'PbElement' }).exists()).toBe(true);
    expect(second.html()).not.toContain('<pb-element');
  });
});
