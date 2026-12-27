import type { IBaseElement, IBaseSchemaElement } from './interfaces';

/**
 * The rows of a data source as the children of a section: one `childIdentifier` child per row, the row in its
 * `data.main`. Only the section's rows are replaced; its slot children (a title, a subtitle: anything with a role)
 * stay. Returns the new children with their rows, for a section that finishes each one itself.
 */
export function replaceRows(
  element: IBaseElement,
  childIdentifier: string,
  rows: unknown[]
): Array<{ child: IBaseSchemaElement; row: Record<string, unknown> }> {
  const items = element.getItems();
  const added: Array<{ child: IBaseSchemaElement; row: Record<string, unknown> }> = [];

  const slots = items.list().filter(item => item.getProp('role'));

  items.clear();

  if (slots.length > 0) {
    items.set(slots);
  }

  for (const row of rows) {
    if (!row || typeof row !== 'object') {
      continue;
    }

    const child = items.addByName(childIdentifier, { data: { main: row } } as never);

    if (child) {
      added.push({ child, row: row as Record<string, unknown> });
    }
  }

  return added;
}

/**
 * Default apply for `mode='items'`: one composed child per row, filled into its data.main. The rows replace the
 * section's rows only: its own slot children (a title, a subtitle: anything with a role) stay.
 */
export function applyItems(element: IBaseElement, childIdentifier: string, data: any): void {
  if (!Array.isArray(data)) {
    console.warn('[PB][DataSource] mode="items" expected array, got:', typeof data);

    return;
  }

  replaceRows(element, childIdentifier, data);
}

/** Default apply for `mode='single'`: deep-merges the response object into element.data.main. */
export function applySingle(element: IBaseElement, data: any): void {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    console.warn('[PB][DataSource] mode="single" expected object, got:', typeof data);

    return;
  }

  element.setData({ main: data });
}
