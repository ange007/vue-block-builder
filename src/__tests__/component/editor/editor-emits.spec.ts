// @vitest-environment jsdom
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import Editor from '../../../views/Editor.vue';

/**
 * The documented <pb-editor> event contract (README.md / docs/page-builder/events.md): `save`
 * (explicit Save) and `update:structure` (debounced after every structural history commit,
 * carrying `builder.toArray()`) are declared and actually fired by Editor.vue.
 *
 * Every structural commit routes through the store method the editor wraps
 * (`_installStructureEmitHook`); each commit restarts a 300ms window (`_scheduleStructureEmit`),
 * so a burst of edits emits exactly once, carrying the CURRENT `builder.toArray()` at fire time.
 * On unmount the editor hands the method back (`_restoreStructureEmitHook`) and drops the pending
 * timer so an outliving store keeps no reference to the dead instance.
 *
 * The tests drive `Editor.methods.*` directly with a hand-built `this` context, the same pattern
 * as `history-recovery-open.spec.ts`: mounting the full SFC pulls in ~8 heavy children and the
 * whole `vue-edit-form-inputs` graph, none of which touch the behaviour under test.
 */

// Must match STRUCTURE_EMIT_DEBOUNCE_MS in src/views/Editor.vue.
const DEBOUNCE_MS = 300;

/** The constant structure the stub builder hands out in the save test. */
const STRUCTURE = [{ id: 1 }];

/** A store double: a real `commitHistory` plus the fields the structure-emit hook reads/writes. */
function makeHookStore() {
  const commitHistory = (reason: 'structural' | 'data') => reason;
  const store: {
    commitHistory: (reason: string) => any;
    _pbStructureHook?: boolean;
    _pbStructureOriginalCommitHistory?: ((reason: string) => any) | null;
  } = { commitHistory };

  return { store, original: commitHistory };
}

/** The store surface `onSave` touches on the happy path (profile snapshot + the save marker). */
function makeSaveStore() {
  return {
    saveState: 'idle',
    beginSave: vi.fn(() => 7),
    markSent: vi.fn(),
    markSaved: vi.fn(),
    markSaveFailed: vi.fn(),
    profilePalettes: {},
    profiles: [],
    activeProfileId: null
  };
}

/** A builder stub whose `toArray()` returns a fresh copy of the CURRENT items at call time. */
function makeBuilder(initial: any[]) {
  const state = { items: JSON.parse(JSON.stringify(initial)) };

  return {
    state,
    builder: { toArray: () => JSON.parse(JSON.stringify(state.items)) }
  };
}

/** A component context the Editor's methods run against. */
function makeEditor(store: any, builder: any) {
  const ctx: any = {
    builder,
    pageBuilderStore: store,
    structureEmitTimer: null,
    $emit: vi.fn()
  };

  ctx._scheduleStructureEmit = (Editor as any).methods._scheduleStructureEmit.bind(ctx);
  ctx._installStructureEmitHook = (Editor as any).methods._installStructureEmitHook.bind(ctx);
  ctx._restoreStructureEmitHook = (Editor as any).methods._restoreStructureEmitHook.bind(ctx);

  return ctx;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Editor.vue declared emits', () => {
  const declared = (Editor as any).emits;
  const list: string[] = Array.isArray(declared) ? declared : Object.keys(declared ?? {});

  test.each(['save', 'update:structure'])('declares %s', name => {
    expect(list).toContain(name);
  });

  test('does not declare the retired do-save name', () => {
    expect(list).not.toContain('do-save');
  });
});

describe('Editor.vue save event', () => {
  test('onSave emits save with schema, settings and seo', () => {
    const { builder } = makeBuilder(STRUCTURE);
    const $emit = vi.fn();
    const pageOptions = { main: { title: 'Home', slug: 'home' }, seo: { title: 'T' } };
    const pageBuilderStore = makeSaveStore();

    const ctx: any = {
      saveNotice: '',
      builder,
      requiredSettings: [],
      pageOptions,
      pageBuilderStore,
      $emit
    };

    (Editor as any).methods.onSave.call(ctx);

    expect($emit).toHaveBeenCalledTimes(1);
    expect($emit).toHaveBeenCalledWith('save', {
      schema: STRUCTURE,
      settings: ctx.pageOptions,
      seo: { title: 'T' }
    });
    // No saveHandler: the save is only "sent" - marked with the token taken before the emit.
    expect(pageBuilderStore.markSent).toHaveBeenCalledWith(7);
    expect(pageBuilderStore.markSaved).not.toHaveBeenCalled();
  });
});

describe('Editor.vue debounced update:structure emit', () => {
  test('a structural commit schedules one debounced emit carrying the current structure', () => {
    const { store } = makeHookStore();
    const { state, builder } = makeBuilder([]);
    const ctx = makeEditor(store, builder);

    ctx._installStructureEmitHook();
    state.items = [{ id: 'hero' }, { id: 'cta' }];
    store.commitHistory('structural');

    // Not emitted inside the window ...
    vi.advanceTimersByTime(DEBOUNCE_MS - 1);
    expect(ctx.$emit).not.toHaveBeenCalled();

    // ... exactly once at its end, carrying the CURRENT builder.toArray() at fire time.
    vi.advanceTimersByTime(1);
    expect(ctx.$emit).toHaveBeenCalledTimes(1);
    expect(ctx.$emit).toHaveBeenCalledWith('update:structure', [{ id: 'hero' }, { id: 'cta' }]);
  });

  test('a burst of structural commits emits exactly once, with the final structure', () => {
    const { store } = makeHookStore();
    const { state, builder } = makeBuilder([]);
    const ctx = makeEditor(store, builder);

    ctx._installStructureEmitHook();

    state.items = [{ id: 'a' }];
    store.commitHistory('structural');
    state.items = [{ id: 'a' }, { id: 'b' }];
    store.commitHistory('structural');
    state.items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    store.commitHistory('structural');

    expect(ctx.$emit).not.toHaveBeenCalled();

    vi.advanceTimersByTime(DEBOUNCE_MS);

    expect(ctx.$emit).toHaveBeenCalledTimes(1);
    expect(ctx.$emit).toHaveBeenCalledWith('update:structure', [{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
  });

  test('data-only commits never schedule a structure emit', () => {
    const { store } = makeHookStore();
    const { builder } = makeBuilder([{ id: 'a' }]);
    const ctx = makeEditor(store, builder);

    ctx._installStructureEmitHook();
    store.commitHistory('data');
    vi.advanceTimersByTime(DEBOUNCE_MS);

    expect(ctx.$emit).not.toHaveBeenCalled();
    expect(ctx.structureEmitTimer).toBeNull();
  });

  test('installing twice (HMR) does not double-wrap commitHistory', () => {
    const { store, original } = makeHookStore();
    const { builder } = makeBuilder([{ id: 'a' }]);
    const ctx = makeEditor(store, builder);

    ctx._installStructureEmitHook();
    const onceWrapped = store.commitHistory;

    ctx._installStructureEmitHook();

    expect(store.commitHistory).toBe(onceWrapped);
    expect(store._pbStructureOriginalCommitHistory).toBe(original);
    expect(store._pbStructureHook).toBe(true);
  });

  test('restoring the hook (unmount) gives commitHistory back and drops the pending emit', () => {
    const { store, original } = makeHookStore();
    const { state, builder } = makeBuilder([]);
    const ctx = makeEditor(store, builder);

    ctx._installStructureEmitHook();
    state.items = [{ id: 'a' }, { id: 'b' }];
    store.commitHistory('structural'); // schedules a pending emit
    expect(ctx.structureEmitTimer).not.toBeNull();

    // The onBeforeUnmount cleanup runs exactly these two steps:
    ctx._restoreStructureEmitHook(); // 1. hand commitHistory back to the store
    if (ctx.structureEmitTimer) {
      // 2. drop the pending emit
      clearTimeout(ctx.structureEmitTimer);
      ctx.structureEmitTimer = null;
    }

    expect(store.commitHistory).toBe(original);
    expect(store._pbStructureHook).toBe(false);
    expect(store._pbStructureOriginalCommitHistory).toBeNull();
    expect(ctx.structureEmitTimer).toBeNull();

    // No emit now, and none later even if the clock keeps moving.
    expect(ctx.$emit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(DEBOUNCE_MS * 2);
    expect(ctx.$emit).not.toHaveBeenCalled();
  });

  test('restore is a guarded no-op on a store that never had the hook installed', () => {
    const { store, original } = makeHookStore();
    const { builder } = makeBuilder([{ id: 'a' }]);
    const ctx = makeEditor(store, builder);

    expect(() => ctx._restoreStructureEmitHook()).not.toThrow();
    expect(store.commitHistory).toBe(original);
    expect(store._pbStructureHook).toBeUndefined();
  });
});
