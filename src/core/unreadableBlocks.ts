import type { SchemaElementList } from './SchemaParser';

/**
 * Walk a SchemaElementList and every nested list (via each item's getItems()),
 * collecting the identifiers recorded on each level's parseErrors.
 * Root-level errors come first, then deeper levels in list order.
 */
export function unreadableBlocks(list: SchemaElementList): string[] {
  const out: string[] = [];

  for (const err of (list as any).parseErrors ?? []) {
    if (err.identifier) {
      out.push(err.identifier);
    }
  }

  for (const item of list.list()) {
    const children = item.getItems?.();

    if (children) {
      out.push(...unreadableBlocks(children));
    }
  }

  return out;
}
