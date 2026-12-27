import { describe, test, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// localStorage stub
// ---------------------------------------------------------------------------
const _storage: Record<string, string> = {};
const localStorageMock = {
  getItem: (k: string) => _storage[k] ?? null,
  setItem: (k: string, v: string) => {
    _storage[k] = v;
  },
  removeItem: (k: string) => {
    delete _storage[k];
  }
};

vi.stubGlobal('localStorage', localStorageMock);

// ---------------------------------------------------------------------------
// Store mock
// ---------------------------------------------------------------------------
const storeActions = {
  isSelected: false,
  selected: null as any,
  unselectedElement: vi.fn(),
  can: () => true,
  commitHistory: vi.fn()
};

vi.mock('../../../store/usePageBuilderStore', () => ({
  usePageBuilderStore: () => storeActions
}));

import { useClipboard, _testResetClipboard } from '../../../composables/useClipboard';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makeElement(identifier: string, index = 1, parent: any = null) {
  const el: any = {
    getIdentifier: () => identifier,
    getIndex: () => index,
    getParent: () => parent,
    toObject: () => ({ id: 'abc', identifier, data: { text: 'hello' }, items: [] })
  };

  return el;
}

function makeParentStructure() {
  const calls: any[] = [];

  return {
    addByNameAt: (...args: any[]) => calls.push(args),
    delete: (...args: any[]) => calls.push(['delete', ...args]),
    count: () => 3,
    _calls: calls
  };
}

// ---------------------------------------------------------------------------

describe('useClipboard', () => {
  beforeEach(() => {
    Object.keys(_storage).forEach(k => delete _storage[k]);
    _testResetClipboard();
    vi.clearAllMocks();
    storeActions.isSelected = false;
    storeActions.selected = null;
  });

  test('hasClipboard returns false when nothing stored', () => {
    const cb = useClipboard(() => null);

    expect(cb.hasClipboard()).toBe(false);
  });

  test('copyElement serializes selected element and stores it', () => {
    const el = makeElement('text', 1);

    storeActions.isSelected = true;
    storeActions.selected = { element: el };
    const cb = useClipboard(() => null);

    cb.copyElement();
    expect(cb.hasClipboard()).toBe(true);
    const stored = JSON.parse(_storage['pb_clipboard']);

    expect(stored.identifier).toBe('text');
    expect(stored.struct.id).toBeUndefined(); // ids stripped
    expect(stored.struct.data.text).toBe('hello');
  });

  test('copyElement does nothing when nothing selected', () => {
    storeActions.selected = null;
    const cb = useClipboard(() => null);

    cb.copyElement();
    expect(cb.hasClipboard()).toBe(false);
  });

  test('hasClipboard reads from localStorage when in-memory is empty', () => {
    _storage['pb_clipboard'] = JSON.stringify({ identifier: 'header', struct: {} });
    const cb = useClipboard(() => null);

    expect(cb.hasClipboard()).toBe(true);
  });

  test('pasteElement inserts after selected element', () => {
    // First copy
    const el = makeElement('text', 2);
    const parentStruct = makeParentStructure();
    const parentEl: any = { getItems: () => parentStruct };

    el.getParent = () => parentEl;
    storeActions.isSelected = true;
    storeActions.selected = { element: el };
    const cb = useClipboard(() => null);

    cb.copyElement();

    // Then paste with same element selected
    cb.pasteElement();
    expect(parentStruct._calls.some((c: any[]) => c[1] === 'text')).toBe(true);
    expect(storeActions.commitHistory).toHaveBeenCalledWith('structural');
  });

  test('pasteElement uses root structure when nothing selected', () => {
    _storage['pb_clipboard'] = JSON.stringify({ identifier: 'text', struct: { data: {} } });
    storeActions.selected = null;
    const rootStruct = makeParentStructure();
    const cb = useClipboard(() => rootStruct);

    cb.pasteElement();
    expect(rootStruct._calls.some((c: any[]) => c[1] === 'text')).toBe(true);
  });

  test('pasteElement does nothing when clipboard empty', () => {
    storeActions.selected = null;
    const rootStruct = makeParentStructure();
    const cb = useClipboard(() => rootStruct);

    cb.pasteElement();
    expect(rootStruct._calls.length).toBe(0);
    expect(storeActions.commitHistory).not.toHaveBeenCalled();
  });

  test('cutElement copies then removes element', () => {
    const parentStruct = makeParentStructure();
    const parentEl: any = { getItems: () => parentStruct };
    const el = makeElement('image', 3, parentEl);

    storeActions.isSelected = true;
    storeActions.selected = { element: el };
    const cb = useClipboard(() => null);

    cb.cutElement();
    expect(cb.hasClipboard()).toBe(true);
    expect(parentStruct._calls.some((c: any[]) => c[0] === 'delete')).toBe(true);
    expect(storeActions.unselectedElement).toHaveBeenCalled();
    expect(storeActions.commitHistory).toHaveBeenCalledWith('structural');
  });

  test('_stripIds removes id and index recursively', () => {
    const el = {
      getIdentifier: () => 'section',
      getIndex: () => 1,
      getParent: () => null,
      toObject: () => ({
        id: 'root-id',
        identifier: 'section',
        index: 1,
        data: {},
        items: [{ id: 'child-id', index: 1, identifier: 'text', data: {} }]
      })
    };

    storeActions.isSelected = true;
    storeActions.selected = { element: el };
    const cb = useClipboard(() => null);

    cb.copyElement();
    const stored = JSON.parse(_storage['pb_clipboard']);

    expect(stored.struct.id).toBeUndefined();
    expect(stored.struct.index).toBeUndefined();
    expect(stored.struct.items[0].id).toBeUndefined();
    expect(stored.struct.items[0].index).toBeUndefined();
  });
});
