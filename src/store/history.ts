// Undo/redo core, Pinia-free: operates on a plain HistoryState kept at `store.history`. The store
// passes its slice in, so there is no circular import with usePageBuilderStore.ts (same shape as data.ts).
//
// The saved marker is an entry IDENTITY (`savedSeq`), not an index: dropping the oldest entries
// shifts every index, and an index marker would then point at the wrong entry.
//
// Keep under 500 lines and every function under 80 - history.core.spec.ts enforces both.

import {
  HISTORY_COUNT_CAP,
  HISTORY_SCHEMA_VERSION,
  type HistoryEntry,
  type HistorySnapshot
} from '../composables/useHistoryStorage';

/**
 * History state carried by the store. `savedSeq` marks the saved entry (`isDirty` = the current
 * entry is not that one); `nextSeq` is the id the next new entry gets.
 */
export interface HistoryState extends HistorySnapshot {
  /** `seq` of the saved entry; null = no saved entry in the history (never saved, or restored unsaved work). */
  savedSeq: number | null;
  /** The `seq` the next pushed entry gets: one more than any id handed out so far. */
  nextSeq: number;
}

/** The store surface the history actions need outside the history slice: the live builder root. */
export interface HistoryBuilder {
  /** Serialise the live tree (store calls `this.builderRef.toArray()`). */
  toArray: () => any;
  /** Rebuild the tree from a parsed schema (store calls `parse(deepClone)`). */
  parse: (schema: any) => void;
}

/** Deep clone via a JSON round trip, as in the store. */
function cloneSchema(schema: any): any {
  return JSON.parse(JSON.stringify(schema));
}

/**
 * Serialized forms of entry schemas, keyed by entry identity: one `JSON.stringify` per entry,
 * shared between the push comparison and the stored clone. A `WeakMap`, so an entry dropped by
 * trimming or clearing is forgotten without bookkeeping.
 */
const entryStrings = new WeakMap<HistoryEntry, string>();

/** The entry's serialized schema: computed once, on first use (covers entries restored from storage). */
function entryString(entry: HistoryEntry): string {
  let s = entryStrings.get(entry);

  if (s === undefined) {
    s = JSON.stringify(entry.schema);
    entryStrings.set(entry, s);
  }

  return s;
}

/** A usable cap: a whole number of at least 1; anything else falls back to the default. */
export function normalizeCap(cap: unknown): number {
  return typeof cap === 'number' && Number.isFinite(cap) && cap >= 1 ? Math.floor(cap) : HISTORY_COUNT_CAP;
}

/** The next free id: `nextSeq` when the state carries one, else one past the largest id present. */
function nextSeqOf(state: Partial<HistoryState>): number {
  if (typeof state.nextSeq === 'number' && Number.isFinite(state.nextSeq)) {
    return state.nextSeq;
  }

  return (state.entries ?? []).reduce((max, e) => Math.max(max, e?.seq ?? 0), 0) + 1;
}

/** Getter parity with the store: `canUndo: state.history.currentIndex > 0`. */
export function canUndo(state: HistorySnapshot): boolean {
  return state.currentIndex > 0;
}

/** Getter parity with the store: `canRedo: currentIndex < entries.length - 1`. */
export function canRedo(state: HistorySnapshot): boolean {
  return state.currentIndex < state.entries.length - 1;
}

/** `seq` of the current entry, null when there is none. */
export function currentSeq(state: HistorySnapshot): number | null {
  return state.entries[state.currentIndex]?.seq ?? null;
}

/**
 * Unsaved work: the current entry is not the saved one. An empty history has
 * nothing to save. Once the saved entry has been dropped by the cap, no entry
 * matches it and the page stays dirty until the next save.
 */
export function isDirty(state: HistoryState): boolean {
  const entry = state.entries[state.currentIndex];

  if (!entry) {
    return false;
  }

  return entry.seq === undefined || entry.seq !== state.savedSeq;
}

/** Index of the saved entry, -1 when it is not in the history. */
export function savedIndex(state: HistoryState): number {
  if (state.savedSeq === null || state.savedSeq === undefined) {
    return -1;
  }

  return state.entries.findIndex(e => e.seq === state.savedSeq);
}

/** Fresh, empty history state, matching the store's defaults (metaState in state.ts). */
export function historyState(): HistoryState {
  return {
    schemaVersion: HISTORY_SCHEMA_VERSION,
    entries: [],
    currentIndex: -1,
    savedSeq: null,
    nextSeq: 1
  };
}

/** First history entry: the page as loaded, the only entry and the saved one (not dirty). */
export function initHistory(schema: any, now: number = Date.now()): HistoryState {
  return {
    schemaVersion: HISTORY_SCHEMA_VERSION,
    entries: [{ ts: now, seq: 1, schema: cloneSchema(schema) }],
    currentIndex: 0,
    savedSeq: 1,
    nextSeq: 2
  };
}

/**
 * Keep at most `cap` entries: the oldest go, `currentIndex` follows its entry.
 * The saved marker is an id, so it needs no adjusting.
 */
export function trim<T extends HistorySnapshot>(state: T, cap: number = HISTORY_COUNT_CAP): T {
  const max = normalizeCap(cap);

  if (state.entries.length <= max) {
    return state;
  }

  const drop = state.entries.length - max;

  return {
    ...state,
    entries: state.entries.slice(drop),
    currentIndex: Math.max(0, state.currentIndex - drop)
  };
}

/**
 * Push a snapshot of `builder` onto the history. No-op without a builder or when the schema equals
 * the current entry; otherwise appends the entry, drops every entry after `currentIndex` (editing
 * after an undo abandons the redo line) and the oldest ones beyond `cap`. Returns the state to assign
 * back onto the store slice.
 */
export function push(
  state: HistoryState,
  builder: HistoryBuilder | null,
  now: number = Date.now(),
  cap: number = HISTORY_COUNT_CAP
): HistoryState {
  if (!builder) {
    return state;
  }

  const currentEntry = state.entries[state.currentIndex];
  // One serialization of the whole page per commit: the equality check against the previous
  // entry reuses that string, and the stored clone is the parse of it.
  const page = JSON.stringify(builder.toArray());

  if (currentEntry && entryString(currentEntry) === page) {
    return state;
  }

  const seq = nextSeqOf(state);
  const kept: HistoryEntry[] = state.entries.slice(0, state.currentIndex + 1);

  const entry: HistoryEntry = { ts: now, seq, schema: JSON.parse(page) };

  entryStrings.set(entry, page);
  kept.push(entry);

  return trim(
    {
      schemaVersion: HISTORY_SCHEMA_VERSION,
      entries: kept,
      currentIndex: kept.length - 1,
      savedSeq: state.savedSeq ?? null,
      nextSeq: seq + 1
    },
    cap
  );
}

/** Mark the entry with id `seq` as the saved one (null: nothing is saved). */
export function markSaved(state: HistoryState, seq: number | null): HistoryState {
  return { ...state, savedSeq: seq };
}

/**
 * A history that comes from outside (localStorage) as the store's state:
 * fresh ids for every entry, so none collides with one handed out in this
 * session, and the given saved marker (null: the restored work is unsaved).
 */
export function fromSnapshot(
  snapshot: HistorySnapshot,
  cap: number = HISTORY_COUNT_CAP,
  savedSeq: number | null = null
): HistoryState {
  const entries = (snapshot?.entries ?? []).map((e, i) => ({ ...e, seq: i + 1 }));
  const last = entries.length - 1;
  const currentIndex = Math.min(Math.max(snapshot?.currentIndex ?? last, entries.length ? 0 : -1), last);

  return trim(
    {
      schemaVersion: HISTORY_SCHEMA_VERSION,
      entries,
      currentIndex,
      savedSeq,
      nextSeq: entries.length + 1
    },
    cap
  );
}

/**
 * Move to the previous entry. No-op when `canUndo` is false or there is no builder; the builder
 * itself is NOT touched - the store parses the current entry afterwards.
 */
export function undo(state: HistoryState, builder: HistoryBuilder | null): HistoryState {
  if (!canUndo(state) || !builder) {
    return state;
  }

  return { ...state, currentIndex: state.currentIndex - 1 };
}

/**
 * Move to the next entry. No-op when `canRedo` is false or there is no builder; the builder
 * itself is NOT touched - the store parses the current entry afterwards.
 */
export function redo(state: HistoryState, builder: HistoryBuilder | null): HistoryState {
  if (!canRedo(state) || !builder) {
    return state;
  }

  return { ...state, currentIndex: state.currentIndex + 1 };
}

/** Empty both stacks; the saved marker resets with them. */
export function clear(_state: HistoryState): HistoryState {
  return historyState();
}

/** Apply the CURRENT entry to the builder; selection re-validation stays store-side. No-op without an entry or builder. */
export function applyCurrentEntry(state: HistorySnapshot, builder: HistoryBuilder | null): void {
  if (!builder) {
    return;
  }

  const entry = state.entries[state.currentIndex];

  if (!entry) {
    return;
  }

  builder.parse(cloneSchema(entry.schema));
}
