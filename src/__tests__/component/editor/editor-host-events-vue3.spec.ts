// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, ref } from 'vue';

import { PageBuilder } from '../../../index';
import { loadVue3Stack } from '../vue3Stack';
import { reportComponentError, CHANGE_EMIT_DEBOUNCE_MS } from '../../../views/editor/hostEvents';

/**
 * The editor events a host listens to (docs/page-builder/events.md, "Editor events"): ready, select,
 * change (debounced, with isDirty) and error (non-fatal). Reached through <page-builder>, the way a
 * host uses them.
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
const log: Record<string, any[]> = { ready: [], select: [], change: [], error: [] };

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
        pageKey: 'host-events-spec',
        onReady: (e: any) => log.ready.push(e),
        onSelect: (e: any) => log.select.push(e),
        onChange: (e: any) => log.change.push(e),
        onError: (e: any) => log.error.push(e),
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

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const settle = async () => {
  await wait(CHANGE_EMIT_DEBOUNCE_MS + 150);
  await flushPromises();
};

const reset = () => {
  window.localStorage.clear();
  Object.keys(log).forEach(key => {
    log[key].length = 0;
  });
};

const teardown = () => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
};

describe('editor events: ready and select', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('ready fires once, after the page is loaded, with the editor API', async () => {
    const pb = await mountEditor();

    expect(log.ready).toHaveLength(1);

    const api = log.ready[0];

    for (const name of [
      'save',
      'undo',
      'redo',
      'getPage',
      'setPage',
      'isDirty',
      'select',
      'getSelected',
      'insert',
      'remove',
      'move',
      'update'
    ]) {
      expect(typeof api[name], name).toBe('function');
    }

    expect(api.getPage()).toHaveLength(1);
    expect(api.insert('section')).toMatchObject({ ok: true });
    expect(pb.value.getPage()).toHaveLength(2);
    expect(log.ready).toHaveLength(1);
  }, 30000);

  it('select fires with the id on select and with null when the selection clears', async () => {
    const pb = await mountEditor();

    expect(log.select).toEqual([]);

    pb.value.select('t1');
    await flushPromises();
    pb.value.select(null);
    await flushPromises();

    expect(log.select).toEqual(['t1', null]);
  }, 30000);
});

describe('editor events: change and error', () => {
  beforeEach(reset);
  afterEach(teardown);

  it('change does not fire for the load, and fires once for a burst of edits, with isDirty and the page', async () => {
    const pb = await mountEditor();

    await settle();
    expect(log.change).toEqual([]);

    pb.value.insert('section');
    pb.value.insert('section');
    pb.value.insert('section');
    expect(log.change).toEqual([]);

    await settle();
    expect(log.change).toHaveLength(1);
    expect(log.change[0].isDirty).toBe(true);
    expect(log.change[0].page).toHaveLength(4);
  }, 30000);

  it('change fires again with isDirty false after undo to the saved page, and after a save', async () => {
    const saveHandler = vi.fn().mockResolvedValue(undefined);
    const pb = await mountEditor({ saveHandler, settings: { title: 'T', lang: ['en'] } });

    pb.value.insert('section');
    await settle();
    pb.value.undo();
    await settle();

    expect(log.change.map(c => c.isDirty)).toEqual([true, false]);

    pb.value.insert('section');
    await settle();
    await pb.value.save();
    await settle();

    expect(log.change.map(c => c.isDirty)).toEqual([true, false, true, false]);
  }, 30000);

  it('error reports a failed API call and a page with blocks this build cannot read', async () => {
    const pb = await mountEditor({
      schema: [...PAGE(), { identifier: 'from-the-future', id: 'x1', props: {}, data: {} }]
    });

    expect(log.error).toHaveLength(1);
    expect(log.error[0]).toMatchObject({ code: 'unreadable-blocks', source: 'editor', ids: ['from-the-future'] });

    pb.value.remove('missing');
    expect(log.error[1]).toMatchObject({ code: 'not-found', source: 'api' });
  }, 30000);

  it('reportComponentError turns a Vue error below the editor into an error event', () => {
    const emitted: any[] = [];

    reportComponentError({ $emit: (name: string, payload: any) => emitted.push([name, payload]) }, new Error('boom'));

    expect(emitted).toEqual([
      ['error', expect.objectContaining({ code: 'component-error', message: 'boom', source: 'component' })]
    ]);
  });
});

describe('editor events: declared and documented', () => {
  const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
  const emitsOf = (source: string) => source.match(/emits\s*:\s*\[([\s\S]*?)\]/)?.[1] ?? '';
  const editor = read('src/views/Editor.vue');
  const index = read('src/Index.vue');
  const doc = read('docs/page-builder/events.md');

  it.each(['ready', 'select', 'change', 'error'])(
    '%s is in the emits of the editor and of <page-builder>, and in events.md',
    name => {
      expect(emitsOf(editor)).toContain(`'${name}'`);
      expect(emitsOf(index)).toContain(`'${name}'`);
      expect(index).toContain(`@${name}="$emit('${name}', $event)"`);
      expect(doc).toContain(`| \`${name}\` |`);
    }
  );
});
