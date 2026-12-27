// Whole-section and whole-page replacement: what "Save as global section", "Detach" and "Start from template" do.
// Each is one history step and answers with a result instead of throwing (see nodeActions.ts).
// Keep under 500 lines and every function under 80 (src/__tests__/size).

import { toRaw } from 'vue';
import { deepFindById } from '../core/treeUtils';
import { getRegisteredBlock } from '../core/PluginRegistry';
import { fail, type NodeFailure, type NodeResult } from './nodeActions';

const isNodeList = (nodes: unknown): nodes is Record<string, unknown>[] =>
  Array.isArray(nodes) &&
  nodes.every(node => node && typeof node === 'object' && typeof (node as any).identifier === 'string');

/** The first identifier of the nodes (or below them) that no plugin registers: such a replacement is refused whole. */
function unknownIdentifier(nodes: unknown[]): string | null {
  for (const node of nodes as Record<string, unknown>[]) {
    if (!getRegisteredBlock(node.identifier as string)) {
      return node.identifier as string;
    }

    const inner = Array.isArray(node.items) ? unknownIdentifier(node.items) : null;

    if (inner) {
      return inner;
    }
  }

  return null;
}

/** What is wrong with the nodes a replacement would write, or null. */
function nodesProblem(nodes: unknown): NodeFailure | null {
  if (!isNodeList(nodes)) {
    return fail('invalid-argument', 'Expected an array of nodes ({ identifier, ... }).');
  }

  const unknown = unknownIdentifier(nodes);

  return unknown ? fail('unknown-block', `No block is registered as "${unknown}".`) : null;
}

export const globalActions = {
  /**
   * Replace the top-level section `id` with `nodes` (in its place, in order): the reference that stands for a section
   * saved as global, or the copies a detached reference becomes. One undo step.
   */
  replaceSectionWith(id: string, nodes: unknown[]): NodeResult {
    const el = this.builderRef ? (deepFindById(this.builderRef.items(), String(id)) as any) : null;

    if (!el) {
      return fail(this.builderRef ? 'not-found' : 'no-page', `No block with id "${id}".`);
    }

    if (el.getParent?.()) {
      return fail('not-allowed', `The block "${id}" is not a top-level section.`);
    }

    const invalid = nodesProblem(nodes);
    const denied = invalid ?? this._denyEdit('remove', el) ?? this._denyEdit('insert', null);

    if (denied) {
      return denied;
    }

    const list = this.builderRef.items();
    const at = list.list().findIndex((item: any) => toRaw(item) === toRaw(el));

    list.removeById(el.getId());
    nodes.forEach((node, offset) => list.addByNameAt(at + offset, (node as any).identifier, node as any));

    if (this.selected?.id === el.getId()) {
      this.unselectedElement();
    }

    this.commitHistory('structural');

    return { ok: true, id: String(id), index: at, parentId: null };
  },

  /** Replace the whole page with `nodes` (a template). One undo step. */
  replacePageWith(nodes: unknown[]): NodeResult {
    if (!this.builderRef) {
      return fail('no-page', 'The editor has no page yet.');
    }

    const invalid = nodesProblem(nodes);
    const hasPage = this.builderRef.count() > 0;
    const denied = invalid ?? this._denyEdit('insert', null) ?? (hasPage ? this._denyEdit('remove', null) : null);

    if (denied) {
      return denied;
    }

    this.unselectedElement();
    this.builderRef.parse(nodes as never);
    this.commitHistory('structural');

    return { ok: true, id: null };
  }
};
