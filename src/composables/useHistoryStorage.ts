import {
  createLocalDraftStorage,
  isGuardedDraftStorage,
  isQuotaError,
  isThenable,
  runMaybeAsync,
  settle,
  type DraftStorage,
  type MaybePromise
} from '../core/draftStorage';

export const HISTORY_SCHEMA_VERSION = 1 as const;
/** Default undo depth: how many history entries are kept, in memory and in localStorage. */
export const HISTORY_COUNT_CAP = 50;
export const HISTORY_SIZE_CAP_BYTES = 2 * 1024 * 1024;

export interface HistoryEntry {
  ts: number;
  /**
   * Identity of the entry, increasing by one per new entry (src/store/history.ts). The saved
   * marker points at an entry by this id, so dropping old entries never moves it.
   */
  seq?: number;
  schema: any;
}
export interface HistorySnapshot {
  schemaVersion: 1;
  entries: HistoryEntry[];
  currentIndex: number;
}
export interface DraftSnapshot {
  schemaVersion: 1;
  ts: number;
  schema: any;
}

// Every function below takes the storage as its last argument: left out, it is `window.localStorage`
// (looked up per call; none = nothing is read or written); the editor passes the host's
// `draft-storage` (src/core/draftStorage.ts), whose methods may be async. With a synchronous storage
// the result is the plain value, with an async one a Promise of it - see the overloads.

const HIST_KEY = (uid: string) => `pb-history:${uid}`;
const DRAFT_KEY = (uid: string) => `pb-draft:${uid}`;

type Storage_ = DraftStorage | null;

const resolveStorage = (storage: Storage_ | undefined): Storage_ =>
  storage === undefined ? createLocalDraftStorage() : storage;

/** Run an operation whose failure is not the caller's business: a throw or rejection gives `fallback`. */
const tryOp = <T>(fn: () => MaybePromise<T>, fallback: T): MaybePromise<T> => settle(fn, () => fallback);

/** null when the write worked, `{ error }` when it did not (thrown or rejected). */
function tryWrite(storage: DraftStorage, key: string, value: string): MaybePromise<{ error: unknown } | null> {
  try {
    const result = storage.set(key, value);

    return isThenable(result)
      ? Promise.resolve(result).then(
          () => null,
          error => ({ error })
        )
      : null;
  } catch (error) {
    return { error };
  }
}

function trimToCaps(snap: HistorySnapshot, countCap: number = HISTORY_COUNT_CAP): HistorySnapshot {
  let entries = snap.entries;
  let currentIndex = snap.currentIndex;
  const cap = Number.isFinite(countCap) && countCap >= 1 ? Math.floor(countCap) : HISTORY_COUNT_CAP;

  // Count cap
  if (entries.length > cap) {
    const drop = entries.length - cap;

    entries = entries.slice(drop);
    currentIndex = Math.max(0, currentIndex - drop);
  }

  // Size cap — precompute each entry's stringified size once, then drop from front by subtraction
  const entrySizes = entries.map(e => JSON.stringify(e).length);
  let totalSize = entrySizes.reduce((sum, s) => sum + s, 0);
  let keepFrom = 0;

  while (keepFrom < entries.length && totalSize > HISTORY_SIZE_CAP_BYTES) {
    totalSize -= entrySizes[keepFrom];
    keepFrom++;
  }

  if (keepFrom > 0) {
    entries = entries.slice(keepFrom);
    currentIndex = Math.max(0, currentIndex - keepFrom);
  }

  return { schemaVersion: HISTORY_SCHEMA_VERSION, entries, currentIndex };
}

/** Exported for callers that need to sync in-memory state with what will be persisted. */
export function trimHistorySnapshot(snap: HistorySnapshot, countCap: number = HISTORY_COUNT_CAP): HistorySnapshot {
  return trimToCaps(snap, countCap);
}

function halfTrim(snap: HistorySnapshot): HistorySnapshot {
  const drop = Math.ceil(snap.entries.length / 2);
  const entries = snap.entries.slice(drop);
  const currentIndex = Math.max(0, snap.currentIndex - drop);

  return { schemaVersion: HISTORY_SCHEMA_VERSION, entries, currentIndex };
}

/** Read and check one stored JSON value; a missing, unreadable or invalid one gives null (and is deleted when it exists). */
function readChecked<T>(storage: Storage_, key: string, isValid: (parsed: any) => boolean): MaybePromise<T | null> {
  if (!storage) {
    return null;
  }

  return runMaybeAsync(function* () {
    const raw = (yield tryOp(() => storage.get(key), null)) as string | null | undefined;

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw);

      if (isValid(parsed)) {
        return parsed as T;
      }
    } catch {
      /* unreadable: deleted below */
    }

    yield tryOp(() => storage.remove(key), undefined);

    return null;
  });
}

const validHistory = (parsed: any): boolean =>
  parsed?.schemaVersion === HISTORY_SCHEMA_VERSION &&
  Array.isArray(parsed.entries) &&
  typeof parsed.currentIndex === 'number';

const validDraft = (parsed: any): boolean =>
  parsed?.schemaVersion === HISTORY_SCHEMA_VERSION && !!parsed.schema && typeof parsed.ts === 'number';

export function readHistory(uid: string): HistorySnapshot | null;
export function readHistory(uid: string, storage: Storage_): MaybePromise<HistorySnapshot | null>;
export function readHistory(uid: string, storage?: Storage_): MaybePromise<HistorySnapshot | null> {
  return readChecked<HistorySnapshot>(resolveStorage(storage), HIST_KEY(uid), validHistory);
}

/**
 * Store `value` under `key`. The storage refusing it for lack of room is answered by writing less
 * (`smaller()`, once); when that fails too, a guarded storage keeps it in memory (and says so once),
 * a plain one gives false.
 */
function writeWithRetry(
  storage: DraftStorage,
  key: string,
  value: string,
  smaller: (() => string) | null
): MaybePromise<boolean> {
  const raw = isGuardedDraftStorage(storage) ? storage.strict : storage;

  return runMaybeAsync(function* () {
    let failure = (yield tryWrite(raw, key, value)) as { error: unknown } | null;

    if (!failure) {
      return true;
    }

    if (smaller && isQuotaError(failure.error)) {
      failure = (yield tryWrite(raw, key, smaller())) as { error: unknown } | null;

      if (!failure) {
        return true;
      }
    }

    if (isGuardedDraftStorage(storage)) {
      // The guard keeps the whole value in memory (memory has no quota, so nothing is cut); it never throws.
      yield tryOp(() => storage.set(key, value), undefined);

      return true;
    }

    return false;
  });
}

export function writeHistory(uid: string, snap: HistorySnapshot, countCap?: number): boolean;
export function writeHistory(
  uid: string,
  snap: HistorySnapshot,
  countCap: number | undefined,
  storage: Storage_
): MaybePromise<boolean>;
export function writeHistory(
  uid: string,
  snap: HistorySnapshot,
  countCap: number = HISTORY_COUNT_CAP,
  storage?: Storage_
): MaybePromise<boolean> {
  const target = resolveStorage(storage);

  if (!target) {
    return false;
  }

  const trimmed = trimToCaps(snap, countCap);

  return writeWithRetry(target, HIST_KEY(uid), JSON.stringify(trimmed), () => JSON.stringify(halfTrim(trimmed)));
}

export function clearHistory(uid: string): void;
export function clearHistory(uid: string, storage: Storage_): MaybePromise<void>;
export function clearHistory(uid: string, storage?: Storage_): MaybePromise<void> {
  const target = resolveStorage(storage);

  return target ? tryOp(() => target.remove(HIST_KEY(uid)), undefined) : undefined;
}

export function readDraft(uid: string): DraftSnapshot | null;
export function readDraft(uid: string, storage: Storage_): MaybePromise<DraftSnapshot | null>;
export function readDraft(uid: string, storage?: Storage_): MaybePromise<DraftSnapshot | null> {
  return readChecked<DraftSnapshot>(resolveStorage(storage), DRAFT_KEY(uid), validDraft);
}

export function writeDraft(uid: string, draft: DraftSnapshot): boolean;
export function writeDraft(uid: string, draft: DraftSnapshot, storage: Storage_): MaybePromise<boolean>;
export function writeDraft(uid: string, draft: DraftSnapshot, storage?: Storage_): MaybePromise<boolean> {
  const target = resolveStorage(storage);

  if (!target) {
    return false;
  }

  return writeWithRetry(target, DRAFT_KEY(uid), JSON.stringify(draft), null);
}

export function clearDraft(uid: string): void;
export function clearDraft(uid: string, storage: Storage_): MaybePromise<void>;
export function clearDraft(uid: string, storage?: Storage_): MaybePromise<void> {
  const target = resolveStorage(storage);

  return target ? tryOp(() => target.remove(DRAFT_KEY(uid)), undefined) : undefined;
}

// --- Garbage collection ---
//
// Storage is bounded: the edited page keeps one history + one draft key, other pages' leftovers expire after a
// week with only a handful surviving, and legacy keys of a per-mount random uid are removed at once.

export const HISTORY_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const HISTORY_MAX_OTHER_PAGES = 5;

const HIST_PREFIX = 'pb-history:';
const DRAFT_PREFIX = 'pb-draft:';
// Legacy per-mount uuid v4 uids. A host key never looks like this: Index.vue namespaces it (`page:<key>`).
const LEGACY_RANDOM_UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** When a stored snapshot was last written; null for something unreadable. */
function storedTime(raw: string | null | undefined, isHistory: boolean): number | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);

    if (isHistory) {
      const stamps = (parsed?.entries ?? []).map((e: any) => e?.ts).filter((t: any) => typeof t === 'number');

      return stamps.length ? Math.max(...stamps) : null;
    }

    return typeof parsed?.ts === 'number' ? parsed.ts : null;
  } catch {
    return null;
  }
}

/**
 * Remove expired, unreadable and legacy keys and trim to the newest few pages. `keepUid` (the page
 * being opened) is never touched. Returns how many keys were removed. A storage without `keys()`
 * cannot be listed: nothing is collected.
 */
export function gcHistoryStorage(keepUid: string | null, now?: number): number;
export function gcHistoryStorage(
  keepUid: string | null,
  now: number | undefined,
  storage: Storage_
): MaybePromise<number>;
export function gcHistoryStorage(
  keepUid: string | null,
  now: number = Date.now(),
  storage?: Storage_
): MaybePromise<number> {
  const target = resolveStorage(storage);

  if (!target || !target.keys) {
    return 0;
  }

  const listKeys = target.keys.bind(target);

  return runMaybeAsync(function* () {
    const all = (yield tryOp(() => listKeys(), [] as string[])) as string[];
    const keys = all.filter(k => k.startsWith(HIST_PREFIX) || k.startsWith(DRAFT_PREFIX));
    let removed = 0;
    const drop = function* (k: string) {
      yield tryOp(() => target.remove(k), undefined);
      removed++;
    };

    const pages = new Map<string, { keys: string[]; ts: number }>();

    for (const k of keys) {
      const isHistory = k.startsWith(HIST_PREFIX);
      const uid = k.slice(isHistory ? HIST_PREFIX.length : DRAFT_PREFIX.length);

      if (uid === keepUid) {
        continue;
      }

      const raw = LEGACY_RANDOM_UID.test(uid)
        ? null
        : ((yield tryOp(() => target.get(k), null)) as string | null | undefined);
      const ts = storedTime(raw, isHistory);

      if (ts === null || now - ts > HISTORY_MAX_AGE_MS) {
        yield* drop(k);

        continue;
      }

      const page = pages.get(uid) ?? { keys: [], ts: 0 };

      page.keys.push(k);
      page.ts = Math.max(page.ts, ts);
      pages.set(uid, page);
    }

    const surplus = [...pages.values()].sort((a, b) => b.ts - a.ts).slice(HISTORY_MAX_OTHER_PAGES);

    for (const page of surplus) {
      for (const k of page.keys) {
        yield* drop(k);
      }
    }

    return removed;
  });
}
