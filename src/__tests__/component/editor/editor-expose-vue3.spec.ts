// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, ref } from 'vue';

import { PageBuilder } from '../../../index';
import { loadVue3Stack } from '../vue3Stack';

/**
 * The editor's methods for the host, reached the way a host reaches them: through a TEMPLATE REF
 * (the exposed proxy, not `wrapper.vm`, which would see everything). The editor runs on the
 * production stack.
 */
const original = [{ identifier: 'hero', data: { main: { title: { en: 'Original' } } } }, { identifier: 'cta' }];
const replacement = [{ identifier: 'faq' }];

let wrapper: ReturnType<typeof mount> | undefined;

const mountEditor = async (props: Record<string, unknown> = {}) => {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);
  const pb = ref<any>(null);
  const Host = defineComponent({
    render: () => h(PageBuilder as any, { ref: pb, mode: 'edit', schema: original, pageKey: 'expose-spec', ...props })
  });

  wrapper = mount(Host, {
    attachTo: document.body,
    global: { plugins: stack.plugins, components: stack.components, mocks: stack.mocks } as any
  });
  await flushPromises();
  await flushPromises();

  return pb;
};

const ids = (page: any[]): string[] => page.map(n => n.identifier);

describe('<PageBuilder mode="edit"> methods for the host (template ref)', () => {
  beforeEach(() => window.localStorage.clear());

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
    document.body.innerHTML = '';
  });

  it('exposes exactly the documented methods, not the internals', async () => {
    const pb = await mountEditor();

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
      expect(typeof pb.value[name], name).toBe('function');
    }

    expect(pb.value.pageBuilderStore).toBeUndefined();
    expect(pb.value.builder).toBeUndefined();
  }, 30000);

  it('getPage() returns the page as JSON', async () => {
    const pb = await mountEditor();
    const page = pb.value.getPage();

    expect(ids(page)).toEqual(['hero', 'cta']);
    expect(page[0].data.main.title).toEqual({ en: 'Original' });
  }, 30000);

  it('setPage() replaces the page, is dirty and can be undone and redone', async () => {
    const pb = await mountEditor();

    expect(pb.value.isDirty()).toBe(false);

    pb.value.setPage(replacement);
    await flushPromises();

    expect(ids(pb.value.getPage())).toEqual(['faq']);
    expect(pb.value.isDirty()).toBe(true);

    pb.value.undo();
    await flushPromises();
    expect(ids(pb.value.getPage())).toEqual(['hero', 'cta']);

    pb.value.redo();
    await flushPromises();
    expect(ids(pb.value.getPage())).toEqual(['faq']);
  }, 30000);

  it('setPage() refuses anything but an array of nodes', async () => {
    const pb = await mountEditor();

    expect(() => pb.value.setPage({ identifier: 'hero' })).toThrow(TypeError);
    expect(ids(pb.value.getPage())).toEqual(['hero', 'cta']);
  }, 30000);

  it('save() runs the save flow: the host save-handler gets the payload and the page is clean afterwards', async () => {
    const saveHandler = vi.fn().mockResolvedValue(undefined);
    const pb = await mountEditor({ saveHandler, settings: { title: 'T', lang: ['en'] } });

    pb.value.setPage(replacement);
    await flushPromises();
    expect(pb.value.isDirty()).toBe(true);

    await pb.value.save();

    expect(saveHandler).toHaveBeenCalledOnce();
    expect(ids(saveHandler.mock.calls[0][0].schema)).toEqual(['faq']);
    expect(pb.value.isDirty()).toBe(false);
  }, 30000);
});
