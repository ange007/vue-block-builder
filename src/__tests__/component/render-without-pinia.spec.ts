// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { defineComponent } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';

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

// The stub consumes the column's scoped slot with a dummy item so the v-if
// (editor-mode) branch's child rendering is exercised too, and absorbs the
// v-model binding the Column template puts on the real draggable.
vi.mock('../../components/PbDraggable.vue', () => ({
  // The Column loads it through defineAsyncComponent, which unwraps `default` only from an ES module.
  __esModule: true,
  default: {
    name: 'PbDraggable',
    props: ['value'],
    template: '<div class="pb-draggable-stub"><slot :element="stubItem" /></div>',
    data: () => ({
      stubItem: { getId: () => 'drag-item', getRenderTemplate: () => 'div' }
    })
  }
}));

// The real pb-element already guards an absent Pinia, but the Column specs here
// only care about the Column template itself — a pass-through keeps the
// assertion surface on the component under test.
vi.mock('../../components/PbElement.vue', () => ({
  default: {
    name: 'PbElement',
    template: '<div class="pb-element-stub"><slot /></div>'
  }
}));

import NativeColumn from '../../elements/render/native/Column.vue';
import BootstrapColumn from '../../elements/render/bootstrap/Column.vue';
import TailwindColumn from '../../elements/render/tailwind/Column.vue';
import { useDataSource } from '../../composables/useDataSource';
import { usePageBuilderStore } from '../../store/usePageBuilderStore';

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

const DataSourceProbe = defineComponent({
  props: { element: { type: Object, required: true } },
  setup(props) {
    const { loading, error } = useDataSource(props.element as any);

    return { loading, error };
  }
});

function renderColumn(component: any, items: any[]) {
  return mount(component, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    propsData: { id: 'col-id', element: makeElement(items) }
  });
}

beforeEach(() => {
  setActivePinia(undefined as never);
});

afterEach(() => {
  setActivePinia(undefined as never);
  vi.unstubAllGlobals();
});

describe('Column renders without an active Pinia instance', () => {
  test('native Column renders without Pinia and without the draggable wrapper', () => {
    const w = renderColumn(NativeColumn, [makeItem('a'), makeItem('b')]);

    expect(w.html()).toContain('pb-col');
    expect(w.element.querySelector('.pb-draggable-stub')).toBeNull();
  });

  test('bootstrap Column renders without Pinia and without the draggable wrapper', () => {
    const w = renderColumn(BootstrapColumn, [makeItem('a'), makeItem('b')]);

    expect(w.html()).toContain('col');
    expect(w.element.querySelector('.pb-draggable-stub')).toBeNull();
  });

  test('tailwind Column renders without Pinia and without the draggable wrapper', () => {
    const w = renderColumn(TailwindColumn, [makeItem('a'), makeItem('b')]);

    expect(w.html()).toContain('tw-col-span-12');
    expect(w.element.querySelector('.pb-draggable-stub')).toBeNull();
  });
});

describe('useDataSource without an active Pinia instance', () => {
  test('an element with no data source configured returns { loading, error } without fetching', () => {
    const fetchSpy = vi.fn();

    vi.stubGlobal('fetch', fetchSpy);
    const w = mount(DataSourceProbe, {
      mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
      propsData: { element: makeElement([]) }
    });

    // The spec is type-checked against @vue/test-utils v1, whose vm type
    // is untyped — read the probe's setup bindings through a cast.
    const vm = w.vm as unknown as { loading: boolean; error: unknown };

    expect(vm.loading).toBe(false);
    expect(vm.error).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('Column in editor mode with an active Pinia instance', () => {
  test('native Column renders the draggable wrapper when isEditorMode is true', async () => {
    setActivePinia(createPinia());
    const pbStore: any = usePageBuilderStore();

    pbStore.setEditorMode(true);
    const w = renderColumn(NativeColumn, [makeItem('a'), makeItem('b')]);

    // The draggable is an async component, so it renders after its import resolves.
    await flushPromises();

    expect(w.element.querySelector('.pb-draggable-stub')).not.toBeNull();
    expect(w.element.querySelector('.pb-draggable-stub #drag-item')).not.toBeNull();
    // Call unmount on the wrapper: Vue 3's own unmount reads `this`.
    (w as unknown as { unmount: () => void }).unmount();
    pbStore.setEditorMode(false);
    setActivePinia(undefined as never);
  });
});
