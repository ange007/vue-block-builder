// Global (shared) sections: a page holds a reference node, `{ identifier: 'global-section', data: { main: { ref } } }`,
// and the host hands the renderer the saved nodes of every global it references (docs/page-builder/backend-hooks.md).
// Pure helpers, no Vue: the renderer, the editor and the page templates share them.

import { v4 as uuidv4 } from 'uuid';

export const GLOBAL_SECTION = 'global-section';

/** Provided by the renderer and the editor: `() => the global-sections map` (read on render, so a new map is followed). */
export const PB_GLOBAL_SECTIONS_KEY = 'pb-global-sections';

/** Provided below a global's content: its blocks are a read-only view, never selectable in the editor. */
export const PB_IN_GLOBAL_KEY = 'pb-in-global-section';

/** Provided by the editor only: what the badge of a reference can do (edit the original, detach). */
export const PB_GLOBAL_EDITOR_KEY = 'pb-global-section-editor';

export interface IGlobalEditor {
  /** The name shown in the badge: from the host's list, else the key. */
  nameOf(key: string): string;
  /** The host handles `on-edit-global-section`. */
  canEdit(): boolean;
  edit(key: string): void;
  /** Detach is allowed (the permissions of this editor). */
  canDetach(element: unknown): boolean;
  detach(element: unknown): void;
}

/** What the host passes as `global-sections`: slug -> the nodes of that global section. */
export type GlobalSectionMap = Record<string, unknown[]>;

/** One entry of the editor's picker (`global-section-list`). */
export interface GlobalSectionListItem {
  key: string;
  name: string;
}

/** `on-save-global-section`: stores the nodes under a new global and answers its key. */
export type SaveGlobalSectionFn = (payload: { name: string; nodes: unknown[] }) => Promise<string> | string;

export interface PageTemplate {
  id: string;
  name: string;
  thumbnail?: string;
  schema: unknown[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The key a reference node points at; null for any other node (or a reference without one). */
export function globalRefOf(node: unknown): string | null {
  if (!isRecord(node) || node.identifier !== GLOBAL_SECTION) {
    return null;
  }

  const main = isRecord(node.data) ? node.data.main : null;
  const ref = isRecord(main) ? main.ref : null;

  return typeof ref === 'string' && ref !== '' ? ref : null;
}

/** The reference node for `key`. */
export function globalReferenceNode(key: string): Record<string, unknown> {
  return { identifier: GLOBAL_SECTION, data: { main: { ref: key } } };
}

/** The nodes of a global, or null when the map has none under that key (an empty list is a global with no content). */
export function globalNodesOf(map: GlobalSectionMap | null | undefined, ref: string | null): unknown[] | null {
  const nodes = ref && map && Object.prototype.hasOwnProperty.call(map, ref) ? map[ref] : null;

  return Array.isArray(nodes) ? nodes : null;
}

const cloneNodes = <T>(nodes: T[]): T[] => JSON.parse(JSON.stringify(nodes)) as T[];

function pruneRefs(nodes: unknown[]): unknown[] {
  return nodes
    .filter(node => !(isRecord(node) && node.identifier === GLOBAL_SECTION))
    .map(node => {
      if (isRecord(node) && Array.isArray(node.items)) {
        node.items = pruneRefs(node.items);
      }

      return node;
    });
}

/** A copy of the nodes without any reference inside: a global is expanded one level, never into another global. */
export function withoutGlobalRefs(nodes: unknown[]): unknown[] {
  return pruneRefs(cloneNodes(nodes));
}

function renew(nodes: unknown[]): void {
  for (const node of nodes) {
    if (!isRecord(node)) {
      continue;
    }

    if (typeof node.identifier === 'string') {
      node.id = uuidv4();
    }

    if (Array.isArray(node.items)) {
      renew(node.items);
    }
  }
}

/** A deep copy with a new id on every node: what a detached global or an applied template becomes. */
export function withFreshIds(nodes: unknown[]): unknown[] {
  const copy = cloneNodes(nodes);

  renew(copy);

  return copy;
}
