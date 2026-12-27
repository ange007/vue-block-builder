import type { IBaseSchemaElement } from './interfaces';

/** Finds an element by id, depth-first via getItems().list(). */
export function deepFindById(
  items: Iterable<IBaseSchemaElement> | { list?: () => IBaseSchemaElement[] } | null | undefined,
  id: string
): IBaseSchemaElement | null {
  if (!items) {
    return null;
  }

  let arr: IBaseSchemaElement[] = [];

  if (typeof (items as any).list === 'function') {
    arr = (items as any).list();
  } else if (Array.isArray(items)) {
    arr = items as IBaseSchemaElement[];
  } else if (typeof (items as any)[Symbol.iterator] === 'function') {
    arr = Array.from(items as Iterable<IBaseSchemaElement>);
  }

  for (const item of arr) {
    if (!item) {
      continue;
    }

    if (item.getId && item.getId() === id) {
      return item;
    }

    if (typeof item.getItemsCount === 'function' && item.getItemsCount() > 0) {
      const inner = item.getItems?.();

      if (inner) {
        const found = deepFindById(inner, id);

        if (found) {
          return found;
        }
      }
    }
  }

  return null;
}

/**
 * Walk the tree depth-first, invoking `cb(node, depth, parent)` for each.
 * Return false from `cb` to stop recursion into a node's children.
 */
export function walkTree(
  items: Iterable<IBaseSchemaElement> | { list?: () => IBaseSchemaElement[] } | null | undefined,
  cb: (node: IBaseSchemaElement, depth: number, parent: IBaseSchemaElement | null) => void | boolean,
  depth = 0,
  parent: IBaseSchemaElement | null = null
): void {
  if (!items) {
    return;
  }

  let arr: IBaseSchemaElement[] = [];

  if (typeof (items as any).list === 'function') {
    arr = (items as any).list();
  } else if (Array.isArray(items)) {
    arr = items as IBaseSchemaElement[];
  } else if (typeof (items as any)[Symbol.iterator] === 'function') {
    arr = Array.from(items as Iterable<IBaseSchemaElement>);
  }

  for (const item of arr) {
    if (!item) {
      continue;
    }

    const cont = cb(item, depth, parent);

    if (cont === false) {
      continue;
    }

    if (typeof item.getItemsCount === 'function' && item.getItemsCount() > 0) {
      const inner = item.getItems?.();

      if (inner) {
        walkTree(inner, cb, depth + 1, item);
      }
    }
  }
}
