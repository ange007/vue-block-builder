// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, ref } from 'vue';

import { PageBuilder } from '../../../index';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import PbDraggable from '../../../components/PbDraggable.vue';
import { denyReason, editableData, normalizePermissions } from '../../../store/permissions';
import { loadVue3Stack } from '../vue3Stack';

/**
 * Per-instance permissions (docs/page-builder/host-api.md): `{ canInsert, canRemove, canMove,
 * canEditStyles, lockedIds, readonly }`, enforced in the store actions (so the API calls, the keyboard
 * and the sidebar are stopped, not only hidden) and reflected by the UI.
 */
const col = (id: string, items: any[]) => ({ identifier: 'column', id, props: { size: 12 }, data: {}, items });
const sec = (id: string, columns: any[]) => ({ identifier: 'section', id, props: {}, data: {}, items: columns });
const text = (id: string) => ({ identifier: 'text', id, props: {}, data: { main: { text: id } } });

const PAGE = () => [sec('s1', [col('c1', [text('t1'), text('t2')])]), sec('s2', [col('c2', [text('t3')])])];

let wrapper: ReturnType<typeof mount> | undefined;
const errors: any[] = [];

const mountEditor = async (initial: Record<string, unknown> | null, schema: any[] = PAGE()) => {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);
  const pb = ref<any>(null);
  const permissions = ref<any>(initial);
  const Host = defineComponent({
    render: () =>
      h(PageBuilder as any, {
        ref: pb,
        mode: 'edit',
        schema,
        pageKey: 'host-permissions-spec',
        permissions: permissions.value,
        onError: (e: any) => errors.push(e)
      })
  });

  wrapper = mount(Host, {
    attachTo: document.body,
    global: {
      plugins: stack.plugins,
      components: stack.components,
      mocks: stack.mocks,
      stubs: { PbInsertModal: true }
    } as any
  });
  await flushPromises();
  await flushPromises();
  // A loaded machine mounts the async editor parts late: act only on the ready editor with its page.
  await vi.waitFor(
    () => {
      expect(pb.value?.getPage).toBeTypeOf('function');
      expect(pb.value.getPage().length).toBe(schema.length);
    },
    { timeout: 45000 }
  );
  await flushPromises();

  // The store of the pinia this editor was mounted with (not whatever pinia is active by now).
  return { pb, permissions, store: usePageBuilderStore(pinia) };
};

const nodeOf = (page: any[], id: string): any => {
  for (const n of page) {
    if (n.id === id) {
      return n;
    }

    const inner = nodeOf(n.items ?? [], id);

    if (inner) {
      return inner;
    }
  }

  return null;
};

const childIds = (page: any[], id: string): string[] => (nodeOf(page, id)?.items ?? []).map((n: any) => n.id);

const press = (target: Element, key: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

const reset = () => {
  window.localStorage.clear();
  errors.length = 0;
};

const teardown = () => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
};

describe('permissions: the rules', () => {
  it('normalizePermissions keeps known keys of the right type only', () => {
    expect(normalizePermissions({ canInsert: false, readonly: 'yes', lockedIds: [1, 'a'], other: 1 })).toEqual({
      canInsert: false,
      lockedIds: ['1', 'a']
    });
    expect(normalizePermissions(null)).toEqual({});
  });

  it('denyReason: flags, readonly, locks (own, ancestor, descendant) and styles', () => {
    const child = { getId: () => 'child', getParent: () => parent, getItems: () => ({ list: () => [] }) };
    const parent = { getId: () => 'parent', getParent: () => null, getItems: () => ({ list: () => [child] }) };

    expect(denyReason({}, 'remove', child)).toBeNull();
    expect(denyReason({ readonly: true }, 'insert', null)).toMatch(/read-only/);
    expect(denyReason({ canMove: false }, 'move', child)).toMatch(/move/);
    expect(denyReason({ canMove: false }, 'remove', child)).toBeNull();
    expect(denyReason({ lockedIds: ['parent'] }, 'update', child)).toMatch(/locked/);
    expect(denyReason({ lockedIds: ['child'] }, 'remove', parent)).toMatch(/holds a locked/);
    expect(denyReason({ lockedIds: ['child'] }, 'insert', parent)).toBeNull();
    expect(denyReason({ canEditStyles: false }, 'update', child, { additional: {} })).toMatch(/styles/);
    expect(denyReason({ canEditStyles: false }, 'update', child, { main: {} })).toBeNull();
    expect(editableData({ canEditStyles: false }, child, { main: { a: 1 }, additional: { b: 2 } })).toEqual({
      main: { a: 1 }
    });
    expect(editableData({ readonly: true }, child, { main: {} })).toBeNull();
  });
});

describe('permissions: the editor API is stopped at store level', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('readonly refuses insert, remove, move and update, leaves the page clean and reports each as an error', async () => {
    const { pb } = await mountEditor({ readonly: true });
    const results = [
      pb.value.insert('text', { parentId: 'c1' }),
      pb.value.remove('t1'),
      pb.value.move('t1', { index: 1 }),
      pb.value.update('t1', { main: { text: 'x' } })
    ];

    expect(results.map(r => r.code)).toEqual(Array(4).fill('permission-denied'));
    expect(results.every(r => r.ok === false)).toBe(true);
    expect(pb.value.isDirty()).toBe(false);
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', 't2']);
    expect(errors.map(e => e.code)).toEqual(Array(4).fill('permission-denied'));
    expect(pb.value.select('t1')).toMatchObject({ ok: true });
  }, 90000);

  it('canInsert / canRemove / canMove false each stop only their own action', async () => {
    const { pb, permissions } = await mountEditor({ canInsert: false });

    expect(pb.value.insert('text', { parentId: 'c1' })).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.remove('t2')).toMatchObject({ ok: true });

    permissions.value = { canRemove: false };
    await flushPromises();
    expect(pb.value.remove('t1')).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.insert('text', { parentId: 'c1' })).toMatchObject({ ok: true });

    permissions.value = { canMove: false };
    await flushPromises();
    expect(pb.value.move('t1', { parentId: 'c2', index: 0 })).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.remove('t3')).toMatchObject({ ok: true });
  }, 90000);

  it('lockedIds freeze a block and what is below it: no update, move, remove, and nothing is added into it', async () => {
    const { pb } = await mountEditor({ lockedIds: ['c1'] });

    expect(pb.value.update('t1', { main: { text: 'x' } })).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.move('t1', { index: 1 })).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.remove('t1')).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.remove('s1')).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.insert('text', { parentId: 'c1' })).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.move('t3', { parentId: 'c1', index: 0 })).toMatchObject({ ok: false, code: 'permission-denied' });

    expect(pb.value.update('t3', { main: { text: 'free' } })).toMatchObject({ ok: true });
    expect(pb.value.remove('s2')).toMatchObject({ ok: true });
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', 't2']);
  }, 90000);

  it('canEditStyles false refuses the Additional and Custom data and still takes the content', async () => {
    const { pb } = await mountEditor({ canEditStyles: false });

    expect(pb.value.update('t1', { additional: { style: { color: 'red' } } })).toMatchObject({
      ok: false,
      code: 'permission-denied'
    });
    expect(pb.value.update('t1', { custom: { class: 'x' } })).toMatchObject({ ok: false, code: 'permission-denied' });
    expect(pb.value.update('t1', { main: { text: 'ok' } })).toMatchObject({ ok: true });
    expect(nodeOf(pb.value.getPage(), 't1').data.main.text).toBe('ok');
  }, 90000);

  it('a change of the prop applies at once (read-only on, then off)', async () => {
    const { pb, permissions } = await mountEditor({ readonly: true });

    expect(pb.value.remove('t1')).toMatchObject({ ok: false });

    permissions.value = null;
    await flushPromises();
    expect(pb.value.remove('t1')).toMatchObject({ ok: true });
  }, 90000);
});

describe('permissions: the store actions behind the UI refuse too', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('the insert modal does not open without canInsert, and does open with it', async () => {
    const { store, permissions } = await mountEditor({ canInsert: false });

    store.showAddModal(['sections'], { atRoot: true, atIndex: 0 });
    expect(store.insertModal.isShow).toBe(false);

    permissions.value = {};
    await flushPromises();
    store.showAddModal(['sections'], { atRoot: true, atIndex: 0 });
    expect(store.insertModal.isShow).toBe(true);
  }, 90000);

  it('the sidebar path (saveComponentData) writes nothing to a locked block and no styles without canEditStyles', async () => {
    const locked = await mountEditor({ lockedIds: ['t1'] });

    locked.pb.value.select('t1');
    locked.store.saveComponentData(null, { main: { text: 'sneaky' } });
    expect(nodeOf(locked.pb.value.getPage(), 't1').data.main.text).toBe('t1');
    teardown();

    const noStyles = await mountEditor({ canEditStyles: false });

    noStyles.pb.value.select('t1');
    noStyles.store.saveComponentData(null, { main: { text: 'content' }, additional: { style: { color: 'red' } } });

    const data = nodeOf(noStyles.pb.value.getPage(), 't1').data;

    expect(data.main.text).toBe('content');
    expect(data.additional?.style).toBeUndefined();
  }, 90000);

  it('Delete in the canvas removes the selected block, unless removing is not permitted', async () => {
    const { pb, permissions } = await mountEditor({ canRemove: false });
    const canvas = document.querySelector('[data-pb-scope="canvas"]')!;

    pb.value.select('t1');
    press(canvas, 'Delete');
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', 't2']);

    permissions.value = {};
    await flushPromises();
    press(canvas, 'Delete');
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t2']);
  }, 90000);

  it('Ctrl+D (duplicate) needs canInsert', async () => {
    const { pb } = await mountEditor({ canInsert: false });
    const canvas = document.querySelector('[data-pb-scope="canvas"]')!;

    pb.value.select('t1');
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', ctrlKey: true, bubbles: true, cancelable: true }));
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', 't2']);
  }, 90000);
});

describe('permissions: the UI reflects them', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('the add-section dividers and the empty-canvas button are hidden without canInsert, shown with it', async () => {
    const { permissions } = await mountEditor({ canInsert: false });

    expect(document.querySelectorAll('.pb-section-divider')).toHaveLength(0);

    permissions.value = {};
    await flushPromises();
    expect(document.querySelectorAll('.pb-section-divider').length).toBeGreaterThan(0);
    teardown();

    await mountEditor({ readonly: true }, []);
    expect(document.querySelector('.pb-empty-canvas')).not.toBeNull();
    expect(document.querySelector('.pb-empty-canvas__btn')).toBeNull();
  }, 90000);

  it('the options of a locked block are gone, and without canEditStyles the style tabs are', async () => {
    const locked = await mountEditor({ lockedIds: ['t1'] });

    locked.pb.value.select('t1');

    const lockedElement = locked.store.selected.element;

    expect(lockedElement.getEditOptions()).toEqual([]);
    expect(lockedElement.isHaveOptions()).toBe(false);
    teardown();

    const noStyles = await mountEditor({ canEditStyles: false });

    noStyles.pb.value.select('t1');

    const tabs = (noStyles.store.selected.element.getEditOptions()[0] as any).items.map((tab: any) => tab.key);

    expect(tabs).toContain('main');
    expect(tabs).not.toContain('additional');
    expect(tabs).not.toContain('custom');
    teardown();

    const open = await mountEditor(null);

    open.pb.value.select('t1');

    const openTabs = (open.store.selected.element.getEditOptions()[0] as any).items.map((tab: any) => tab.key);

    expect(openTabs).toEqual(expect.arrayContaining(['main', 'additional', 'custom']));
  }, 90000);

  it('drag and drop is switched off without canMove, and on again with it', async () => {
    const { permissions } = await mountEditor({ canMove: false });
    const lists = () => wrapper!.findAllComponents(PbDraggable as any);

    expect(lists().length).toBeGreaterThan(0);
    expect(lists().every(list => (list.vm as any).isLocked)).toBe(true);

    permissions.value = {};
    await flushPromises();
    expect(lists().some(list => (list.vm as any).isLocked)).toBe(false);
  }, 90000);
});
