// History and draft recovery for the editor. Every function takes the Editor
// component instance (`ctx`) explicitly; it holds `recoveryModal`, the store
// and `_formatTimeAgo`.
import {
  readDraft,
  readHistory,
  clearHistory,
  clearDraft,
  gcHistoryStorage
} from '../../composables/useHistoryStorage';
import { decideRecovery, toMillis } from '../../composables/historyRecovery';
import { runMaybeAsync, serialStorageIo } from '../../core/draftStorage';

/** The editor's draft storage (the host's `draft-storage`); undefined = localStorage, the default. */
const storageOf = (ctx: any): any => ctx.pageBuilderStore?.draftStorage ?? undefined;

/** Stored history is offered when it is the unsaved work to recover; returns true when the history modal opened. */
function offerStoredHistory(ctx: any, decision: any, storedHistory: any): boolean {
  if (!(decision.offer === 'history' && storedHistory)) {
    return false;
  }

  const entry = storedHistory.entries[storedHistory.currentIndex];
  const ago = entry ? ctx._formatTimeAgo(entry.ts) : '?';
  const n = storedHistory.entries.length;

  ctx._pendingHistory = storedHistory;
  ctx.recoveryModal = { visible: true, type: 'history', ago, n };

  return true;
}

/**
 * Open the page's history: offer what is stored for recovery, or start the history from the page as
 * loaded. With the default (or any synchronous) draft storage this finishes before it returns; with
 * an async one it finishes later, and nothing is offered or started if the page key changed meanwhile.
 */
export function initHistoryAndDraft(ctx: any): void {
  const store = ctx.pageBuilderStore as any;
  const uid = store.pageUid;

  // "Last saved" starts at the server copy's own time when the host gives it, else unknown.
  store.lastSavedAt = toMillis(ctx.serverUpdatedAtFn ? ctx.serverUpdatedAtFn() : null);

  if (!uid) {
    store.initHistory();

    return;
  }

  const storage = storageOf(ctx);

  runMaybeAsync(function* () {
    // Bounded storage: legacy random-uid keys and other pages' old leftovers go first.
    yield serialStorageIo(() => gcHistoryStorage(uid, undefined, storage));

    const storedHistory = (yield serialStorageIo(() => readHistory(uid, storage))) as any;
    const storedDraft = (yield serialStorageIo(() => readDraft(uid, storage))) as any;

    if (store.pageUid !== uid) {
      return;
    }

    // What is stored is offered only if it is unsaved work: different from the page the
    // host just loaded, and newer than the server copy when the host says when that was
    // saved. The rest is deleted. (Nothing is ever applied without the user's choice.)
    const decision = decideRecovery({
      history: storedHistory,
      draft: storedDraft,
      current: store.builderRef?.toArray?.() ?? [],
      serverUpdatedAt: ctx.serverUpdatedAtFn ? ctx.serverUpdatedAtFn() : null
    });

    if (decision.discard.includes('history')) {
      yield serialStorageIo(() => clearHistory(uid, storage));
    }

    if (decision.discard.includes('draft')) {
      yield serialStorageIo(() => clearDraft(uid, storage));
    }

    if (offerStoredHistory(ctx, decision, storedHistory)) {
      return;
    }

    store.initHistory();

    if (decision.offer === 'draft' && storedDraft) {
      ctx.recoveryModal = { visible: true, type: 'draft', ago: ctx._formatTimeAgo(storedDraft.ts), n: 0 };
    }
  });
}

/**
 * The host's page key changed after mount: a host that mounts the editor before its page has
 * loaded only knows the key then. The store is re-bound to it (history and draft are stored from
 * now on). An untouched history (only the page as loaded) is started over from the page now in
 * the editor, and what is stored under the key is offered for recovery as on a normal open;
 * history with edits in it is kept and written under the new key (e.g. a new page that got its
 * id from its first save). Before the history exists, the first init reads the new key itself.
 */
export function rebindPageUid(ctx: any, uid: string): void {
  const store = ctx.pageBuilderStore as any;

  store.bindBuilder(store.builderRef, uid || null);

  if (!uid || store.history.entries.length === 0) {
    return;
  }

  if (store.history.entries.length === 1 && !store.isDirty) {
    // After the current render: the host's new schema prop is parsed into the builder first.
    ctx.$nextTick(() => initHistoryAndDraft(ctx));

    return;
  }

  store._persistHistory();
  store._writeDraft(store.history.entries[store.history.currentIndex]?.schema);
}

/** Watch the injected page key (Index.vue's `page-key`) for the editor's lifetime. */
export function watchPageUid(ctx: any): void {
  if (typeof ctx.pageUidFn !== 'function' || typeof ctx.$watch !== 'function') {
    return;
  }

  ctx.$watch(
    () => ctx.pageUidFn() || '',
    (uid: string, previous: string) => {
      if (uid !== previous) {
        rebindPageUid(ctx, uid);
      }
    }
  );
}

export function checkDraft(ctx: any): void | Promise<void> {
  const uid = (ctx.pageBuilderStore as any).pageUid;

  if (!uid) {
    return;
  }

  const storage = storageOf(ctx);

  return runMaybeAsync(function* () {
    const draft = (yield serialStorageIo(() => readDraft(uid, storage))) as any;

    if (draft) {
      const ago = ctx._formatTimeAgo(draft.ts);

      ctx.recoveryModal = { visible: true, type: 'draft', ago, n: 0 };
    }
  }) as void | Promise<void>;
}

export function confirmRecovery(ctx: any): void {
  const type = ctx.recoveryModal.type;

  ctx.recoveryModal.visible = false;
  if (type === 'history') {
    ctx.pageBuilderStore.restoreFullHistory(ctx._pendingHistory);
  } else if (type === 'draft') {
    ctx.pageBuilderStore.restoreFromDraft();
  }

  ctx._pendingHistory = null;
}

export function dismissRecovery(ctx: any): void {
  const type = ctx.recoveryModal.type;

  ctx.recoveryModal.visible = false;
  if (type === 'history') {
    const uid = (ctx.pageBuilderStore as any).pageUid;
    const storage = storageOf(ctx);

    runMaybeAsync(function* () {
      yield serialStorageIo(() => clearHistory(uid, storage));
      yield serialStorageIo(() => clearDraft(uid, storage));
      ctx.pageBuilderStore.initHistory();
      ctx._checkDraft();
    });
  } else if (type === 'draft') {
    ctx.pageBuilderStore.discardDraft();
  }

  ctx._pendingHistory = null;
}
