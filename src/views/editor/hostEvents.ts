// The editor events a host listens to: `ready`, `select`, `change`, `error`
// (docs/page-builder/events.md, "Editor events"). `ctx` is the Editor component instance.
import { currentSeq } from '../../store/history';
import { unreadableBlocks } from '../../core/unreadableBlocks';
import { EXPOSED_EDITOR_METHODS } from './publicApi';

/** Debounce window of the `change` event (ms): a burst of edits collapses into one event. */
export const CHANGE_EMIT_DEBOUNCE_MS = 300;

/**
 * The editor API as plain functions bound to the editor (what the ref exposes): the `ready` payload,
 * the slot scope and the `ctx` of a host command.
 */
export function editorApi(ctx: any): Record<string, (...args: any[]) => any> {
  const api: Record<string, (...args: any[]) => any> = {};

  for (const name of EXPOSED_EDITOR_METHODS) {
    api[name] = (...args: any[]) => ctx[name](...args);
  }

  return api;
}

/**
 * `change`: the page moved on - an edit, undo/redo, a restore, or the saved marker (a save made the
 * page clean). Debounced; carries what the host needs to react without asking again.
 * Returns the function that stops the watch and drops a pending event.
 */
function watchChanges(ctx: any): () => void {
  const store = ctx.pageBuilderStore as any;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const stop = ctx.$watch(
    () => `${currentSeq(store.history)}:${store.isDirty}`,
    () => {
      if (timer) {
        clearTimeout(timer);
      }

      timer = setTimeout(() => {
        timer = null;
        ctx.$emit('change', { isDirty: !!store.isDirty, page: ctx.builder.toArray() ?? [] });
      }, CHANGE_EMIT_DEBOUNCE_MS);
    }
  );

  return () => {
    stop();

    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };
}

/** The history is bound to the page: tell the host the editor is ready, then start the `change` watch. */
export function announceReady(ctx: any): void {
  if (ctx.hostEventsStop) {
    return;
  }

  ctx.hostEventsStop = watchChanges(ctx);
  ctx.$emit('ready', editorApi(ctx));

  const unreadable = unreadableBlocks(ctx.builder.items());

  if (unreadable.length > 0) {
    ctx.$emit('error', {
      code: 'unreadable-blocks',
      message: `The page holds blocks this build cannot read: ${unreadable.join(', ')}.`,
      source: 'editor',
      ids: unreadable
    });
  }
}

/** Unmount: stop the `change` watch and its pending event. */
export function stopHostEvents(ctx: any): void {
  if (typeof ctx.hostEventsStop === 'function') {
    ctx.hostEventsStop();
  }

  ctx.hostEventsStop = null;
}

/** A Vue error raised below the editor is reported to the host; it still reaches Vue's own handler. */
export function reportComponentError(ctx: any, error: unknown): void {
  ctx.$emit('error', {
    code: 'component-error',
    message: error instanceof Error ? error.message : String(error),
    source: 'component',
    error
  });
}

/** What a host command's `run` / `when` receive: the slot scope plus the selected block's description. */
export function commandContext(ctx: any): Record<string, unknown> {
  return { ...hostSlotScope(ctx), selected: ctx.pageBuilderStore.getSelectedNode() };
}

/**
 * The scope of the editor's host slots (`toolbar-start`, `toolbar-end`, `sidebar-top`,
 * `sidebar-bottom`, `empty-canvas`): the editor API, what is selected and the state a host
 * control reacts to (`readonly`, `canInsert` and the `permissions` of this editor among them), and
 * `openInsert()` to open the insert modal at the page root.
 */
export function hostSlotScope(ctx: any): Record<string, unknown> {
  const store = ctx.pageBuilderStore as any;

  return {
    editor: editorApi(ctx),
    selectedId: store.selected?.id ?? null,
    isDirty: !!store.isDirty,
    canUndo: !!store.canUndo,
    canRedo: !!store.canRedo,
    isPreview: !!store.isPreviewMode,
    pageEmpty: ctx.builder.count() === 0,
    readonly: !!store.permissions?.readonly,
    canInsert: store.can('insert', null),
    permissions: { ...store.permissions },
    openInsert: (types: string[] = ['sections']) =>
      store.showAddModal(types, { atRoot: true, atIndex: ctx.builder.count() })
  };
}
