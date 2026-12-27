// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, ref } from 'vue';

import { PageBuilder } from '../../../index';
import { loadVue3Stack } from '../vue3Stack';

/**
 * The editor API of the ref (docs/page-builder/host-api.md): select / getSelected / insert / remove /
 * move / update. Each is reached through a TEMPLATE REF, goes through the store's history (one undo
 * step) and returns a result instead of throwing.
 */
const col = (id: string, items: any[]) => ({ identifier: 'column', id, props: { size: 12 }, data: {}, items });
const sec = (id: string, columns: any[]) => ({ identifier: 'section', id, props: {}, data: {}, items: columns });
const text = (id: string, label = id) => ({ identifier: 'text', id, props: {}, data: { main: { text: label } } });

const PAGE = () => [sec('s1', [col('c1', [text('t1'), text('t2')])]), sec('s2', [col('c2', [text('t3')])])];

let wrapper: ReturnType<typeof mount> | undefined;
const errors: any[] = [];

const mountEditor = async (props: Record<string, unknown> = {}) => {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);
  const pb = ref<any>(null);
  const Host = defineComponent({
    render: () =>
      h(PageBuilder as any, {
        ref: pb,
        mode: 'edit',
        schema: PAGE(),
        pageKey: 'host-api-spec',
        onError: (e: any) => errors.push(e),
        ...props
      })
  });

  wrapper = mount(Host, {
    attachTo: document.body,
    global: { plugins: stack.plugins, components: stack.components, mocks: stack.mocks } as any
  });
  await flushPromises();
  await flushPromises();

  return pb;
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

const reset = () => {
  window.localStorage.clear();
  errors.length = 0;
};

const teardown = () => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
};

describe('editor API on the ref: select / getSelected', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('select(id) selects, getSelected() describes the block in plain values, select(null) clears', async () => {
    const pb = await mountEditor();

    expect(pb.value.getSelected()).toBeNull();

    expect(pb.value.select('t2')).toMatchObject({ ok: true, id: 't2' });
    expect(pb.value.getSelected()).toMatchObject({
      id: 't2',
      identifier: 'text',
      parentId: 'c1',
      index: 1,
      data: { main: { text: 't2' } }
    });

    expect(pb.value.select(null)).toMatchObject({ ok: true, id: null });
    expect(pb.value.getSelected()).toBeNull();
  }, 30000);

  it('select() of an unknown id fails with a result and an error event', async () => {
    const pb = await mountEditor();
    const result = pb.value.select('nope');

    expect(result).toMatchObject({ ok: false, code: 'not-found' });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ code: 'not-found', source: 'api' });
  }, 30000);
});

describe('editor API on the ref: insert / remove are undoable', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('insert(identifier, { parentId, index }) adds the block there, returns its id; undo takes it back', async () => {
    const pb = await mountEditor();
    const result = pb.value.insert('text', { parentId: 'c1', index: 1 });

    expect(result).toMatchObject({ ok: true, identifier: 'text', index: 1, parentId: 'c1' });
    expect(typeof result.id).toBe('string');
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', result.id, 't2']);
    expect(pb.value.isDirty()).toBe(true);

    pb.value.undo();
    await flushPromises();
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', 't2']);
  }, 30000);

  it('insert(node) takes a node as JSON and appends it to the page root by default', async () => {
    const pb = await mountEditor();
    const result = pb.value.insert(sec('s3', [col('c3', [text('t9', 'nine')])]));

    expect(result).toMatchObject({ ok: true, id: 's3', index: 2, parentId: null });
    expect(pb.value.getPage().map((n: any) => n.id)).toEqual(['s1', 's2', 's3']);
    expect(childIds(pb.value.getPage(), 'c3')).toEqual(['t9']);
  }, 30000);

  it('insert() refuses an unknown block, a missing parent and a bad argument without touching the page', async () => {
    const pb = await mountEditor();

    expect(pb.value.insert('no-such-block')).toMatchObject({ ok: false, code: 'unknown-block' });
    expect(pb.value.insert('text', { parentId: 'ghost' })).toMatchObject({ ok: false, code: 'not-found' });
    expect(pb.value.insert(42 as any)).toMatchObject({ ok: false, code: 'invalid-argument' });
    expect(pb.value.isDirty()).toBe(false);
    expect(errors.map(e => e.code)).toEqual(['unknown-block', 'not-found', 'invalid-argument']);
  }, 30000);

  it('remove(id) removes the block and its subtree, clears the selection; undo restores it', async () => {
    const pb = await mountEditor();

    pb.value.select('t1');

    expect(pb.value.remove('t1')).toMatchObject({ ok: true, id: 't1', parentId: 'c1', index: 0 });
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t2']);
    expect(pb.value.getSelected()).toBeNull();

    pb.value.undo();
    await flushPromises();
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', 't2']);

    expect(pb.value.remove('s2')).toMatchObject({ ok: true });
    expect(pb.value.getPage().map((n: any) => n.id)).toEqual(['s1']);
    expect(pb.value.remove('s2')).toMatchObject({ ok: false, code: 'not-found' });
  }, 30000);
});

describe('editor API on the ref: move / update are undoable', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('move(id, { index }) reorders among siblings', async () => {
    const pb = await mountEditor();

    expect(pb.value.move('t1', { index: 1 })).toMatchObject({ ok: true, id: 't1', index: 1, parentId: 'c1' });
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t2', 't1']);

    pb.value.undo();
    await flushPromises();
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', 't2']);
  }, 30000);

  it('move(id, { parentId, index }) re-parents; the old list is renumbered; undo puts it back', async () => {
    const pb = await mountEditor();

    expect(pb.value.move('t1', { parentId: 'c2', index: 0 })).toMatchObject({ ok: true, parentId: 'c2', index: 0 });
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t2']);
    expect(childIds(pb.value.getPage(), 'c2')).toEqual(['t1', 't3']);
    expect(pb.value.select('t1')).toMatchObject({ ok: true });
    expect(pb.value.getSelected()).toMatchObject({ parentId: 'c2', index: 0 });

    pb.value.undo();
    await flushPromises();
    expect(childIds(pb.value.getPage(), 'c1')).toEqual(['t1', 't2']);
    expect(childIds(pb.value.getPage(), 'c2')).toEqual(['t3']);
  }, 30000);

  it('move() refuses to drop a block into itself or its descendants, and a bad argument', async () => {
    const pb = await mountEditor();

    expect(pb.value.move('s1', { parentId: 'c1', index: 0 })).toMatchObject({ ok: false, code: 'not-allowed' });
    expect(pb.value.move('t1', {} as any)).toMatchObject({ ok: false, code: 'invalid-argument' });
    expect(pb.value.isDirty()).toBe(false);
  }, 30000);

  it('update(id, data) merges into the block data and is one undo step', async () => {
    const pb = await mountEditor();

    expect(pb.value.update('t1', { main: { text: 'changed' } })).toMatchObject({ ok: true, id: 't1' });
    expect(nodeOf(pb.value.getPage(), 't1').data.main.text).toBe('changed');
    expect(pb.value.isDirty()).toBe(true);

    pb.value.undo();
    await flushPromises();
    expect(nodeOf(pb.value.getPage(), 't1').data.main.text).toBe('t1');

    expect(pb.value.update('t1', 'x' as any)).toMatchObject({ ok: false, code: 'invalid-argument' });
    expect(pb.value.update('ghost', {})).toMatchObject({ ok: false, code: 'not-found' });
  }, 30000);
});

describe('<PageBuilder mode="render"> answers the editor API with empty values', () => {
  afterEach(teardown);

  it('returns failures and nulls, never throws', async () => {
    const pb = await mountEditor({ mode: 'render' });

    expect(pb.value.getSelected()).toBeNull();
    expect(pb.value.insert('text')).toMatchObject({ ok: false });
    expect(pb.value.remove('t1')).toMatchObject({ ok: false });
  }, 30000);
});
