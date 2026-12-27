import { markRaw } from 'vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { isBrowser } from '../core/ssr';

/**
 * Element-contextual actions shared by ElementToolBar (topbar) and
 * ElementInfoBar (floating chip). All operate on the currently selected
 * element from `pageBuilderStore.selected`.
 */
export function useElementActions(t: (key: string, ...args: any[]) => string, getRootStructure?: () => any) {
  const store = usePageBuilderStore();

  const currentElement = () => store.selected?.element as any;

  const parentLocked = (): boolean => {
    const parent = currentElement()?.getParent?.();

    return typeof parent?.allowsManualChildInsertion === 'function' && parent.allowsManualChildInsertion() === false;
  };

  const canInsert = (): boolean => {
    const el = currentElement();

    return !!(
      store.isSelected &&
      store.can('insert', el) &&
      el?.canBeInserted() &&
      (typeof el?.allowsManualChildInsertion !== 'function' || el.allowsManualChildInsertion())
    );
  };

  const isMovable = (): boolean => {
    const el = currentElement();

    return !!(el && store.can('move', el) && typeof el.canBeMoved === 'function' && el.canBeMoved());
  };

  /** Delete is on offer: the parent allows it and the permissions do. */
  const canRemove = (): boolean => !parentLocked() && store.can('remove', currentElement());

  /** A copy goes next to the original, so it needs room in the parent. */
  const canDuplicate = (): boolean => store.can('insert', currentElement()?.getParent?.() ?? null);

  const canEdit = (): boolean => store.can('update', currentElement());

  const selectParent = (): void => {
    const el = currentElement();
    const parent = el?.getParent?.();

    if (!parent) {
      return;
    }

    // Patch directly — parent.view is the render component (e.g. Column),
    // not a PbElement, so routing through selectElement would resolve to
    // the grandparent's pb-element instead.
    store.$patch({
      isSelected: true,
      selected: {
        id: parent.getId(),
        element: markRaw(parent),
        vue: null
      }
    });
  };

  const _manipulate = (cb: (parentStructure: any, element: any) => any): any => {
    const el = currentElement();

    if (!el) {
      return;
    }

    const parent = el.getParent?.();
    const parentStructure = parent ? parent.getItems() : (getRootStructure?.() ?? null);

    if (!parentStructure) {
      return;
    }

    return cb(parentStructure, el);
  };

  const moveUp = (): void => {
    if (!store.can('move', currentElement())) {
      return;
    }

    _manipulate((ps, el) => ps.move(el.getIndex(), false, true));
    store.commitHistory('structural');
  };

  const moveDown = (): void => {
    if (!store.can('move', currentElement())) {
      return;
    }

    _manipulate((ps, el) => ps.move(el.getIndex(), true, true));
    store.commitHistory('structural');
  };

  const remove = (): void => {
    if (!isBrowser) {
      return;
    }

    // Children of a locked parent have a fixed structure; the keyboard shortcut and the layers-panel row
    // still reach here, so the lock is enforced in the action itself.
    if (parentLocked() || !store.can('remove', currentElement())) {
      return;
    }

    const el = currentElement();
    const title = el?.getTitle?.() ?? el?.getIdentifier?.() ?? t('page-builder.dialogs.before-remove.title');

    _manipulate((ps, el) => ps.delete(el.getIndex()));
    store.unselectedElement();
    store.commitHistory('structural');
    store.showNotice({
      message: `${t('page-builder.notice.removed')} ${title}`,
      undoAction: () => store.undo(),
      duration: 6000
    });
  };

  const stripIds = (s: any): any => {
    if (!s || typeof s !== 'object') {
      return s;
    }

    const out: any = { ...s };

    delete out.id;
    delete out.index;
    if (Array.isArray(out.items)) {
      out.items = out.items.map(stripIds);
    }

    return out;
  };

  const duplicate = (): void => {
    if (!canDuplicate()) {
      return;
    }

    _manipulate((ps, el) => {
      const struct = typeof el.toObject === 'function' ? el.toObject(true) : null;

      if (!struct) {
        return;
      }

      const cloned = stripIds(struct);
      const identifier = el.getIdentifier();

      // el.getIndex() is 1-based; addByNameAt is 0-based with clamp,
      // so passing the same value inserts directly after the original.
      ps.addByNameAt(el.getIndex(), identifier, cloned);
    });
    store.commitHistory('structural');
  };

  const edit = (): void => store.showOptionsPanel();
  const showCode = (): void => store.showCodeModal();
  const insert = (): void => store.showAddModal(['elements', 'blocks', 'sections']);

  return {
    currentElement,
    parentLocked,
    canInsert,
    isMovable,
    canRemove,
    canDuplicate,
    canEdit,
    selectParent,
    moveUp,
    moveDown,
    remove,
    duplicate,
    edit,
    showCode,
    insert
  };
}
