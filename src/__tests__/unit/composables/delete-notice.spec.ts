// @vitest-environment jsdom

import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { useElementActions } from '../../../composables/useElementActions';

const NOTICE_DURATION = 6000;

class MockStorage {
  store = new Map<string, string>();
  getItem = (k: string) => this.store.get(k) ?? null;
  setItem = (k: string, v: string) => {
    this.store.set(k, v);
  };
  removeItem = (k: string) => {
    this.store.delete(k);
  };
}

let confirmSpy: ReturnType<typeof vi.spyOn>;

// Mirrors the i18n keys `remove()` builds its notice from: `notice.removed`
// is the word "Removed", so the status bar reads "Removed <title> · Undo".
const t = (key: string) => (key === 'page-builder.notice.removed' ? 'Removed' : key);

/**
 * A root that owns its plain-data records and rebuilds element wrappers on
 * demand. `_manipulate` deletes through `parent.getItems()`, history snapshots
 * through `builder.toArray()`, and `undo()` calls `builder.parse()` which
 * re-wraps — so a restored element answers getIdentifier/getIndex again.
 */
type FakeItem = {
  _data: any;
  getIdentifier: () => string;
  getId: () => string;
  getTitle: () => string;
  getKeyValue: (kv?: string | null) => string | null;
  getIndex: () => number;
  getParent: () => any;
  getChildren: () => any[];
  getVue: () => null;
  toObject: () => any;
  allowsManualChildInsertion: () => boolean;
};

// The fake root's item collection is a plain array carrying two extra members:
// `delete()` for the element action, `toArray()` for history snapshots.
type FakeItems = Array<FakeItem> & {
  delete: (index: number) => FakeItem[];
  toArray: () => any[];
};

function makeRoot(initialData: any[] = [], options: { locked?: boolean } = {}) {
  const items = [] as unknown as FakeItems;

  // `_manipulate` resolves `parent.getItems()` and calls `delete()` on THAT,
  // so getItems() hands back the very same array the tests index into, with a
  // delete() attached for the action.
  items.delete = (index: number) => items.splice(index - 1, 1);

  const wrap = (d: any) => {
    let kv: string | null = null;

    return {
      _data: d,
      getIdentifier: () => d.id,
      getId: () => d.id,
      getTitle: () => d.title,
      getKeyValue: (kvArg?: string | null) => (kvArg === undefined ? kv : (kv = kvArg)),
      getIndex: () => items.findIndex(it => it._data.id === d.id) + 1,
      getParent: () => root,
      getChildren: () => [],
      getVue: () => null,
      toObject: () => JSON.parse(JSON.stringify(d)),
      allowsManualChildInsertion: () => !options.locked
    };
  };

  // toArray() is how snapshots are taken; parse() how they are restored.
  const toArray = () => items.map(it => JSON.parse(JSON.stringify(it._data)));

  items.toArray = toArray;

  const root: any = {
    getItems: () => items,
    toArray,
    parse: (schema: any[]) => {
      items.length = 0;
      schema.forEach(d => items.push(wrap(d)));
    },
    allowsManualChildInsertion: () => !options.locked
  };

  root.parse(initialData);

  return root;
}

function makeBuilder(root: any) {
  return {
    toArray: () => root.toArray(),
    parse: (schema: any[]) => root.parse(schema),
    list: () => root.getItems()
  } as any;
}

/**
 * `useElementActions` reads `store.selected.element`, so selection is set
 * directly instead of through selectElement (which resolves the pb-element
 * render path and needs a mounted component).
 */
function selectItem(store: any, item: any): void {
  store.selected = { id: item.getId(), element: item, vue: null };
  store.isSelected = true;
}

const ids = (items: any[]) => items.map(it => it.getIdentifier());

beforeEach(() => {
  setActivePinia(createPinia());
  vi.stubGlobal('localStorage', new MockStorage());
  confirmSpy = vi.spyOn(window, 'confirm');
});

afterEach(() => {
  confirmSpy.mockRestore();
});

describe('useElementActions.remove() — immediate delete with Undo notice', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('deletes at once, without window.confirm, and shows the 6s notice', () => {
    const store = usePageBuilderStore();
    const root = makeRoot([{ id: 'hero', title: 'My Hero Title' }]);

    store.bindBuilder(makeBuilder(root), 'uid-delete');
    store.initHistory();

    const hero = root.getItems()[0];

    selectItem(store, hero);

    useElementActions(t, () => root).remove();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(root.getItems()).toHaveLength(0);
    // The stored message is the bare title; the status bar adds the separator
    // and the Undo button on top of it.
    expect(store.notice.message).toBe('Removed My Hero Title');
    expect(typeof store.notice.undoAction).toBe('function');

    vi.advanceTimersByTime(NOTICE_DURATION - 1);
    expect(store.notice).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(store.notice).toBeNull();
  });

  test('the notice Undo restores the deleted element', () => {
    const store = usePageBuilderStore();
    const root = makeRoot([
      { id: 'hero', title: 'My Hero Title' },
      { id: 'cta', title: 'My CTA Title' }
    ]);

    store.bindBuilder(makeBuilder(root), 'uid-delete');
    store.initHistory();

    selectItem(store, root.getItems()[0]);
    useElementActions(t, () => root).remove();

    expect(ids(root.getItems())).toEqual(['cta']);

    store.notice.undoAction();

    expect(ids(root.getItems())).toEqual(['hero', 'cta']);
    expect(store.notice).toBeNull();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  test('undo restores the element to its original position', () => {
    const store = usePageBuilderStore();
    const root = makeRoot([
      { id: 'hero', title: 'My Hero Title' },
      { id: 'cta', title: 'My CTA Title' },
      { id: 'form', title: 'My Form Title' }
    ]);

    store.bindBuilder(makeBuilder(root), 'uid-delete');
    store.initHistory();

    selectItem(store, root.getItems()[1]);
    useElementActions(t, () => root).remove();

    expect(ids(root.getItems())).toEqual(['hero', 'form']);

    store.notice.undoAction();

    expect(ids(root.getItems())).toEqual(['hero', 'cta', 'form']);
    expect(store.notice).toBeNull();
  });

  test('a second delete replaces the notice, whose Undo restores only that element', () => {
    const store = usePageBuilderStore();
    const root = makeRoot([
      { id: 'hero', title: 'My Hero Title' },
      { id: 'cta', title: 'My CTA Title' }
    ]);

    store.bindBuilder(makeBuilder(root), 'uid-delete');
    store.initHistory();

    const actions = useElementActions(t, () => root);

    selectItem(store, root.getItems()[0]);
    actions.remove();
    vi.advanceTimersByTime(2000);

    selectItem(store, root.getItems()[0]);
    actions.remove();

    expect(ids(root.getItems())).toEqual([]);
    expect(store.notice.message).toBe('Removed My CTA Title');

    store.notice.undoAction();

    // The one-step undo owns the latest entry: the CTA comes back, the Hero
    // does not.
    expect(ids(root.getItems())).toEqual(['cta']);
    expect(store.notice).toBeNull();
  });

  test('a locked child (allowsManualChildInsertion === false) is never deleted and gets no notice', () => {
    const store = usePageBuilderStore();
    const root = makeRoot([{ id: 'teaser', title: 'My Teaser Title' }], { locked: true });

    store.bindBuilder(makeBuilder(root), 'uid-delete');
    store.initHistory();

    const teaser = root.getItems()[0];

    selectItem(store, teaser);

    const actions = useElementActions(t, () => root);

    expect(actions.parentLocked()).toBe(true);

    actions.remove();

    expect(root.getItems()).toHaveLength(1);
    expect(store.history.entries).toHaveLength(1);
    expect(store.notice).toBeNull();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  test('the notice close button dismisses it without restoring', () => {
    const store = usePageBuilderStore();
    const root = makeRoot([{ id: 'hero', title: 'My Hero Title' }]);

    store.bindBuilder(makeBuilder(root), 'uid-delete');
    store.initHistory();

    selectItem(store, root.getItems()[0]);
    useElementActions(t, () => root).remove();
    store.dismissNotice();

    expect(store.notice).toBeNull();
    expect(root.getItems()).toHaveLength(0);

    vi.advanceTimersByTime(NOTICE_DURATION * 2);
    expect(store.notice).toBeNull();
  });

  test('undo() after the notice expired still restores through the store', () => {
    const store = usePageBuilderStore();
    const root = makeRoot([{ id: 'hero', title: 'My Hero Title' }]);

    store.bindBuilder(makeBuilder(root), 'uid-delete');
    store.initHistory();

    selectItem(store, root.getItems()[0]);
    useElementActions(t, () => root).remove();

    vi.advanceTimersByTime(NOTICE_DURATION * 2);
    expect(store.notice).toBeNull();

    // The toast is gone, the history is not: undo() is still the same
    // structural step it always was.
    store.undo();

    expect(ids(root.getItems())).toEqual(['hero']);
  });
});
