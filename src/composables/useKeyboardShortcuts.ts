import { onMounted, onBeforeUnmount } from 'vue';
import { usePageBuilderStore } from '../store/usePageBuilderStore';
import { useElementActions } from './useElementActions';
import { useClipboard } from './useClipboard';

const INPUT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function isEditableTarget(el: EventTarget | null): boolean {
  if (!el || typeof (el as any).tagName !== 'string') {
    return false;
  }

  if (INPUT_TAGS.has((el as any).tagName)) {
    return true;
  }

  if ((el as any).isContentEditable) {
    return true;
  }

  return false;
}

type KeyScope = 'canvas' | 'chrome' | 'document';

/**
 * Where a keydown happened. The editor marks its canvas data-pb-scope="canvas" and its chrome
 * (toolbar, sidebars, status bar, teleported modals) data-pb-scope="chrome"; the nearest marked
 * ancestor of the event target decides. Targets on body/document count as 'document'. Anything
 * else (a host page's own fields and widgets) has no scope and the editor ignores the key.
 */
function resolveScope(target: EventTarget | null): KeyScope | null {
  const el = target as (Element & { nodeType?: number }) | null;

  if (el && typeof el.closest === 'function') {
    const marked = el.closest('[data-pb-scope]');

    if (marked) {
      const value = marked.getAttribute('data-pb-scope');

      return value === 'canvas' || value === 'chrome' ? value : null;
    }
  }

  const isRoot =
    !!el &&
    ((typeof window !== 'undefined' && (el as unknown) === window) ||
      el.nodeType === 9 ||
      el.tagName === 'BODY' ||
      el.tagName === 'HTML');

  return isRoot ? 'document' : null;
}

/**
 * Keyboard bindings. Ctrl/Cmd shortcuts are bound at page level and guarded by isEditableTarget() so they never
 * hijack native text editing; preventDefault() is reliable at page scope (Ctrl+D, Ctrl+S).
 *
 * Scope (data-pb-scope): Delete/Backspace, arrows, copy/cut/paste/duplicate act only when the key
 * is pressed in the canvas; undo/redo, Ctrl+K and "?" in the canvas or the editor chrome; Esc and
 * Ctrl+S also on body/document. A key pressed outside every scope is left alone. Ctrl+V is only
 * claimed (preventDefault) when the internal clipboard holds a block.
 *
 * Bindings:
 *  - Delete / Backspace : remove selected element
 *  - ArrowUp / ArrowDown: reorder selected element (when movable)
 *  - Ctrl/Cmd+Z         : undo        | Ctrl/Cmd+Shift+Z or Ctrl+Y : redo
 *  - Ctrl/Cmd+C / X / V : copy / cut / paste selected element
 *  - Ctrl/Cmd+D         : duplicate selected element
 *  - Ctrl/Cmd+S         : save (delegates to host onSave)
 *  - Ctrl/Cmd+K         : toggle command palette
 *  - "?" / Shift+/      : open keyboard-shortcuts help modal
 *  - Esc                : close command palette → close help → exit fullscreen → deselect
 */
export function useKeyboardShortcuts(
  t: (key: string) => string,
  getRootStructure: () => any,
  onSave: () => void,
  onHostShortcut?: (e: KeyboardEvent) => boolean
) {
  const store = usePageBuilderStore();
  const actions = useElementActions(t, getRootStructure);
  const clipboard = useClipboard(getRootStructure);

  function handleEscape() {
    if (store.commandPalette?.isShow) {
      store.hideCommandPalette();

      return;
    }

    if (store.shortcutsHelp?.isShow) {
      store.hideShortcutsHelp();

      return;
    }

    if (store.isFullscreen) {
      store.setFullscreen(false);

      return;
    }

    if (store.isSelected) {
      store.unselectedElement();
    }
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.defaultPrevented || e.isComposing) {
      return;
    }

    const scope = resolveScope(e.target);

    if (!scope) {
      return;
    }

    const inCanvas = scope === 'canvas';
    const inEditor = inCanvas || scope === 'chrome';
    const ctrl = e.ctrlKey || e.metaKey;

    // Ctrl/Cmd+S fires even in a text field (universal save muscle memory; it preventDefaults the browser save
    // dialog). Checked before the isEditableTarget() guard that every other binding stays behind.
    if (ctrl && e.key.toLowerCase() === 's') {
      e.preventDefault();
      onSave();

      return;
    }

    if (isEditableTarget(e.target)) {
      return;
    }

    // A shortcut of a host command: only in the canvas or the chrome, never while typing, and it wins
    // over the built-in keys it shares (the host registered it on purpose).
    if (inEditor && onHostShortcut?.(e)) {
      e.preventDefault();

      return;
    }

    if (e.key === 'Escape' && !ctrl) {
      handleEscape();

      return;
    }

    if (ctrl) {
      const key = e.key.toLowerCase();

      if (!inEditor) {
        return;
      }

      if (key === 'z') {
        e.preventDefault();

        if (e.shiftKey) {
          store.redo();
        } else {
          store.undo();
        }

        return;
      }

      if (key === 'y') {
        e.preventDefault();
        store.redo();

        return;
      }

      if (key === 'k') {
        e.preventDefault();
        store.toggleCommandPalette();

        return;
      }

      // The rest operate on the selected element.
      if (!inCanvas) {
        return;
      }

      if (store.isSelected) {
        if (key === 'c') {
          e.preventDefault();
          clipboard.copyElement();

          return;
        }

        if (key === 'x') {
          e.preventDefault();
          clipboard.cutElement();

          return;
        }

        if (key === 'd') {
          e.preventDefault();
          actions.duplicate();

          return;
        }
      }

      if (key === 'v' && clipboard.hasClipboard()) {
        e.preventDefault();
        clipboard.pasteElement();

        return;
      }

      return;
    }

    if ((e.key === 'Delete' || e.key === 'Backspace') && !ctrl && inCanvas) {
      // A layers-panel multi-selection has its own bulk-delete button (LayersPanel.deleteMultiSelected);
      // actions.remove() only targets store.selected and would delete just one of the N selected.
      if (store.multiSelected.length > 0 || !store.isSelected) {
        return;
      }

      e.preventDefault();
      actions.remove();

      return;
    }

    if (inCanvas && !e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      if (!store.isSelected || !actions.isMovable()) {
        return;
      }

      e.preventDefault();

      if (e.key === 'ArrowUp') {
        actions.moveUp();
      } else {
        actions.moveDown();
      }

      return;
    }

    if (inEditor && (e.key === '?' || (e.shiftKey && e.key === '/'))) {
      e.preventDefault();
      store.showShortcutsHelp();

      return;
    }
  }

  onMounted(() => {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeydown);
    }
  });

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeydown);
    }
  });
}
