// @vitest-environment jsdom
/**
 * The `autosave` prop (docs/page-builder/events.md, "Autosave"): the editor calls the host on its
 * own while there is unsaved work, on the same state machine as a save by hand.
 *
 * - it fires after the author stops changing the page (`onIdleMs`) and at least every `intervalMs`
 *   while dirty, and never when there is nothing unsaved;
 * - never alongside a running save (either way round) and never two at once;
 * - resolve = saved (the entry taken at the start; the draft goes), reject = "Not saved", retried;
 * - a page a save by hand would refuse is skipped silently.
 */
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import Editor from '../../../views/Editor.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { PB_I18N_KEY } from '../../../composables/usePageBuilderI18n';
import { readDraft } from '../../../composables/useHistoryStorage';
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
const KEY = 'page:autosave';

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

function deferred() {
  let resolve!: (v?: unknown) => void;
  let reject!: (e?: unknown) => void;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

async function mountEditor(props: Record<string, unknown> = {}) {
  const w = mount(
    Editor as any,
    {
      propsData: { schema: PAGE, settings: { title: 'Test page' }, ...props },
      mocks: { $t: t },
      provide: { [PB_I18N_KEY as any]: t, 'pb-page-uid': () => KEY },
      global: { stubs: EDITOR_STUBS }
    } as any
  );

  await w.vm.$nextTick();
  await w.vm.$nextTick();

  return { w, vm: w.vm as any, store: usePageBuilderStore() };
}

/** One edit: a new history entry, so the page is dirty and the idle timer is armed. */
async function edit(ctx: { w: any; vm: any; store: any }, page: unknown[] = EDITED) {
  ctx.vm.builder.parse(page);
  ctx.store.commitHistory('structural');
  await ctx.w.vm.$nextTick();
}

const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('autosave - when it fires', () => {
  test('shortly after the last change while dirty: the handler gets the payload, the page counts as saved, the draft goes', async () => {
    const handler = vi.fn(() => Promise.resolve());
    const ctx = await mountEditor({ autosave: { handler, onIdleMs: 1000, intervalMs: 0 } });

    await edit(ctx);
    expect(ctx.store.isDirty).toBe(true);
    expect(readDraft(KEY)).not.toBeNull();

    await later(999);
    expect(handler).not.toHaveBeenCalled();

    await later(2);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0]).toMatchObject({ schema: expect.any(Array), settings: expect.any(Object) });
    expect(handler.mock.calls[0][0].schema).toHaveLength(2);
    expect(ctx.store.isDirty).toBe(false);
    expect(ctx.store.saveState).toBe('idle');
    expect(ctx.store.saveConfirmed).toBe(true);
    expect(readDraft(KEY)).toBeNull();
  });

  test('a change before the idle time is up postpones it', async () => {
    const handler = vi.fn(() => Promise.resolve());
    const ctx = await mountEditor({ autosave: { handler, onIdleMs: 1000, intervalMs: 0 } });

    await edit(ctx);
    await later(800);
    await edit(ctx, EDITED_AGAIN);
    await later(800);
    expect(handler).not.toHaveBeenCalled();

    await later(300);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].schema).toHaveLength(3);
  });

  test('every intervalMs while dirty, even with the idle timer off', async () => {
    const handler = vi.fn(() => Promise.resolve());
    const ctx = await mountEditor({ autosave: { handler, onIdleMs: 0, intervalMs: 5000 } });

    await edit(ctx);
    await later(4999);
    expect(handler).not.toHaveBeenCalled();

    await later(2);
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

describe('autosave - when it does not fire', () => {
  test('not when there is nothing unsaved', async () => {
    const handler = vi.fn(() => Promise.resolve());

    await mountEditor({ autosave: { handler, onIdleMs: 500, intervalMs: 1000 } });
    await later(10000);

    expect(handler).not.toHaveBeenCalled();
  });

  test('not again after it saved, until the next change', async () => {
    const handler = vi.fn(() => Promise.resolve());
    const ctx = await mountEditor({ autosave: { handler, onIdleMs: 500, intervalMs: 1000 } });

    await edit(ctx);
    await later(5000);
    expect(handler).toHaveBeenCalledTimes(1);

    await edit(ctx, EDITED_AGAIN);
    await later(5000);
    expect(handler).toHaveBeenCalledTimes(2);
  });

  test('without the prop nothing happens; the saveHandler is the fallback handler', async () => {
    const handler = vi.fn(() => Promise.resolve());
    const none = await mountEditor({ saveHandler: handler });

    await edit(none);
    await later(100000);
    expect(handler).not.toHaveBeenCalled();
    none.w.unmount();

    setActivePinia(createPinia());
    const withFallback = await mountEditor({ saveHandler: handler, autosave: { onIdleMs: 500, intervalMs: 0 } });

    await edit(withFallback);
    await later(600);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test('stops with the editor', async () => {
    const handler = vi.fn(() => Promise.resolve());
    const ctx = await mountEditor({ autosave: { handler, onIdleMs: 500, intervalMs: 1000 } });

    await edit(ctx);
    ctx.w.unmount();
    await later(10000);

    expect(handler).not.toHaveBeenCalled();
  });
});

describe('autosave - the save state machine', () => {
  test('not while a save by hand is running, and the edit it left is saved afterwards', async () => {
    const manual = deferred();
    const saveHandler = vi.fn(() => manual.promise);
    const autosave = vi.fn(() => Promise.resolve());
    const ctx = await mountEditor({ saveHandler, autosave: { handler: autosave, onIdleMs: 500, intervalMs: 1000 } });

    await edit(ctx);
    ctx.vm.onSave();
    expect(ctx.store.saveState).toBe('saving');

    await later(10000);
    expect(autosave).not.toHaveBeenCalled();

    manual.resolve();
    await later(0);
    expect(ctx.store.saveState).toBe('idle');

    await edit(ctx, EDITED_AGAIN);
    await later(1000);
    expect(autosave).toHaveBeenCalledTimes(1);
    expect(saveHandler).toHaveBeenCalledTimes(1);
  });

  test('a save by hand while an autosave runs does nothing', async () => {
    const slow = deferred();
    const autosave = vi.fn(() => slow.promise);
    const saveHandler = vi.fn(() => Promise.resolve());
    const ctx = await mountEditor({ saveHandler, autosave: { handler: autosave, onIdleMs: 500, intervalMs: 0 } });

    await edit(ctx);
    await later(600);
    expect(autosave).toHaveBeenCalledTimes(1);
    expect(ctx.store.saveState).toBe('saving');

    await ctx.vm.onSave();
    expect(saveHandler).not.toHaveBeenCalled();

    slow.resolve();
    await later(0);
    expect(ctx.store.saveState).toBe('idle');
    expect(ctx.store.isDirty).toBe(false);
  });

  test('never two at once: the timers firing while a request runs start nothing', async () => {
    const slow = deferred();
    const autosave = vi.fn(() => slow.promise);
    const ctx = await mountEditor({ autosave: { handler: autosave, onIdleMs: 100, intervalMs: 200 } });

    await edit(ctx);
    await later(5000);
    expect(autosave).toHaveBeenCalledTimes(1);

    slow.resolve();
    await later(0);
    expect(ctx.store.isDirty).toBe(false);
  });

  test('edits made while the request runs stay unsaved and are saved next', async () => {
    const slow = deferred();
    const autosave = vi
      .fn()
      .mockImplementationOnce(() => slow.promise)
      .mockImplementation(() => Promise.resolve());
    const ctx = await mountEditor({ autosave: { handler: autosave, onIdleMs: 500, intervalMs: 0 } });

    await edit(ctx);
    await later(600);
    expect(autosave).toHaveBeenCalledTimes(1);

    await edit(ctx, EDITED_AGAIN);
    slow.resolve();
    await later(0);
    expect(ctx.store.isDirty).toBe(true);

    await later(600);
    expect(autosave).toHaveBeenCalledTimes(2);
    expect(autosave.mock.calls[1][0].schema).toHaveLength(3);
    expect(ctx.store.isDirty).toBe(false);
  });
});

describe('autosave - failure and what it never does', () => {
  test('a rejected handler: not saved, the draft stays, the interval retries', async () => {
    const handler = vi
      .fn()
      .mockImplementationOnce(() => Promise.reject(new Error('offline')))
      .mockImplementation(() => Promise.resolve());
    const ctx = await mountEditor({ autosave: { handler, onIdleMs: 500, intervalMs: 3000 } });

    await edit(ctx);
    await later(600);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(ctx.store.saveState).toBe('failed');
    expect(ctx.store.isDirty).toBe(true);
    expect(readDraft(KEY)).not.toBeNull();

    await later(3000);
    expect(handler).toHaveBeenCalledTimes(2);
    expect(ctx.store.saveState).toBe('idle');
    expect(ctx.store.isDirty).toBe(false);
  });

  test('a page a save by hand would refuse is skipped without a notice, an event or a modal', async () => {
    const handler = vi.fn(() => Promise.resolve());
    const ctx = await mountEditor({
      settings: { title: 'Test page' },
      requiredSettings: ['slug'],
      autosave: { handler, onIdleMs: 500, intervalMs: 0 }
    });

    await edit(ctx);
    await later(5000);

    expect(handler).not.toHaveBeenCalled();
    expect(ctx.vm.saveNotice).toBe('');
    expect(ctx.w.emitted('save-validation-error')).toBeUndefined();
    expect(ctx.store.isDirty).toBe(true);
  });

  test("does not emit saved / save-error (those are the author's saves)", async () => {
    const ok = await mountEditor({ autosave: { handler: () => Promise.resolve(), onIdleMs: 500, intervalMs: 0 } });

    await edit(ok);
    await later(600);

    expect(ok.store.isDirty).toBe(false);
    expect(ok.w.emitted('saved')).toBeUndefined();
    expect(ok.w.emitted('save')).toBeUndefined();
  });

  test('with no handler anywhere the legacy contract applies: save is emitted and the page is "sent"', async () => {
    const ctx = await mountEditor({ autosave: { onIdleMs: 500, intervalMs: 0 } });

    await edit(ctx);
    await later(600);

    expect(ctx.w.emitted('save')).toHaveLength(1);
    expect(ctx.store.isDirty).toBe(false);
    expect(ctx.store.saveConfirmed).toBe(false);
    expect(readDraft(KEY)).not.toBeNull();
  });
});
