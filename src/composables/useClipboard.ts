import { ref } from 'vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';

const STORAGE_KEY = 'pb_clipboard';

export interface ClipboardEntry {
  identifier: string;
  struct: Record<string, any>;
}

// Module-level reactive state — shared across all composable instances
const _clipboard = ref<ClipboardEntry | null>(null);

export function _testResetClipboard(): void {
  _clipboard.value = null;
}

function _stripIds(s: any): any {
  if (!s || typeof s !== 'object') {
    return s;
  }

  const out: any = { ...s };

  delete out.id;
  delete out.index;
  if (Array.isArray(out.items)) {
    out.items = out.items.map(_stripIds);
  }

  return out;
}

function _readFromStorage(): ClipboardEntry | null {
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY);

    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function _writeToStorage(entry: ClipboardEntry | null): void {
  try {
    if (typeof localStorage === 'undefined') {
      return;
    }

    if (entry) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // quota exceeded or private browsing — ignore
  }
}

export function useClipboard(getRootStructure: () => any) {
  const store = usePageBuilderStore();

  const hasClipboard = (): boolean => {
    if (_clipboard.value) {
      return true;
    }

    const stored = _readFromStorage();

    if (stored) {
      _clipboard.value = stored;
    }

    return !!_clipboard.value;
  };

  const copyElement = (): void => {
    const el = store.selected?.element as any;

    if (!el) {
      return;
    }

    const struct = typeof el.toObject === 'function' ? el.toObject(true) : null;

    if (!struct) {
      return;
    }

    const entry: ClipboardEntry = {
      identifier: el.getIdentifier(),
      struct: _stripIds(struct)
    };

    _clipboard.value = entry;
    _writeToStorage(entry);
  };

  const cutElement = (): void => {
    const el = store.selected?.element as any;

    if (!el || !store.can('remove', el)) {
      return;
    }

    copyElement();
    const parent = el.getParent?.();
    const parentStructure = parent ? parent.getItems() : (getRootStructure() ?? null);

    if (!parentStructure) {
      return;
    }

    parentStructure.delete(el.getIndex());
    store.unselectedElement();
    store.commitHistory('structural');
  };

  /** A paste lands in the parent of the selection (the page root without one): the permissions decide. */
  const mayPasteNextTo = (selected: any): boolean => store.can('insert', selected?.getParent?.() ?? null);

  const pasteElement = (): void => {
    let entry = _clipboard.value;

    if (!entry) {
      entry = _readFromStorage();
      if (entry) {
        _clipboard.value = entry;
      }
    }

    if (!entry) {
      return;
    }

    const selected = store.selected?.element as any;
    let parentStructure: any;
    let insertAt: number;

    if (selected) {
      const parent = selected.getParent?.();

      parentStructure = parent ? parent.getItems() : (getRootStructure() ?? null);
      insertAt = selected.getIndex(); // insert after selected (1-based → inserts after)
    } else {
      parentStructure = getRootStructure();
      insertAt = parentStructure ? (parentStructure.count?.() ?? 0) : 0;
    }

    if (!parentStructure || !mayPasteNextTo(selected)) {
      return;
    }

    parentStructure.addByNameAt(insertAt, entry.identifier, entry.struct);
    store.commitHistory('structural');
  };

  return {
    hasClipboard,
    copyElement,
    cutElement,
    pasteElement
  };
}
