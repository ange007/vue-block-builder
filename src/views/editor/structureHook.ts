// The debounced `update:structure` emit and the store hook that drives it.
// `ctx` is the Editor component instance (it holds `structureEmitTimer`).

/**
 * Debounced `update:structure` emit, carrying the CURRENT `builder.toArray()` at fire
 * time (not the commit-time value). Every structural commit routes through the store's
 * `commitHistory`, which this editor wraps (`installStructureEmitHook`); each commit
 * restarts the window, so a burst of edits emits exactly once, with the final structure.
 */
export function scheduleStructureEmit(ctx: any, delayMs: number): void {
  if (ctx.structureEmitTimer) {
    clearTimeout(ctx.structureEmitTimer);
  }

  ctx.structureEmitTimer = setTimeout(() => {
    ctx.structureEmitTimer = null;
    ctx.$emit('update:structure', ctx.builder.toArray());
  }, delayMs);
}

/**
 * Wraps the store's `commitHistory` so every structural commit (add/remove, clipboard, layers, insert modals,
 * import; not undo/redo/jumpToHistory/initHistory) schedules the debounced `update:structure` emit. The original
 * is kept on the store so `restoreStructureEmitHook` (unmount) hands it back: a wrapped store outliving the
 * editor would otherwise hold this instance. Idempotent (HMR must not double-wrap); `'data'` commits are ignored.
 */
export function installStructureEmitHook(ctx: any): void {
  const store = ctx.pageBuilderStore as any;

  if (!store || typeof store.commitHistory !== 'function' || store._pbStructureHook) {
    return;
  }

  store._pbStructureOriginalCommitHistory = store.commitHistory;

  store.commitHistory = (reason: 'structural' | 'data') => {
    const result = store._pbStructureOriginalCommitHistory.apply(store, [reason]);

    if (reason === 'structural') {
      ctx._scheduleStructureEmit();
    }

    return result;
  };

  store._pbStructureHook = true;
}

/**
 * Unmount counterpart of `installStructureEmitHook`: restore the original
 * `commitHistory` and drop the hook markers. No-op (guarded) when the store holds a
 * hook installed by some other component — that hook belongs to the still-mounted
 * editor and must not be torn out from under it.
 */
export function restoreStructureEmitHook(ctx: any): void {
  const store = ctx.pageBuilderStore as any;

  if (!store || !store._pbStructureHook || typeof store._pbStructureOriginalCommitHistory !== 'function') {
    return;
  }

  store.commitHistory = store._pbStructureOriginalCommitHistory;
  store._pbStructureOriginalCommitHistory = null;
  store._pbStructureHook = false;
}
