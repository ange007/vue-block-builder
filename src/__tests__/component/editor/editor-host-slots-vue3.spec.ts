// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, ref } from 'vue';

import { PageBuilder } from '../../../index';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { loadVue3Stack } from '../vue3Stack';

/**
 * Slots for the editor chrome (docs/page-builder/host-api.md): `toolbar-start`, `toolbar-end`,
 * `sidebar-top`, `sidebar-bottom` and `empty-canvas` of <page-builder> are forwarded to the editor and
 * rendered where they belong, with a useful scope.
 */
const PAGE = () => [
  {
    identifier: 'section',
    id: 's1',
    props: {},
    data: {},
    items: [
      {
        identifier: 'column',
        id: 'c1',
        props: { size: 12 },
        data: {},
        items: [{ identifier: 'text', id: 't1', props: {}, data: {} }]
      }
    ]
  }
];

let wrapper: ReturnType<typeof mount> | undefined;
let mountedPinia: ReturnType<typeof createPinia> | undefined;
const scopes: Record<string, any> = {};

const slotsOf = (names: string[]) =>
  Object.fromEntries(
    names.map(name => [
      name,
      (scope: any) => {
        scopes[name] = scope;

        return h('span', { class: `host-${name}`, 'data-selected': String(scope.selectedId) }, `HOST-${name}`);
      }
    ])
  );

const mountEditor = async (names: string[], props: Record<string, unknown> = {}) => {
  const pinia = createPinia();

  mountedPinia = pinia;
  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);
  const pb = ref<any>(null);
  const Host = defineComponent({
    render: () =>
      h(
        PageBuilder as any,
        { ref: pb, mode: 'edit', schema: PAGE(), pageKey: 'host-slots-spec', ...props },
        slotsOf(names)
      )
  });

  wrapper = mount(Host, {
    attachTo: document.body,
    // The insert modal (bootstrap-vue-next BModal, useId) is not what these specs test; a stub keeps
    // them independent of its async mount timing.
    global: {
      plugins: stack.plugins,
      components: stack.components,
      mocks: stack.mocks,
      stubs: { 'pb-insert-modal': true }
    } as any
  });
  await flushPromises();
  await flushPromises();
  // On a slow machine the async editor parts mount later: wait for the exposed editor itself, so a
  // test never acts on a half-mounted editor (or on a scope from a render before it was ready).
  await vi.waitFor(() => expect(pb.value?.getPage).toBeTypeOf('function'), { timeout: 45000 });
  await flushPromises();

  return pb;
};

const has = (name: string) => document.querySelector(`.host-${name}`);

const reset = () => {
  window.localStorage.clear();
  Object.keys(scopes).forEach(key => delete scopes[key]);
};

const teardown = () => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
};

describe('editor chrome slots: toolbar', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('toolbar-start and toolbar-end render inside the toolbar, start before end', async () => {
    await mountEditor(['toolbar-start', 'toolbar-end']);

    const start = has('toolbar-start');
    const end = has('toolbar-end');

    expect(start).not.toBeNull();
    expect(end).not.toBeNull();
    expect(start!.closest('.pb-toolbar-left')).not.toBeNull();
    expect(end!.closest('.pb-toolbar-right')).not.toBeNull();
    expect(start!.compareDocumentPosition(end!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }, 90000);

  it('the scope carries the editor API, the selection and the dirty flag, and follows them', async () => {
    const pb = await mountEditor(['toolbar-start']);

    expect(Object.keys(scopes['toolbar-start'].editor)).toEqual(expect.arrayContaining(['insert', 'select', 'save']));
    expect(scopes['toolbar-start']).toMatchObject({ selectedId: null, isDirty: false, canUndo: false });

    pb.value.insert('section');
    pb.value.select('t1');
    await flushPromises();

    expect(scopes['toolbar-start']).toMatchObject({ selectedId: 't1', isDirty: true, canUndo: true });
    expect(has('toolbar-start')!.getAttribute('data-selected')).toBe('t1');
    expect(scopes['toolbar-start'].editor.getPage()).toHaveLength(2);
  }, 90000);
});

describe('editor chrome slots: sidebar and empty canvas', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('sidebar-top and sidebar-bottom render inside the options sidebar of the selected block', async () => {
    const pb = await mountEditor(['sidebar-top', 'sidebar-bottom']);
    const store = usePageBuilderStore(mountedPinia);

    pb.value.select('t1');
    store.showOptionsPanel();
    await flushPromises();
    await flushPromises();

    expect(has('sidebar-top')).not.toBeNull();
    expect(has('sidebar-bottom')).not.toBeNull();
    expect(has('sidebar-top')!.closest('.pb-sidebar__body')).not.toBeNull();
    expect(
      has('sidebar-top')!.compareDocumentPosition(has('sidebar-bottom')!) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(scopes['sidebar-top'].selectedId).toBe('t1');
  }, 90000);

  it('empty-canvas replaces the default call to action on an empty page and gets openInsert()', async () => {
    const pb = await mountEditor(['empty-canvas'], { schema: [] });
    const store = usePageBuilderStore(mountedPinia);

    await vi.waitFor(() => expect(scopes['empty-canvas']?.pageEmpty).toBe(true), { timeout: 45000 });
    expect(has('empty-canvas')).not.toBeNull();
    expect(has('empty-canvas')!.closest('.pb-empty-canvas')).not.toBeNull();
    expect(document.querySelector('.pb-empty-canvas__btn')).toBeNull();
    expect(scopes['empty-canvas'].pageEmpty).toBe(true);

    scopes['empty-canvas'].openInsert();
    expect(store.insertModal).toMatchObject({ isShow: true, types: ['sections'], atRoot: true, atIndex: 0 });
    store.hideAddModal();

    await vi.waitFor(() => expect(pb.value?.insert).toBeTypeOf('function'), { timeout: 45000 });
    pb.value.insert('section');
    await flushPromises();
    expect(has('empty-canvas')).toBeNull();
  }, 90000);

  it('without the slot the default call to action stays; slots the host did not fill render nothing', async () => {
    await mountEditor([], { schema: [] });

    expect(document.querySelector('.pb-empty-canvas__btn')).not.toBeNull();
    expect(document.querySelector('.pb-toolbar-left')!.children.length).toBeGreaterThan(0);
    expect(has('toolbar-start')).toBeNull();
  }, 90000);
});
