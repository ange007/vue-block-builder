// @vitest-environment jsdom
/**
 * The save contract between the editor and its host (docs/page-builder/events.md, "Saving").
 *
 * Before: `runSave` marked the page saved, cut the undo history to two entries and DELETED the
 * local draft, and only then emitted `save` - fire and forget. A failed request (network, 422,
 * 409, expired session) left the editor saying "Saved", leaving the page without a warning, and
 * the local copy that was meant to cover exactly that case gone.
 *
 * Now:
 * - `saveHandler` (a Promise): saving while pending; resolve = the entry current at the START is
 *   saved and the draft goes; reject = nothing moves, draft and history stay, `save-error`;
 *   edits made during the request stay unsaved; a second save while pending does nothing.
 * - legacy `@save` only: emitted at once; the page counts as sent (not dirty, "Sent"), and
 *   nothing stored is deleted, since the editor never learns whether the server has it.
 *
 * The Editor is MOUNTED with a page key, so the draft really lives in localStorage. Both lines.
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { ref } from 'vue';
import Editor from '../../../views/Editor.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { PB_I18N_KEY } from '../../../composables/usePageBuilderI18n';
import { readDraft, readHistory, writeDraft, HISTORY_SCHEMA_VERSION } from '../../../composables/useHistoryStorage';
import '../../../elements';
import '../../../sections';

const section = (identifier: string) => ({
  identifier: 'section',
  props: {},
  data: {},
  items: [{ identifier: 'column', props: { size: 12 }, data: {}, items: [{ identifier, props: {}, data: {} }] }]
});

const PAGE = [section('text')];
const EDITED = [section('text'), section('text')];
const EDITED_AGAIN = [section('text'), section('text'), section('text')];
const KEY = 'page:7';

const EDITOR_STUBS = [
  'pb-toolbar',
  'pb-options-modal',
  'pb-insert-modal',
  'pb-element-sidebar',
  'pb-element-code-modal',
  'pb-element-infobar',
  'pb-element',
  'pb-canvas-frame',
  'pb-section-divider',
  'pb-layers-panel',
  'pb-status-bar',
  'pb-element-context-menu',
  'pb-history-recovery-modal',
  'pb-save-confirm-modal',
  'pb-keyboard-shortcuts-modal',
  'pb-export-modal',
  'pb-contrast-report-modal',
  'pb-focus-order-modal',
  'pb-import-modal',
  'pb-command-palette',
  'pb-draggable'
];

const t = (key: string) => key;

function mountEditor(props: Record<string, unknown> = {}, pageUid: () => string = () => KEY) {
  return mount(
    Editor as any,
    {
      propsData: { schema: PAGE, settings: { title: 'Test page' }, ...props },
      mocks: { $t: t },
      provide: { [PB_I18N_KEY as any]: t, 'pb-page-uid': pageUid },
      global: { stubs: EDITOR_STUBS }
    } as any
  );
}

const flush = async (w: any) => {
  await w.vm.$nextTick();
  await w.vm.$nextTick();
};

/** Open the page, then make one edit: there is a draft in localStorage and the page is dirty. */
async function openAndEdit(props: Record<string, unknown> = {}) {
  const w = mountEditor(props);

  await flush(w);

  const store = usePageBuilderStore();

  (w.vm as any).builder.parse(EDITED);
  store.commitHistory('structural');

  return { w, vm: w.vm as any, store };
}

function deferred() {
  let resolve!: (v?: unknown) => void;
  let reject!: (e?: unknown) => void;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
});

describe('save with a saveHandler', () => {
  test('while the request runs: saving, still dirty, the draft is still there, no legacy save event', async () => {
    const request = deferred();
    const saveHandler = vi.fn(() => request.promise);
    const { w, vm, store } = await openAndEdit({ saveHandler });

    expect(store.isDirty).toBe(true);
    expect(readDraft(KEY)).not.toBeNull();

    vm.onSave();

    expect(saveHandler).toHaveBeenCalledTimes(1);
    expect(saveHandler.mock.calls[0][0]).toMatchObject({ schema: expect.any(Array), settings: expect.any(Object) });
    expect(store.saveState).toBe('saving');
    expect(store.isDirty).toBe(true);
    expect(readDraft(KEY)).not.toBeNull();
    expect(w.emitted('save')).toBeUndefined();

    // Leaving now warns: the save is not confirmed.
    const unload = { preventDefault: vi.fn(), returnValue: undefined as unknown };

    vm.beforeUnloadRef.fn(unload);
    expect(unload.preventDefault).toHaveBeenCalled();
  });

  test('resolve: saved, the draft and stored history are gone, the undo history is kept, saved is emitted', async () => {
    const request = deferred();
    const { w, vm, store } = await openAndEdit({ saveHandler: () => request.promise });
    const entries = store.history.entries.length;

    const saving = vm.onSave();

    request.resolve({ id: 7 });
    await saving;

    expect(store.saveState).toBe('idle');
    expect(store.isDirty).toBe(false);
    expect(store.saveConfirmed).toBe(true);
    expect(typeof store.lastSavedAt).toBe('number');
    expect(readDraft(KEY)).toBeNull();
    expect(readHistory(KEY)).toBeNull();
    expect(store.history.entries.length).toBe(entries);
    expect(store.canUndo).toBe(true);
    expect(w.emitted('saved')).toHaveLength(1);
    expect(w.emitted('save')).toBeUndefined();
  });

  test('reject: not saved - still dirty, draft and history kept, save-error emitted; a retry can succeed', async () => {
    const failure = new Error('422 slug taken');
    const saveHandler = vi
      .fn()
      .mockImplementationOnce(() => Promise.reject(failure))
      .mockImplementationOnce(() => Promise.resolve());
    const { w, vm, store } = await openAndEdit({ saveHandler });
    const entries = store.history.entries.length;

    await vm.onSave();

    expect(store.saveState).toBe('failed');
    expect(store.saveError).toBe(failure);
    expect(store.isDirty).toBe(true);
    expect(readDraft(KEY)).not.toBeNull();
    expect(readHistory(KEY)).not.toBeNull();
    expect(store.history.entries.length).toBe(entries);
    expect(w.emitted('save-error')).toEqual([[failure]]);
    expect(w.emitted('saved')).toBeUndefined();

    await vm.onSave();

    expect(saveHandler).toHaveBeenCalledTimes(2);
    expect(store.saveState).toBe('idle');
    expect(store.isDirty).toBe(false);
    expect(readDraft(KEY)).toBeNull();
  });
});

describe('save with a saveHandler: failures, concurrent edits, double save', () => {
  test('a handler that throws synchronously is a failed save too', async () => {
    const saveHandler = () => {
      throw new Error('offline');
    };

    const { vm, store } = await openAndEdit({ saveHandler });

    await vm.onSave();

    expect(store.saveState).toBe('failed');
    expect(store.isDirty).toBe(true);
    expect(readDraft(KEY)).not.toBeNull();
  });

  test('edits made during the request stay unsaved after it resolves, and their draft stays', async () => {
    const request = deferred();
    const { vm, store } = await openAndEdit({ saveHandler: () => request.promise });

    const saving = vm.onSave();
    const savedEntry = store.history.currentIndex;

    vm.builder.parse(EDITED_AGAIN);
    store.commitHistory('structural');

    request.resolve();
    await saving;

    expect(store.isDirty).toBe(true);
    expect(store.lastSavedIndex).toBe(savedEntry);
    expect(readDraft(KEY)?.schema).toHaveLength(3);

    // Undo back to what was saved: clean.
    store.undo();
    expect(store.isDirty).toBe(false);
  });

  test('a second save while the first is pending does not call the handler again', async () => {
    const request = deferred();
    const saveHandler = vi.fn(() => request.promise);
    const { vm } = await openAndEdit({ saveHandler });

    const first = vm.onSave();

    await vm.onSave();
    await vm.onSave();
    expect(saveHandler).toHaveBeenCalledTimes(1);

    request.resolve();
    await first;
  });
});

describe('legacy save (only the save event, no saveHandler)', () => {
  test('emits save at once; the page counts as sent (not "saved") and nothing stored is deleted', async () => {
    const { w, vm, store } = await openAndEdit();
    const entries = store.history.entries.length;

    vm.onSave();

    expect(w.emitted('save')).toHaveLength(1);
    // The request may still fail: the local copies stay until the next open decides.
    expect(readDraft(KEY)).not.toBeNull();
    expect(readHistory(KEY)).not.toBeNull();
    expect(store.history.entries.length).toBe(entries);
    expect(store.isDirty).toBe(false);
    expect(store.saveConfirmed).toBe(false);
    expect(store.saveState).toBe('idle');
  });
});

describe('page key that arrives after mount', () => {
  test('the store binds to it, and stored unsaved work for that page is offered', async () => {
    const key = ref('');

    writeDraft('page:9', { schemaVersion: HISTORY_SCHEMA_VERSION, ts: Date.now(), schema: EDITED });

    const w = mountEditor({}, () => key.value);

    await flush(w);

    const store = usePageBuilderStore();

    expect(store.pageUid).toBeNull();
    expect((w.vm as any).recoveryModal.visible).toBe(false);

    key.value = 'page:9';
    await flush(w);
    await flush(w);

    expect(store.pageUid).toBe('page:9');
    expect((w.vm as any).recoveryModal).toMatchObject({ visible: true, type: 'draft' });
  });

  test('edits made before the key arrived are stored under it', async () => {
    const key = ref('');
    const w = mountEditor({}, () => key.value);

    await flush(w);

    const store = usePageBuilderStore();

    (w.vm as any).builder.parse(EDITED);
    store.commitHistory('structural');
    expect(readDraft('page:9')).toBeNull();

    key.value = 'page:9';
    await flush(w);

    expect(readDraft('page:9')?.schema).toHaveLength(2);
    expect(readHistory('page:9')?.entries).toHaveLength(2);
  });
});
