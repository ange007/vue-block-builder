// @vitest-environment jsdom
/**
 * The `draft-storage` prop (docs/page-builder/events.md, "Storage"): the editor keeps its undo
 * history and crash-recovery draft in the storage the host gives it - any object with get / set /
 * remove / keys, sync or async - and in `localStorage` only when it gives none.
 */
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import Editor from '../../../views/Editor.vue';
import PageBuilder from '../../../Index.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { PB_I18N_KEY } from '../../../composables/usePageBuilderI18n';
import { createMemoryDraftStorage, type DraftStorage } from '../../../core/draftStorage';
import { HISTORY_SCHEMA_VERSION } from '../../../composables/useHistoryStorage';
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
const KEY = 'page:storage';
const HIST = `pb-history:${KEY}`;
const DRAFT = `pb-draft:${KEY}`;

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

async function edit(ctx: { w: any; vm: any; store: any }) {
  ctx.vm.builder.parse(EDITED);
  ctx.store.commitHistory('structural');
  await ctx.w.vm.$nextTick();
}

const draftJson = (schema: unknown) =>
  JSON.stringify({ schemaVersion: HISTORY_SCHEMA_VERSION, ts: Date.now(), schema });

/** Async adapter: every call settles a few ms later. */
function asyncStorage(initial: Record<string, string> = {}): DraftStorage & { map: Map<string, string> } {
  const map = new Map(Object.entries(initial));
  const later = <T>(fn: () => T): Promise<T> => new Promise(resolve => setTimeout(() => resolve(fn()), 5));

  return {
    map,
    get: k => later(() => map.get(k) ?? null),
    set: (k, v) => later(() => void map.set(k, v)),
    remove: k => later(() => void map.delete(k)),
    keys: () => later(() => [...map.keys()])
  };
}

const quota = () => Object.assign(new Error('full'), { name: 'QuotaExceededError' });

beforeEach(() => {
  setActivePinia(createPinia());
  // Any use of localStorage fails the test: with a draft storage given it must stay untouched.
  const trap = () => {
    throw new Error('localStorage must not be touched');
  };

  vi.stubGlobal('localStorage', { getItem: trap, setItem: trap, removeItem: trap, length: 0, key: trap, clear: trap });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a synchronous draft storage', () => {
  test('history and draft are written to it, never to localStorage, and a save deletes them', async () => {
    const storage = createMemoryDraftStorage();
    const ctx = await mountEditor({ draftStorage: storage, saveHandler: () => Promise.resolve() });

    await edit(ctx);
    expect(JSON.parse(storage.get(HIST) as string).entries).toHaveLength(2);
    expect(JSON.parse(storage.get(DRAFT) as string).schema).toHaveLength(2);

    await ctx.vm.onSave();
    expect(storage.get(HIST)).toBeNull();
    expect(storage.get(DRAFT)).toBeNull();
  });

  test('a stored draft is offered for recovery when the page opens, and "restore" applies it', async () => {
    const storage = createMemoryDraftStorage();

    storage.set(DRAFT, draftJson(EDITED));

    const ctx = await mountEditor({ draftStorage: storage });

    expect(ctx.vm.recoveryModal).toMatchObject({ visible: true, type: 'draft' });

    ctx.vm._onRecoveryConfirm();
    expect(ctx.vm.builder.toArray()).toHaveLength(2);
    expect(storage.get(DRAFT)).toBeNull();
  });

  test('declining the recovery deletes what was stored', async () => {
    const storage = createMemoryDraftStorage();

    storage.set(DRAFT, draftJson(EDITED));

    const ctx = await mountEditor({ draftStorage: storage });

    ctx.vm._onRecoveryDismiss();
    expect(storage.get(DRAFT)).toBeNull();
  });

  test("opening the page cleans other pages' stale leftovers out of the storage (keys())", async () => {
    const storage = createMemoryDraftStorage();

    storage.set('pb-draft:page:old', JSON.stringify({ schemaVersion: 1, ts: 1, schema: {} }));

    await mountEditor({ draftStorage: storage });
    expect(storage.get('pb-draft:page:old')).toBeNull();
  });

  test('<page-builder> passes the prop on to the editor', async () => {
    const storage = createMemoryDraftStorage();

    storage.set(DRAFT, draftJson(EDITED));

    const w = mount(
      PageBuilder as any,
      {
        propsData: { mode: 'edit', schema: PAGE, settings: { title: 'T' }, pageKey: 'storage', draftStorage: storage },
        mocks: { $t: t },
        global: { stubs: EDITOR_STUBS }
      } as any
    );

    await w.vm.$nextTick();
    await w.vm.$nextTick();

    expect((w.findComponent(Editor as any).vm as any).recoveryModal).toMatchObject({ visible: true, type: 'draft' });
  });
});

describe('an asynchronous draft storage', () => {
  test('the recovery is offered once the storage has answered', async () => {
    const storage = asyncStorage({ [DRAFT]: draftJson(EDITED) });
    const ctx = await mountEditor({ draftStorage: storage });

    expect(ctx.vm.recoveryModal.visible).toBe(false);

    await vi.waitFor(() => expect(ctx.vm.recoveryModal).toMatchObject({ visible: true, type: 'draft' }));
    expect(ctx.store.history.entries).toHaveLength(1);
  });

  test('writes land in the storage in order, and a confirmed save deletes them', async () => {
    const storage = asyncStorage();
    const ctx = await mountEditor({ draftStorage: storage, saveHandler: () => Promise.resolve() });

    await vi.waitFor(() => expect(ctx.store.history.entries).toHaveLength(1));
    await edit(ctx);
    await vi.waitFor(() => expect(JSON.parse(storage.map.get(HIST) as string).entries).toHaveLength(2));
    await vi.waitFor(() => expect(storage.map.has(DRAFT)).toBe(true));

    await ctx.vm.onSave();
    await vi.waitFor(() => {
      expect(storage.map.has(HIST)).toBe(false);
      expect(storage.map.has(DRAFT)).toBe(false);
    });
  });

  test('no draft is offered when nothing is stored, and the history starts from the page', async () => {
    const ctx = await mountEditor({ draftStorage: asyncStorage() });

    await vi.waitFor(() => expect(ctx.store.history.entries).toHaveLength(1));
    expect(ctx.vm.recoveryModal.visible).toBe(false);
  });
});

describe('a storage that is full', () => {
  test('the editor keeps working: history and draft stay in memory, one warning, undo and the draft read-back work', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const inner = createMemoryDraftStorage();
    const full: DraftStorage = {
      ...inner,
      set: () => {
        throw quota();
      }
    };
    const ctx = await mountEditor({ draftStorage: full });

    await edit(ctx);
    ctx.store.builderRef.parse([section('text'), section('text'), section('text')]);
    ctx.store.commitHistory('structural');

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('kept in memory');
    expect(inner.size).toBe(0);
    expect(ctx.store.isHistoryEnabled).toBe(true);
    expect(ctx.store.draftStorage.usingMemory).toBe(true);

    ctx.store.undo();
    expect(ctx.vm.builder.toArray()).toHaveLength(2);
    expect(ctx.store.restoreFromDraft()).toMatchObject({ restored: true });
  });
});

describe('without the prop', () => {
  test('localStorage is the storage', async () => {
    const data = new Map<string, string>();

    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
      get length() {
        return data.size;
      },
      key: (i: number) => [...data.keys()][i] ?? null
    });

    const ctx = await mountEditor();

    await edit(ctx);
    expect(data.has(HIST)).toBe(true);
    expect(data.has(DRAFT)).toBe(true);
  });
});
