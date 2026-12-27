// Programmatic page edits of the page builder store: insert, remove, move, update and select a
// node by id. They are what the host reaches through the editor ref (`insert()`, `remove()`, ...,
// see src/views/editor/publicApi.ts) and what the UI paths can share. Every edit that changes the
// page goes through the store's history, so it is one undo step, and every action returns a result
// (`{ ok: true, ... }` or `{ ok: false, code, message }`) instead of throwing.
//
// Keep this module under 500 lines and every function under 80 (src/__tests__/size).

import { markRaw, toRaw } from 'vue';
import { cloneDeep } from 'lodash-es';
import { deepFindById } from '../core/treeUtils';
import { getRegisteredBlock } from '../core/PluginRegistry';
import { saveComponentData as writeComponentData } from './data';
import { denyReason } from './permissions';

export type NodeErrorCode =
  'not-found' | 'unknown-block' | 'invalid-argument' | 'not-allowed' | 'permission-denied' | 'no-page';

export interface NodeFailure {
  ok: false;
  code: NodeErrorCode;
  message: string;
}

export interface NodeSuccess {
  ok: true;
  id: string | null;
  identifier?: string;
  index?: number;
  parentId?: string | null;
}

export type NodeResult = NodeSuccess | NodeFailure;

/** What `getSelected()` hands to the host: plain values, never the live element. */
export interface NodeInfo {
  id: string;
  identifier: string;
  parentId: string | null;
  /** Zero-based position among its siblings. */
  index: number;
  data: Record<string, unknown>;
}

export interface InsertOptions {
  parentId?: string | null;
  index?: number;
}

export interface MoveOptions {
  parentId?: string | null;
  index: number;
}

export const fail = (code: NodeErrorCode, message: string): NodeFailure => ({ ok: false, code, message });

/** The root list of the page, or null while no builder is bound. */
function rootList(store: any): any {
  return store.builderRef ? store.builderRef.items() : null;
}

/** The list a parent id stands for: null = the page root. A missing parent is a failure. */
function listFor(store: any, parentId: string | null | undefined): { list: any; parent: any } | NodeFailure {
  if (parentId === undefined || parentId === null) {
    return { list: rootList(store), parent: null };
  }

  const parent = deepFindById(rootList(store), String(parentId)) as any;

  if (!parent) {
    return fail('not-found', `No block with id "${parentId}" to insert into.`);
  }

  return { list: parent.getItems(), parent };
}

/** The list that holds an element: its parent's items, or the page root. */
function ownList(store: any, el: any): any {
  const parent = el.getParent?.();

  return parent ? parent.getItems() : rootList(store);
}

/** The element's zero-based position among its siblings. */
function positionOf(store: any, el: any): number {
  return ownList(store, el).list().indexOf(el);
}

/** Does `parent` accept new children at all (the same rules the insert modal applies)? */
function acceptsChildren(parent: any): boolean {
  if (!parent) {
    return true;
  }

  if (typeof parent.canBeInserted === 'function' && !parent.canBeInserted()) {
    return false;
  }

  if (typeof parent.allowsManualChildInsertion !== 'function' || parent.allowsManualChildInsertion()) {
    return true;
  }

  return typeof parent.getFreeContentSlots === 'function' && parent.getFreeContentSlots().length > 0;
}

/** Is `candidate` the element itself or somewhere below it? */
function isInside(el: any, candidate: any): boolean {
  for (let node = candidate; node; node = node.getParent?.()) {
    if (toRaw(node) === toRaw(el)) {
      return true;
    }
  }

  return false;
}

/** A node given by the host as JSON: its ids are dropped when they are already on the page. */
function schemaFor(store: any, input: unknown): { identifier: string; schema?: any } | NodeFailure {
  if (typeof input === 'string' && input !== '') {
    return { identifier: input };
  }

  const node = input as any;

  if (!node || typeof node !== 'object' || Array.isArray(node) || typeof node.identifier !== 'string') {
    return fail(
      'invalid-argument',
      'insert() expects a block identifier or a node ({ identifier, props, data, items }).'
    );
  }

  const schema = cloneDeep(node);

  if (schema.id !== undefined && deepFindById(rootList(store), String(schema.id))) {
    delete schema.id;
  }

  return { identifier: node.identifier, schema };
}

/** What is wrong with a move request itself (before permissions and the destination are looked at). */
function moveProblem(el: any, options: MoveOptions): NodeFailure | null {
  if (!options || typeof options.index !== 'number' || !Number.isFinite(options.index)) {
    return fail('invalid-argument', 'move() expects { index: number, parentId?: string }.');
  }

  if (typeof el.canBeMoved === 'function' && !el.canBeMoved()) {
    return fail('not-allowed', `The block "${el.getId()}" cannot be moved.`);
  }

  return null;
}

function nodeInfo(store: any, el: any): NodeInfo {
  return {
    id: el.getId(),
    identifier: el.getIdentifier(),
    parentId: el.getParent?.()?.getId?.() ?? null,
    index: positionOf(store, el),
    data: cloneDeep(el.getAllData?.() ?? {})
  };
}

/** Drop the selection (and multi-selection entries) when it points into a removed element. */
function releaseSelection(store: any, el: any): void {
  if (store.selected?.element && isInside(el, store.selected.element)) {
    store.unselectedElement();
  }

  if (store.multiSelected?.length) {
    store.multiSelected = store.multiSelected.filter((entry: any) => !isInside(el, entry.element));
  }
}

export const nodeActions = {
  /** The selected node as plain values, null when nothing is selected. */
  getSelectedNode(): NodeInfo | null {
    const el = this.selected?.element;

    return el && this.builderRef ? nodeInfo(this, el) : null;
  },

  /** Select a block by id, or clear the selection with `null`. */
  selectNode(id: string | null): NodeResult {
    if (!this.builderRef) {
      return fail('no-page', 'The editor has no page yet.');
    }

    if (id === null || id === undefined) {
      this.unselectedElement();

      return { ok: true, id: null };
    }

    const el = deepFindById(rootList(this), String(id)) as any;

    if (!el) {
      return fail('not-found', `No block with id "${id}".`);
    }

    if (typeof el.canBeSelected === 'function' && !el.canBeSelected()) {
      return fail('not-allowed', `The block "${id}" cannot be selected.`);
    }

    this.multiSelected = [];
    this.isSelected = true;
    this.selected = { id: el.getId(), element: markRaw(el), vue: null as any };

    return { ok: true, id: el.getId() };
  },

  /**
   * Insert a block (by identifier, or a node as JSON) into `parentId` (the page root when omitted)
   * at the zero-based `index` (appended when omitted or too large). One undo step.
   */
  insertNode(input: unknown, options: InsertOptions = {}): NodeResult {
    if (!this.builderRef) {
      return fail('no-page', 'The editor has no page yet.');
    }

    const parsed = schemaFor(this, input);

    if ('ok' in parsed) {
      return parsed;
    }

    if (!getRegisteredBlock(parsed.identifier)) {
      return fail('unknown-block', `No block is registered as "${parsed.identifier}".`);
    }

    const target = listFor(this, options.parentId);

    if ('ok' in target) {
      return target;
    }

    const denied = this._denyEdit('insert', target.parent);

    if (denied) {
      return denied;
    }

    if (!acceptsChildren(target.parent)) {
      return fail('not-allowed', `The block "${options.parentId}" does not accept new children.`);
    }

    const count = target.list.count();
    const at =
      typeof options.index === 'number' && Number.isFinite(options.index)
        ? Math.max(0, Math.min(Math.floor(options.index), count))
        : count;
    const created = target.list.addByNameAt(at, parsed.identifier, parsed.schema);

    if (!created) {
      return fail('unknown-block', `The block "${parsed.identifier}" could not be created.`);
    }

    if (target.parent && typeof created.canBeInsertedInto === 'function' && !created.canBeInsertedInto(target.parent)) {
      target.list.removeById(created.getId());

      return fail('not-allowed', `"${parsed.identifier}" cannot be placed inside "${options.parentId}".`);
    }

    this.commitHistory('structural');

    return {
      ok: true,
      id: created.getId(),
      identifier: parsed.identifier,
      index: at,
      parentId: target.parent ? target.parent.getId() : null
    };
  },

  /** Remove a block (and what it holds). One undo step. */
  removeNode(id: string): NodeResult {
    const el = this.builderRef ? (deepFindById(rootList(this), String(id)) as any) : null;

    if (!el) {
      return fail(this.builderRef ? 'not-found' : 'no-page', `No block with id "${id}".`);
    }

    const denied = this._denyEdit('remove', el);

    if (denied) {
      return denied;
    }

    const parent = el.getParent?.();

    if (parent && typeof parent.allowsManualChildInsertion === 'function' && !parent.allowsManualChildInsertion()) {
      return fail('not-allowed', `The block "${id}" belongs to a fixed structure and cannot be removed.`);
    }

    const parentId = parent?.getId?.() ?? null;
    const index = positionOf(this, el);

    ownList(this, el).removeById(el.getId());
    releaseSelection(this, el);
    this.commitHistory('structural');

    return { ok: true, id: String(id), index, parentId };
  },

  /**
   * Move a block to the zero-based `index` among the children of `parentId` (its current parent
   * when omitted; `null` = the page root). One undo step.
   */
  moveNode(id: string, options: MoveOptions): NodeResult {
    const el = this.builderRef ? (deepFindById(rootList(this), String(id)) as any) : null;

    if (!el) {
      return fail(this.builderRef ? 'not-found' : 'no-page', `No block with id "${id}".`);
    }

    const invalid = moveProblem(el, options);

    if (invalid) {
      return invalid;
    }

    const denied = this._denyEdit('move', el);

    if (denied) {
      return denied;
    }

    const currentParent = el.getParent?.() ?? null;
    const parentId = options.parentId === undefined ? (currentParent?.getId?.() ?? null) : options.parentId;
    const target = listFor(this, parentId);

    return 'ok' in target ? target : this._relocate(el, target, currentParent, options.index);
  },

  /** The re-parenting half of `moveNode`: checks the destination, then rebuilds both lists. */
  _relocate(el: any, target: { list: any; parent: any }, currentParent: any, index: number): NodeResult {
    const reparent = toRaw(target.parent) !== toRaw(currentParent);

    if (reparent) {
      const destination = target.parent ? this._denyEdit('insert', target.parent) : null;

      if (destination) {
        return destination;
      }

      if (
        isInside(el, target.parent) ||
        !acceptsChildren(target.parent) ||
        (target.parent && el.canBeInsertedInto?.(target.parent) === false)
      ) {
        return fail('not-allowed', 'The block cannot be moved there.');
      }
    }

    const source = ownList(this, el);

    source.removeById(el.getId());

    const siblings = reparent ? [...target.list.list()] : [...source.list()];
    const at = Math.max(0, Math.min(Math.floor(index), siblings.length));

    siblings.splice(at, 0, el);
    target.list.set(siblings);

    this.commitHistory('structural');

    return {
      ok: true,
      id: el.getId(),
      index: at,
      parentId: target.parent ? target.parent.getId() : null
    };
  },

  /**
   * Merge `data` into a block's data (`{ main: {...}, additional: {...}, custom: {...} }`, like the
   * sidebar writes it; arrays replace). One undo step.
   */
  updateNode(id: string, data: Record<string, unknown>): NodeResult {
    const el = this.builderRef ? (deepFindById(rootList(this), String(id)) as any) : null;

    if (!el) {
      return fail(this.builderRef ? 'not-found' : 'no-page', `No block with id "${id}".`);
    }

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return fail('invalid-argument', 'update() expects an object of data, like { main: { title: "..." } }.');
    }

    const denied = this._denyEdit('update', el, data);

    if (denied) {
      return denied;
    }

    writeComponentData(this, { id: el.getId(), element: el } as any, data);
    this.commitHistory('data');

    return { ok: true, id: el.getId() };
  },

  /**
   * Whether a page edit is refused: null = allowed. The permission rules live in
   * src/store/permissions.ts; this is the seam the store's other actions share.
   */
  _denyEdit(
    action: 'insert' | 'remove' | 'move' | 'update',
    element: any,
    data?: Record<string, unknown>
  ): NodeFailure | null {
    const reason = denyReason(this.permissions ?? {}, action, element, data);

    return reason ? fail('permission-denied', reason) : null;
  }
};
