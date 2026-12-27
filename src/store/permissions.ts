// Per-editor permissions (the `permissions` prop). Enforced where the page changes - the store
// actions and the editor actions the UI and keyboard call - so a hidden button is never the only guard.
// Keep under 500 lines and every function under 80 (src/__tests__/size).

export interface EditorPermissions {
  /** false: nothing can be added (insert modal, paste, duplicate, `insert()`). */
  canInsert?: boolean;
  /** false: nothing can be removed (delete, cut, bulk delete, `remove()`). */
  canRemove?: boolean;
  /** false: nothing can be moved or dragged (`move()`, arrows, drag and drop). */
  canMove?: boolean;
  /** false: the Additional and Custom tabs (appearance, CSS, classes, JS) are hidden and their data is never written. */
  canEditStyles?: boolean;
  /** Blocks that are frozen with everything below them: no edit, move, remove, nor adding into them. */
  lockedIds?: string[];
  /** true: no change to the page at all. */
  readonly?: boolean;
}

export type EditAction = 'insert' | 'remove' | 'move' | 'update';

/** The data branches that are appearance and code, not content (sidebar tabs Additional and Custom). */
export const STYLE_DATA_KEYS = ['additional', 'custom'];

/** Only the known keys, with the right types: a bad value falls back to "allowed". */
export function normalizePermissions(input: unknown): EditorPermissions {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const out: EditorPermissions = {};

  for (const key of ['canInsert', 'canRemove', 'canMove', 'canEditStyles', 'readonly'] as const) {
    if (typeof raw[key] === 'boolean') {
      out[key] = raw[key] as boolean;
    }
  }

  if (Array.isArray(raw.lockedIds)) {
    out.lockedIds = raw.lockedIds.map(String);
  }

  return out;
}

const idOf = (el: any): string | null => (typeof el?.getId === 'function' ? String(el.getId()) : null);

/** Is the element, or something above it, locked? */
export function isLocked(perms: EditorPermissions, el: any): boolean {
  const locked = perms.lockedIds;

  if (!locked || locked.length === 0) {
    return false;
  }

  for (let node = el; node; node = node.getParent?.()) {
    const id = idOf(node);

    if (id !== null && locked.includes(id)) {
      return true;
    }
  }

  return false;
}

/** Is something below the element locked? (Removing the element would remove it too.) */
function holdsLocked(perms: EditorPermissions, el: any): boolean {
  const items = typeof el?.getItems === 'function' ? (el.getItems()?.list?.() ?? []) : [];

  return items.some((child: any) => (perms.lockedIds ?? []).includes(String(idOf(child))) || holdsLocked(perms, child));
}

const FLAG_OF_ACTION: Record<string, keyof EditorPermissions | undefined> = {
  insert: 'canInsert',
  remove: 'canRemove',
  move: 'canMove'
};

/**
 * Why the action is refused, or null when it is allowed. `element` is the block acted on (for
 * `insert`: the parent that would receive it, null = the page root); `data` is the payload of an
 * `update`.
 */
export function denyReason(
  perms: EditorPermissions,
  action: EditAction,
  element: any,
  data?: Record<string, unknown>
): string | null {
  if (perms.readonly) {
    return 'The editor is read-only.';
  }

  const flag = FLAG_OF_ACTION[action];

  if (flag && perms[flag] === false) {
    return `The ${action} action is not permitted in this editor.`;
  }

  if (element && isLocked(perms, element)) {
    return `The block "${idOf(element)}" is locked.`;
  }

  if (action === 'remove' && element && holdsLocked(perms, element)) {
    return `The block "${idOf(element)}" holds a locked block.`;
  }

  if (action === 'update' && perms.canEditStyles === false && data && STYLE_DATA_KEYS.some(key => key in data)) {
    return 'Editing styles is not permitted in this editor.';
  }

  return null;
}

/**
 * What of `data` may be written to the block: everything, the content without the style branches, or
 * null (nothing) when the block cannot be edited at all.
 */
export function editableData(
  perms: EditorPermissions,
  element: any,
  data: Record<string, unknown>
): Record<string, unknown> | null {
  if (denyReason(perms, 'update', element)) {
    return null;
  }

  if (perms.canEditStyles !== false) {
    return data;
  }

  const content = { ...data };

  STYLE_DATA_KEYS.forEach(key => delete content[key]);

  return content;
}

export const permissionActions = {
  setPermissions(permissions: unknown): void {
    this.permissions = normalizePermissions(permissions);
  },

  /** May this action be done (to this block)? The UI asks this to show or hide a control. */
  can(action: EditAction, element: any = null, data?: Record<string, unknown>): boolean {
    return denyReason(this.permissions ?? {}, action, element, data) === null;
  },

  /** May the style tabs (Additional, Custom) of the options sidebar be shown? */
  canEditStyles(): boolean {
    return this.permissions?.canEditStyles !== false && !this.permissions?.readonly;
  }
};
