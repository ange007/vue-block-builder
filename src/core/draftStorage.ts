// Where the editor keeps its undo history and crash-recovery draft: an interface the host can
// implement (IndexedDB, sessionStorage, a server), the localStorage default, a memory adapter and
// the guard that falls back to memory when the real storage refuses a write.
//
// No Vue and no other src/core import. Values are the JSON strings the editor serialises; keys are
// `pb-history:<page>` and `pb-draft:<page>`.

export type MaybePromise<T> = T | Promise<T>;

/**
 * The storage behind the history and the draft. Every method may return its result directly or as a
 * Promise. `keys` is optional: without it the editor cannot clean up the leftovers of other pages
 * (it never lists anything else).
 */
export interface DraftStorage {
  /** The stored string, or null/undefined when there is none. */
  get(key: string): MaybePromise<string | null | undefined>;
  /** Store a string. Throw (or reject) when it does not fit: the editor then falls back to memory. */
  set(key: string, value: string): MaybePromise<void>;
  remove(key: string): MaybePromise<void>;
  /** All keys currently stored (the editor filters by its own prefixes). */
  keys?(): MaybePromise<string[]>;
}

/** A DraftStorage plus the guard's extras, see createGuardedDraftStorage. */
export interface GuardedDraftStorage extends DraftStorage {
  /** The wrapped storage as it is: its `set` throws instead of falling back. */
  readonly strict: DraftStorage;
  /** True once a write has fallen back to memory. */
  readonly usingMemory: boolean;
}

export function isThenable(value: unknown): value is PromiseLike<unknown> {
  return !!value && typeof (value as { then?: unknown }).then === 'function';
}

/** Run `fn`; a throw or a rejection (sync or async) becomes `onError`'s answer instead. */
export function settle<T>(fn: () => MaybePromise<T>, onError: (error: unknown) => T): MaybePromise<T> {
  try {
    const result = fn();

    return isThenable(result) ? Promise.resolve(result).catch(onError) : result;
  } catch (error) {
    return onError(error);
  }
}

/**
 * Run a generator whose yields are values or Promises, synchronously for as long as every yielded
 * value is plain and as a Promise from the first Promise on. One body then serves sync and async
 * storages, and a sync storage never has to be awaited.
 */
export function runMaybeAsync<T>(body: () => Generator<unknown, T, any>): MaybePromise<T> {
  const it = body();
  const drive = (first: IteratorResult<unknown, T>): MaybePromise<T> => {
    let step = first;

    while (!step.done) {
      const value = step.value;

      if (isThenable(value)) {
        return Promise.resolve(value).then(
          resolved => drive(it.next(resolved)),
          error => drive(it.throw(error))
        );
      }

      step = it.next(value);
    }

    return step.value;
  };

  return drive(it.next());
}

/**
 * Runs storage operations one after the other once any of them is asynchronous, so a slow write
 * can never land after a newer one. While everything is synchronous an operation just runs, and
 * its plain result is returned.
 */
export function createSerialQueue(): <T>(op: () => MaybePromise<T>) => MaybePromise<T> {
  let tail: Promise<unknown> | null = null;
  const track = (p: Promise<unknown>): void => {
    const mark = p.then(
      () => undefined,
      () => undefined
    );

    tail = mark;
    mark.then(() => {
      if (tail === mark) {
        tail = null;
      }
    });
  };

  return <T>(op: () => MaybePromise<T>): MaybePromise<T> => {
    if (tail) {
      const next = tail.then(op);

      track(next);

      return next;
    }

    const result = op();

    if (isThenable(result)) {
      const p = Promise.resolve(result);

      track(p);

      return p;
    }

    return result;
  };
}

/** The one queue the editor sends its storage operations through (see createSerialQueue). */
export const serialStorageIo = createSerialQueue();

/** A storage that lives and dies with the page: the fallback, and what tests use. */
export function createMemoryDraftStorage(): DraftStorage & { clear(): void; readonly size: number } {
  const map = new Map<string, string>();

  return {
    get: key => (map.has(key) ? map.get(key) : null),
    set: (key, value) => {
      map.set(key, value);
    },
    remove: key => {
      map.delete(key);
    },
    keys: () => [...map.keys()],
    clear: () => map.clear(),
    get size() {
      return map.size;
    }
  };
}

function localStorageOrNull(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' && localStorage ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * The default: `window.localStorage`, looked up at every call (so it follows a test's stub and a
 * storage that appears later). Null when the environment has none (SSR, storage blocked).
 */
export function createLocalDraftStorage(): DraftStorage | null {
  if (!localStorageOrNull()) {
    return null;
  }

  const live = (): Storage => {
    const s = localStorageOrNull();

    if (!s) {
      throw new Error('localStorage is not available');
    }

    return s;
  };

  return {
    get: key => live().getItem(key),
    set: (key, value) => live().setItem(key, value),
    remove: key => live().removeItem(key),
    keys: () => {
      const s = live();
      const out: string[] = [];

      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);

        if (k !== null) {
          out.push(k);
        }
      }

      return out;
    }
  };
}

/** Whether a failed write is a full storage (the DOM's QuotaExceededError, or code 22). */
export function isQuotaError(error: unknown): boolean {
  const e = error as { name?: string; code?: number } | null;

  return !!e && (e.name === 'QuotaExceededError' || e.code === 22);
}

export interface GuardOptions {
  /** Called once, with the first error, when the guard starts keeping something in memory. */
  onFallback?: (error: unknown) => void;
}

/**
 * Wrap a storage so that a write it refuses (quota, a blocked IndexedDB, a rejected request) lands
 * in memory instead of being lost: reads see the memory copy first, so the editor goes on working
 * for the rest of the session. One warning (`console.warn`, plus `onFallback`) is given, the first
 * time; later failures are silent. A write that works again clears the memory copy of its key.
 * `strict` is the wrapped storage itself, for callers that want to retry smaller before giving up.
 */
export function createGuardedDraftStorage(inner: DraftStorage, options: GuardOptions = {}): GuardedDraftStorage {
  const memory = new Map<string, string>();
  let warned = false;
  const fallBack = (key: string, value: string, error: unknown): void => {
    memory.set(key, value);

    if (!warned) {
      warned = true;
      console.warn(
        '[vue-block-builder] the draft storage refused a write; the history and the draft of this page are kept in memory only until the page is closed.',
        error
      );
      options.onFallback?.(error);
    }
  };

  const strict: DraftStorage = {
    get: key => inner.get(key),
    set: (key, value) => {
      const result = inner.set(key, value);
      const done = (): void => {
        memory.delete(key);
      };

      return isThenable(result) ? Promise.resolve(result).then(done) : done();
    },
    remove: key => inner.remove(key),
    keys: inner.keys ? () => inner.keys!() : undefined
  };
  const guarded: GuardedDraftStorage = {
    strict,
    get usingMemory() {
      return memory.size > 0 || warned;
    },
    get: key =>
      memory.has(key)
        ? memory.get(key)
        : settle(
            () => inner.get(key),
            () => null
          ),
    set: (key, value) =>
      settle(
        () => strict.set(key, value),
        error => fallBack(key, value, error)
      ),
    remove: key => {
      memory.delete(key);

      return settle(
        () => inner.remove(key),
        () => undefined
      );
    }
  };

  if (inner.keys) {
    const merge = (stored: string[]): string[] => [...new Set([...stored, ...memory.keys()])];

    guarded.keys = () => {
      const listed = settle(
        () => inner.keys!(),
        () => [] as string[]
      );

      return isThenable(listed) ? Promise.resolve(listed).then(merge) : merge(listed as string[]);
    };
  }

  return guarded;
}

/** True for what createGuardedDraftStorage returns. */
export function isGuardedDraftStorage(storage: DraftStorage | null | undefined): storage is GuardedDraftStorage {
  return !!storage && typeof (storage as GuardedDraftStorage).strict === 'object';
}
