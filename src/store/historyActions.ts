import { markRaw } from 'vue';
import * as _ from 'lodash-es';
import { createGuardedDraftStorage, serialStorageIo, isThenable, type DraftStorage } from '../core/draftStorage';
import {
  readHistory,
  writeHistory,
  clearHistory,
  readDraft,
  writeDraft,
  clearDraft,
  trimHistorySnapshot,
  HISTORY_SCHEMA_VERSION,
  type HistorySnapshot,
  type DraftSnapshot
} from '../composables/useHistoryStorage';
import {
  applyCurrentEntry as applyCurrentEntryHist,
  currentSeq,
  fromSnapshot,
  initHistory as initHistoryHist,
  markSaved as markSavedHist,
  normalizeCap,
  push as pushHistoryHist,
  redo as redoHist,
  undo as undoHist
} from './history';

/** Auto-clear handle for the deletion undo notice, kept out of Pinia state so the notice carries no `timer` property. */
let noticeTimer: ReturnType<typeof setTimeout> | null = null;
let _debouncedCommit: ReturnType<typeof _.debounce> | null = null;

export const historyActions = {
  /**
   * The storage of the history and the draft: the host's `draft-storage` (any DraftStorage, sync
   * or async) behind a guard that keeps what the storage refuses in memory and warns once;
   * null/undefined = `window.localStorage`, the default.
   */
  setDraftStorage(storage: DraftStorage | null | undefined): void {
    this.draftStorage = storage ? markRaw(createGuardedDraftStorage(storage)) : null;
  },

  /**
   * `pageUid` is the localStorage key of THIS page's history/draft - the host's stable page
   * identity (Index.vue builds it from its `page-key`). Null/'' = the host gave none: undo and
   * redo work in memory, nothing is read from or written to localStorage.
   */
  bindBuilder(builder: any, pageUid: string | null): void {
    this.builderRef = markRaw(builder);
    this.pageUid = pageUid || null;
  },

  initHistory(): void {
    if (!this.builderRef) {
      return;
    }

    _debouncedCommit = null;
    const initialSchema = this.builderRef.toArray();

    // Not written to localStorage: nothing is recoverable yet, so a stored history always means unsaved work.
    this.history = initHistoryHist(initialSchema);

    if (this.saveState !== 'saving') {
      this.saveState = 'idle';
      this.saveError = null;
      this.saveConfirmed = true;
    }
  },
  /** Most entries the undo history keeps (`history-limit` prop); applies from the next commit. */
  setHistoryLimit(limit: unknown): void {
    this.historyLimit = normalizeCap(limit);
  },
  commitHistory(_reason: 'structural' | 'data'): void {
    if (!this.builderRef) {
      return;
    }

    // The cap applies here, with or without a page key: memory is bounded in every session.
    this.history = pushHistoryHist(this.history, this.builderRef, Date.now(), this.historyLimit);
    this._persistHistory();
    this._writeDraft(this.history.entries[this.history.currentIndex].schema);
  },
  undo(): void {
    if (!this.canUndo || !this.builderRef) {
      return;
    }

    this.history = undoHist(this.history, this.builderRef);
    this._applyCurrentEntry();
    this._persistHistory();
    this.dismissNotice();
  },
  showNotice(payload: { message: string; undoAction?: () => void; duration?: number }): void {
    if (noticeTimer) {
      clearTimeout(noticeTimer);
      noticeTimer = null;
    }

    const duration = payload.duration ?? 6000;

    noticeTimer = setTimeout(() => {
      if (this.notice) {
        this.notice = null;
        noticeTimer = null;
      }
    }, duration);

    this.notice = {
      message: payload.message,
      undoAction: payload.undoAction
    };
  },

  dismissNotice(): void {
    if (noticeTimer) {
      clearTimeout(noticeTimer);
      noticeTimer = null;
    }

    this.notice = null;
  },

  redo(): void {
    if (!this.canRedo || !this.builderRef) {
      return;
    }

    this.history = redoHist(this.history, this.builderRef);
    this._applyCurrentEntry();
    this._persistHistory();
  },
  jumpToHistory(index: number): void {
    if (!this.builderRef || this.history.entries.length === 0) {
      return;
    }

    const clamped = Math.max(0, Math.min(index, this.history.entries.length - 1));

    this.history = { ...this.history, currentIndex: clamped };
    this._applyCurrentEntry();
    this._persistHistory();
  },
  _applyCurrentEntry(): void {
    applyCurrentEntryHist(this.history, this.builderRef);
    this._revalidateSelectedElements();
  },

  _persistHistory(): void {
    if (!this.pageUid || !this.isHistoryEnabled) {
      return;
    }

    // The count cap already holds (commitHistory); this trims for the byte cap. Only
    // entries/currentIndex are taken over: the saved marker is an entry id and survives.
    const trimmed = trimHistorySnapshot(this.history, this.historyLimit);

    if (trimmed.entries.length !== this.history.entries.length || trimmed.currentIndex !== this.history.currentIndex) {
      this.history = { ...this.history, entries: trimmed.entries, currentIndex: trimmed.currentIndex };
    }

    const uid = this.pageUid;
    const storage = this.draftStorage ?? undefined;
    const done = (ok: boolean): void => {
      if (!ok) {
        this.isHistoryEnabled = false;
      }
    };

    const written = serialStorageIo(() => writeHistory(uid, trimmed, this.historyLimit, storage));

    if (isThenable(written)) {
      // An async storage: the write settles later, the in-memory state is not re-synced.
      (written as Promise<boolean>).then(done);

      return;
    }

    done(written as boolean);

    if (written) {
      // Sync in-memory state with whatever writeHistory actually persisted
      // (may have half-trimmed under quota pressure)
      const persisted = readHistory(uid, storage) as HistorySnapshot | null;

      if (
        persisted &&
        (persisted.entries.length !== this.history.entries.length ||
          persisted.currentIndex !== this.history.currentIndex)
      ) {
        this.history = { ...this.history, entries: persisted.entries, currentIndex: persisted.currentIndex };
      }
    }
  },

  _writeDraft(schema: any): void {
    if (!this.pageUid || !this.isHistoryEnabled) {
      return;
    }

    const uid = this.pageUid;
    const storage = this.draftStorage ?? undefined;
    const draft = { schemaVersion: HISTORY_SCHEMA_VERSION, ts: Date.now(), schema };

    serialStorageIo(() => writeDraft(uid, draft, storage));
  },

  /**
   * A save starts: the history gets the tree as it is being saved (a pending debounced
   * commit is flushed, an uncommitted change committed), and the returned token is that
   * entry's id. Edits made while the request runs become later entries, so they stay dirty.
   */
  beginSave(): number | null {
    this.flushHistoryDebounce();
    this.commitHistory('data');
    this.saveState = 'saving';
    this.saveError = null;

    return currentSeq(this.history);
  },

  /**
   * The host confirmed the save started with `token`. The entry `token` becomes the saved
   * one; the stored history/draft are deleted only if that entry is still the current one
   * (otherwise they hold the edits made since, which are not saved).
   */
  markSaved(token: number | null, at: number = Date.now()): void {
    this.history = markSavedHist(this.history, token ?? null);
    this.saveState = 'idle';
    this.saveError = null;
    this.saveConfirmed = true;
    this.lastSavedAt = at;

    if (this.pageUid && token !== null && currentSeq(this.history) === token) {
      const uid = this.pageUid;
      const storage = this.draftStorage ?? undefined;

      serialStorageIo(() => clearHistory(uid, storage));
      serialStorageIo(() => clearDraft(uid, storage));
    }
  },

  /** The host's save failed: the marker stays, the stored draft and history stay. */
  markSaveFailed(error: unknown): void {
    this.saveState = 'failed';
    this.saveError = error ?? null;
  },

  /**
   * Legacy `@save` (no `saveHandler`): the page was handed to the host, which never says
   * whether it was stored. The marker moves (the editor does not nag about leaving), but
   * nothing stored is deleted: on the next open, a stored copy equal to the server page is
   * discarded silently and a different one is offered - so a failed request loses nothing.
   */
  markSent(token: number | null): void {
    this.history = markSavedHist(this.history, token ?? null);
    this.saveState = 'idle';
    this.saveError = null;
    this.saveConfirmed = false;
  },

  /** @deprecated Use `markSaved(beginSave())`. Marks the current entry as saved and confirmed and clears the stored copies. */
  pruneOnSave(): void {
    this.markSaved(currentSeq(this.history));
  },

  commitHistoryDebounced(reason: 'data' | 'structural' = 'data'): void {
    if (!_debouncedCommit) {
      _debouncedCommit = _.debounce((r: 'data' | 'structural') => this.commitHistory(r), 500);
    }

    _debouncedCommit(reason);
  },

  flushHistoryDebounce(): void {
    _debouncedCommit?.flush();
  },

  /**
   * Apply the stored draft. With the default (or any synchronous) storage the result is returned
   * directly, with an async one as a Promise of it.
   */
  restoreFromDraft(): { restored: boolean; ts?: number } | Promise<{ restored: boolean; ts?: number }> {
    if (!this.builderRef || !this.pageUid) {
      return { restored: false };
    }

    const uid = this.pageUid;
    const storage = this.draftStorage ?? undefined;
    const apply = (draft: DraftSnapshot | null) => {
      if (!draft) {
        return { restored: false };
      }

      this.builderRef.parse(JSON.parse(JSON.stringify(draft.schema)));
      this._revalidateSelectedElements();
      this.commitHistory('structural');
      // Clear draft so the recovery prompt doesn't re-appear on next reload
      serialStorageIo(() => clearDraft(uid, storage));

      return { restored: true, ts: draft.ts };
    };

    const stored = serialStorageIo(() => readDraft(uid, storage));

    return isThenable(stored)
      ? (stored as Promise<DraftSnapshot | null>).then(apply)
      : apply(stored as DraftSnapshot | null);
  },

  discardDraft(): void {
    if (!this.pageUid) {
      return;
    }

    const uid = this.pageUid;
    const storage = this.draftStorage ?? undefined;

    serialStorageIo(() => clearDraft(uid, storage));
  },

  restoreFullHistory(snapshot: HistorySnapshot): void {
    if (!this.builderRef) {
      return;
    }

    // Restored work is unsaved by definition (it differs from the server copy, or it would
    // not have been offered): no entry is the saved one, so it is dirty and leaving warns.
    this.history = fromSnapshot(snapshot, this.historyLimit, null);
    this._applyCurrentEntry();
    this.isHistoryEnabled = true;
  }
};
