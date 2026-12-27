/**
 * The methods `<pb-editor>` (and `<page-builder>`) expose to the host through a template ref.
 * See docs/page-builder/events.md, "Methods (template ref)" and docs/page-builder/host-api.md.
 * They are `this`-based so Editor.vue can spread them into its `methods`; `this` is the editor
 * instance.
 */
import { runSave } from './save';
import type { InsertOptions, MoveOptions, NodeInfo, NodeResult } from '../../store/nodeActions';

/** The names reachable through the ref (`expose`). Everything else of the editor stays internal. */
export const EXPOSED_EDITOR_METHODS = [
  'save',
  'undo',
  'redo',
  'getPage',
  'setPage',
  'isDirty',
  'select',
  'getSelected',
  'insert',
  'remove',
  'move',
  'update'
];

/** The slots of the editor chrome a host fills in (forwarded by `<page-builder>`, see host-api.md). */
export const EDITOR_SLOTS = ['toolbar-start', 'toolbar-end', 'sidebar-top', 'sidebar-bottom', 'empty-canvas'];

/** A failed page edit is also reported as a non-fatal `error` event. */
function reported(ctx: any, result: NodeResult): NodeResult {
  if ('code' in result) {
    ctx.$emit('error', { code: result.code, message: result.message, source: 'api' });
  }

  return result;
}

export const publicEditorMethods = {
  /** Save as the toolbar button does (validation, `save-handler`, `saved` / `save-error`). Resolves when it is over. */
  save(this: any): Promise<void> {
    return runSave(this);
  },

  /** One step back / forward in the history; no-op at the ends. */
  undo(this: any): void {
    this.pageBuilderStore.undo();
  },

  redo(this: any): void {
    this.pageBuilderStore.redo();
  },

  /** The page as JSON (what `save` hands to the host as `schema`). */
  getPage(this: any): any[] {
    return this.builder.toArray() ?? [];
  },

  /** Replace the page (an array of nodes, like the `schema` prop) and record it as an undoable step. */
  setPage(this: any, page: any[]): void {
    if (!Array.isArray(page)) {
      throw new TypeError('[page-builder] setPage() expects an array of nodes.');
    }

    this.builder.parse(page);
    this.pageBuilderStore.commitHistory('structural');
  },

  /** True when the page has changes that are not saved. */
  isDirty(this: any): boolean {
    return !!this.pageBuilderStore.isDirty;
  },

  /** Select the block with this id, or clear the selection with `null`. */
  select(this: any, id: string | null): NodeResult {
    return reported(this, this.pageBuilderStore.selectNode(id));
  },

  /** The selected block as `{ id, identifier, parentId, index, data }`, or null. */
  getSelected(this: any): NodeInfo | null {
    return this.pageBuilderStore.getSelectedNode();
  },

  /** Insert a block (identifier, or a node as JSON) into `parentId` (page root by default) at `index`. */
  insert(this: any, identifierOrNode: string | Record<string, unknown>, options: InsertOptions = {}): NodeResult {
    return reported(this, this.pageBuilderStore.insertNode(identifierOrNode, options));
  },

  /** Remove the block with this id. */
  remove(this: any, id: string): NodeResult {
    return reported(this, this.pageBuilderStore.removeNode(id));
  },

  /** Move a block to `index` among the children of `parentId` (its own parent by default). */
  move(this: any, id: string, options: MoveOptions): NodeResult {
    return reported(this, this.pageBuilderStore.moveNode(id, options));
  },

  /** Merge `data` into the block's data. */
  update(this: any, id: string, data: Record<string, unknown>): NodeResult {
    return reported(this, this.pageBuilderStore.updateNode(id, data));
  }
};

/** What `<page-builder>` answers in render mode, where there is no editor behind the ref. */
const RENDER_MODE_ANSWERS: Record<string, () => unknown> = {
  save: () => Promise.resolve(),
  getPage: () => [],
  isDirty: () => false,
  getSelected: () => null,
  select: () => ({ ok: false, code: 'no-page', message: 'There is no editor in render mode.' }),
  insert: () => ({ ok: false, code: 'no-page', message: 'There is no editor in render mode.' }),
  remove: () => ({ ok: false, code: 'no-page', message: 'There is no editor in render mode.' }),
  move: () => ({ ok: false, code: 'no-page', message: 'There is no editor in render mode.' }),
  update: () => ({ ok: false, code: 'no-page', message: 'There is no editor in render mode.' })
};

/**
 * The methods of `<page-builder>` (Index.vue): each one calls the editor behind `ref="editor"`, and
 * in render mode answers with an empty value.
 */
export function editorForwarders(): Record<string, (...args: any[]) => unknown> {
  const methods: Record<string, (...args: any[]) => unknown> = {};

  for (const name of EXPOSED_EDITOR_METHODS) {
    methods[name] = function (this: any, ...args: any[]): unknown {
      const editor = this.$refs.editor;

      return typeof editor?.[name] === 'function' ? editor[name](...args) : RENDER_MODE_ANSWERS[name]?.();
    };
  }

  return methods;
}
