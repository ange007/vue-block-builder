import { describe, test, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Inline stubs — avoids dependency on vue-demi lifecycle hooks in unit tests
// ---------------------------------------------------------------------------

const addedListeners: Array<[string, EventListener]> = [];
const removedListeners: Array<[string, EventListener]> = [];

vi.stubGlobal('window', {
  addEventListener: (type: string, fn: EventListener) => addedListeners.push([type, fn]),
  removeEventListener: (type: string, fn: EventListener) => removedListeners.push([type, fn])
});

vi.mock('vue', async importOriginal => ({
  // The source imports from 'vue', NOT 'vue-demi' (206 imports, 0 from vue-demi). Mocking
  // 'vue-demi' mocked a module nothing imports, so the real lifecycle hooks ran outside a
  // component instance and never fired — the assertions below were never actually exercised.
  ...(await importOriginal<any>()),
  onMounted: (fn: () => void) => fn(),
  onBeforeUnmount: (fn: () => void) => fn(),
  ref: (v: any) => ({ value: v })
}));

const storeActions = {
  isSelected: false,
  isFullscreen: false,
  multiSelected: [] as any[],
  setFullscreen: vi.fn(),
  unselectedElement: vi.fn(),
  showShortcutsHelp: vi.fn(),
  hideShortcutsHelp: vi.fn(),
  undo: vi.fn(),
  redo: vi.fn(),
  shortcutsHelp: { isShow: false }
};

vi.mock('../../../store/usePageBuilderStore', () => ({
  usePageBuilderStore: () => storeActions
}));

const elementActions = {
  remove: vi.fn(),
  moveUp: vi.fn(),
  moveDown: vi.fn(),
  duplicate: vi.fn(),
  isMovable: vi.fn(() => true)
};

vi.mock('../../../composables/useElementActions', () => ({
  useElementActions: () => elementActions
}));

const clipboard = {
  hasClipboard: vi.fn(() => true),
  copyElement: vi.fn(),
  cutElement: vi.fn(),
  pasteElement: vi.fn()
};

vi.mock('../../../composables/useClipboard', () => ({
  useClipboard: () => clipboard
}));

import { useKeyboardShortcuts } from '../../../composables/useKeyboardShortcuts';

// ---------------------------------------------------------------------------

// Fake DOM targets: only what resolveScope()/isEditableTarget() read. A target carries the scope
// of its nearest data-pb-scope ancestor (null = outside every scope, a host-page element).
function target(scope: 'canvas' | 'chrome' | null, extra: Record<string, unknown> = {}): HTMLElement {
  const marked = scope ? { getAttribute: () => scope } : null;

  return {
    tagName: 'DIV',
    isContentEditable: false,
    nodeType: 1,
    closest: () => marked,
    ...extra
  } as unknown as HTMLElement;
}

const fakeBody = target('canvas');
const bodyTarget = {
  tagName: 'BODY',
  isContentEditable: false,
  nodeType: 1,
  closest: () => null
} as unknown as HTMLElement;

function key(overrides: Partial<KeyboardEvent>): KeyboardEvent {
  return {
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
    isComposing: false,
    preventDefault: vi.fn(),
    target: fakeBody,
    ...overrides
  } as any as KeyboardEvent;
}

function getHandler(): (e: KeyboardEvent) => void {
  const entry = addedListeners.find(([t]) => t === 'keydown');

  if (!entry) {
    throw new Error('keydown listener not registered');
  }

  return entry[1] as any;
}

function resetState() {
  addedListeners.length = 0;
  removedListeners.length = 0;
  vi.clearAllMocks();
  storeActions.isSelected = false;
  storeActions.isFullscreen = false;
  storeActions.shortcutsHelp = { isShow: false };
  elementActions.isMovable = vi.fn(() => true);
}

describe('useKeyboardShortcuts', () => {
  const t = (k: string) => k;
  const onSave = vi.fn();

  beforeEach(() => {
    addedListeners.length = 0;
    removedListeners.length = 0;
    vi.clearAllMocks();
    storeActions.isSelected = false;
    storeActions.isFullscreen = false;
    storeActions.shortcutsHelp = { isShow: false };
    elementActions.isMovable = vi.fn(() => true);
  });

  test('registers keydown listener on mount', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    expect(addedListeners.some(([type]) => type === 'keydown')).toBe(true);
  });

  test('removes keydown listener on unmount', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    expect(removedListeners.some(([type]) => type === 'keydown')).toBe(true);
  });

  test('Delete calls remove when element selected', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const e = key({ key: 'Delete' });

    h(e);
    expect(elementActions.remove).toHaveBeenCalledOnce();
    expect((e as any).preventDefault).toHaveBeenCalled();
  });

  test('Backspace calls remove when element selected', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Backspace' }));
    expect(elementActions.remove).toHaveBeenCalledOnce();
  });

  test('Delete does nothing when nothing selected', () => {
    storeActions.isSelected = false;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Delete' }));
    expect(elementActions.remove).not.toHaveBeenCalled();
  });

  test('Delete does nothing when a layers-panel multi-selection is active', () => {
    storeActions.isSelected = true;
    storeActions.multiSelected = [
      { id: '1', element: {} },
      { id: '2', element: {} }
    ];
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Delete' }));
    expect(elementActions.remove).not.toHaveBeenCalled();

    storeActions.multiSelected = [];
  });

  test('Delete inside input is ignored', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const input = target('canvas', { tagName: 'INPUT' });

    h(key({ key: 'Delete', target: input }));
    expect(elementActions.remove).not.toHaveBeenCalled();
  });

  test('Delete inside contenteditable is ignored', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const div = target('canvas', { isContentEditable: true });

    h(key({ key: 'Delete', target: div }));
    expect(elementActions.remove).not.toHaveBeenCalled();
  });

  test('Escape exits fullscreen when fullscreen active', () => {
    storeActions.isFullscreen = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Escape' }));
    expect(storeActions.setFullscreen).toHaveBeenCalledWith(false);
    expect(storeActions.unselectedElement).not.toHaveBeenCalled();
  });

  test('Escape deselects element when not fullscreen', () => {
    storeActions.isFullscreen = false;
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Escape' }));
    expect(storeActions.unselectedElement).toHaveBeenCalledOnce();
  });

  test('Escape closes shortcuts help when open (priority over deselect)', () => {
    storeActions.shortcutsHelp = { isShow: true };
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Escape' }));
    expect(storeActions.hideShortcutsHelp).toHaveBeenCalledOnce();
    expect(storeActions.unselectedElement).not.toHaveBeenCalled();
  });

  test('ArrowUp calls moveUp when element selected and movable', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const e = key({ key: 'ArrowUp' });

    h(e);
    expect(elementActions.moveUp).toHaveBeenCalledOnce();
    expect(elementActions.moveDown).not.toHaveBeenCalled();
    expect((e as any).preventDefault).toHaveBeenCalled();
  });

  test('ArrowDown calls moveDown when element selected and movable', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'ArrowDown' }));
    expect(elementActions.moveDown).toHaveBeenCalledOnce();
  });

  test('ArrowUp does nothing when nothing selected', () => {
    storeActions.isSelected = false;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'ArrowUp' }));
    expect(elementActions.moveUp).not.toHaveBeenCalled();
  });

  test('ArrowUp does nothing when element not movable', () => {
    storeActions.isSelected = true;
    elementActions.isMovable = vi.fn(() => false);
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'ArrowUp' }));
    expect(elementActions.moveUp).not.toHaveBeenCalled();
  });

  test('Ctrl+ArrowUp does NOT trigger reorder', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ ctrlKey: true, key: 'ArrowUp' }));
    expect(elementActions.moveUp).not.toHaveBeenCalled();
  });

  test('"?" opens shortcuts help', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const e = key({ key: '?' });

    h(e);
    expect(storeActions.showShortcutsHelp).toHaveBeenCalledOnce();
    expect((e as any).preventDefault).toHaveBeenCalled();
  });

  test('Shift+/ also opens shortcuts help', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ shiftKey: true, key: '/' }));
    expect(storeActions.showShortcutsHelp).toHaveBeenCalledOnce();
  });

  test('"?" inside input is ignored', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const input = target('canvas', { tagName: 'INPUT' });

    h(key({ key: '?', target: input }));
    expect(storeActions.showShortcutsHelp).not.toHaveBeenCalled();
  });

  test('Ctrl+S saves and prevents default (browser save suppressed)', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const e = key({ ctrlKey: true, key: 's' });

    h(e);
    expect(onSave).toHaveBeenCalled();
    expect((e as any).preventDefault).toHaveBeenCalled();
  });

  test('Ctrl+S still saves even while a text field has focus (unlike every other shortcut)', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const input = target('canvas', { tagName: 'INPUT' });
    const e = key({ ctrlKey: true, key: 's', target: input });

    h(e);
    expect(onSave).toHaveBeenCalled();
    expect((e as any).preventDefault).toHaveBeenCalled();
  });

  test('Ctrl+Z undoes, Ctrl+Shift+Z and Ctrl+Y redo', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ ctrlKey: true, key: 'z' }));
    expect(storeActions.undo).toHaveBeenCalledTimes(1);

    h(key({ ctrlKey: true, shiftKey: true, key: 'z' }));
    h(key({ ctrlKey: true, key: 'y' }));
    expect(storeActions.redo).toHaveBeenCalledTimes(2);
  });

  test('Ctrl+C / X / D act on the selected element; Ctrl+V pastes', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ ctrlKey: true, key: 'c' }));
    expect(clipboard.copyElement).toHaveBeenCalled();

    h(key({ ctrlKey: true, key: 'x' }));
    expect(clipboard.cutElement).toHaveBeenCalled();

    h(key({ ctrlKey: true, key: 'd' }));
    expect(elementActions.duplicate).toHaveBeenCalled();

    h(key({ ctrlKey: true, key: 'v' }));
    expect(clipboard.pasteElement).toHaveBeenCalled();
  });

  test('Ctrl combos are ignored while a form field is focused', () => {
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const input = target('canvas', { tagName: 'INPUT' });
    const e = key({ ctrlKey: true, key: 'z', target: input });

    h(e);
    expect(storeActions.undo).not.toHaveBeenCalled();
    expect((e as any).preventDefault).not.toHaveBeenCalled();
  });
});

describe('useKeyboardShortcuts scope: block actions', () => {
  const t = (k: string) => k;
  const onSave = vi.fn();

  beforeEach(resetState);

  test('a keydown outside any scope leaves the store and the page alone', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const outside = target(null);

    for (const k of [
      { key: 'Delete' },
      { key: 'Backspace' },
      { key: 'ArrowUp' },
      { key: 'Escape' },
      { key: '?' },
      { ctrlKey: true, key: 's' },
      { ctrlKey: true, key: 'z' },
      { ctrlKey: true, key: 'c' },
      { ctrlKey: true, key: 'v' },
      { ctrlKey: true, key: 'd' }
    ]) {
      const e = key({ ...k, target: outside });

      h(e);
      expect((e as any).preventDefault).not.toHaveBeenCalled();
    }

    expect(elementActions.remove).not.toHaveBeenCalled();
    expect(elementActions.moveUp).not.toHaveBeenCalled();
    expect(elementActions.duplicate).not.toHaveBeenCalled();
    expect(storeActions.unselectedElement).not.toHaveBeenCalled();
    expect(storeActions.undo).not.toHaveBeenCalled();
    expect(storeActions.showShortcutsHelp).not.toHaveBeenCalled();
    expect(clipboard.copyElement).not.toHaveBeenCalled();
    expect(clipboard.pasteElement).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  test('Delete / arrows / copy / duplicate inside a modal (chrome) do not touch the selected block', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const modal = target('chrome');

    h(key({ key: 'Delete', target: modal }));
    h(key({ key: 'Backspace', target: modal }));
    h(key({ key: 'ArrowDown', target: modal }));
    h(key({ ctrlKey: true, key: 'c', target: modal }));
    h(key({ ctrlKey: true, key: 'x', target: modal }));
    h(key({ ctrlKey: true, key: 'd', target: modal }));
    h(key({ ctrlKey: true, key: 'v', target: modal }));

    expect(elementActions.remove).not.toHaveBeenCalled();
    expect(elementActions.moveDown).not.toHaveBeenCalled();
    expect(elementActions.duplicate).not.toHaveBeenCalled();
    expect(clipboard.copyElement).not.toHaveBeenCalled();
    expect(clipboard.cutElement).not.toHaveBeenCalled();
    expect(clipboard.pasteElement).not.toHaveBeenCalled();
  });

  test('Delete in the canvas still deletes the selected block', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Delete', target: target('canvas') }));
    expect(elementActions.remove).toHaveBeenCalledOnce();
  });
});

describe('useKeyboardShortcuts scope: Esc, Ctrl+S, ignored events', () => {
  const t = (k: string) => k;
  const onSave = vi.fn();

  beforeEach(resetState);

  test('Esc and Ctrl+S work in chrome and on body', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    for (const where of [target('chrome'), bodyTarget]) {
      const e = key({ ctrlKey: true, key: 's', target: where });

      h(e);
      expect((e as any).preventDefault).toHaveBeenCalled();
      h(key({ key: 'Escape', target: where }));
    }

    expect(onSave).toHaveBeenCalledTimes(2);
    expect(storeActions.unselectedElement).toHaveBeenCalledTimes(2);
  });

  test('Delete and paste on body do nothing', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Delete', target: bodyTarget }));
    h(key({ ctrlKey: true, key: 'v', target: bodyTarget }));
    expect(elementActions.remove).not.toHaveBeenCalled();
    expect(clipboard.pasteElement).not.toHaveBeenCalled();
  });

  test('an already-handled or composing keydown is ignored', () => {
    storeActions.isSelected = true;
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();

    h(key({ key: 'Delete', defaultPrevented: true }));
    h(key({ key: 'Delete', isComposing: true }));
    h(key({ ctrlKey: true, key: 's', defaultPrevented: true }));
    expect(elementActions.remove).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  test('Ctrl+V with an empty internal clipboard is not defaultPrevented', () => {
    clipboard.hasClipboard.mockReturnValueOnce(false);
    useKeyboardShortcuts(t, () => [], onSave);
    const h = getHandler();
    const e = key({ ctrlKey: true, key: 'v' });

    h(e);
    expect((e as any).preventDefault).not.toHaveBeenCalled();
    expect(clipboard.pasteElement).not.toHaveBeenCalled();
  });
});
