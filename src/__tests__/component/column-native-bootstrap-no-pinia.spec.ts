// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia } from 'pinia';

const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: { button: 'button', container: 'div', row: 'div', col: 'div', badge: 'span' }
};

vi.mock('../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (k: string) => (_testAdapter.components as any)[k]
}));

vi.mock('../../components/PbDraggable.vue', () => ({
  default: {
    name: 'PbDraggable',
    template: '<div class="pb-draggable-stub"><slot /></div>'
  }
}));

import NativeColumn from '../../elements/render/native/Column.vue';
import BootstrapColumn from '../../elements/render/bootstrap/Column.vue';

function makeItem(id: string) {
  return {
    getId: () => id,
    getRenderTemplate: () => 'div'
  };
}

function makeElement(items: any[]) {
  return {
    _items: items,
    view: null as any,
    initForView(v: any) {
      this.view = v;

      return this;
    },
    getData: () => undefined,
    getAllData: () => ({}),
    readStyles: () => ({}),
    readClasses: () => [],
    getItems() {
      return { list: () => this._items, count: () => this._items.length };
    },
    getItemsCount: () => 0,
    getId: () => 'col-id',
    getIndex: () => 1,
    getIdentifier: () => 'col',
    canBeSelected: () => true,
    getProp: () => undefined
  };
}

function renderColumn(component: any, items: any[]) {
  setActivePinia(undefined as never);

  return mount(component, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: 'col-id', element: makeElement(items) }
  });
}

describe('Column renders without an active Pinia instance', () => {
  test('native Column renders its child elements', () => {
    const w = renderColumn(NativeColumn, [makeItem('a'), makeItem('b')]);

    expect(w.findAll('div').length).toBeGreaterThan(0);
    expect(w.html()).toContain('pb-col');
  });

  test('bootstrap Column renders its child elements', () => {
    const w = renderColumn(BootstrapColumn, [makeItem('a'), makeItem('b')]);

    expect(w.findAll('div').length).toBeGreaterThan(0);
    expect(w.html()).toContain('col');
  });
});
