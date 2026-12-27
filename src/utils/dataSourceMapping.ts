const segments = (path: string): string[] => path.split('.').filter(Boolean);

const readPath = (source: unknown, path: string): unknown =>
  segments(path).reduce<unknown>(
    (node, key) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined),
    source
  );

function writePath(target: Record<string, unknown>, path: string, value: unknown): void {
  const keys = segments(path);
  let node = target;

  keys.slice(0, -1).forEach(key => {
    const next = node[key];

    node[key] = next && typeof next === 'object' ? { ...(next as Record<string, unknown>) } : {};
    node = node[key] as Record<string, unknown>;
  });
  node[keys[keys.length - 1]] = value;
}

/** One mapping row: read `from` (a dotted path) from a source row and write it to the item field `to`. */
export interface IDataSourceMappingRow {
  from: string;
  to: string;
}

/**
 * The mapping an author saved in the data-source tab (`[{ from, to }]`), or a hand-written `{ from: to }` object in
 * a schema. Rows with an empty side are dropped.
 */
export function normalizeMapping(raw: unknown): IDataSourceMappingRow[] {
  const rows: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.entries(raw as Record<string, unknown>).map(([from, to]) => ({ from, to }))
      : [];

  return rows
    .map(row => ({
      from: String((row as any)?.from ?? '').trim(),
      to: String((row as any)?.to ?? '').trim()
    }))
    .filter(row => row.from !== '' && row.to !== '');
}

/**
 * A copy of the row with each mapped field written under its item name. A mapped field wins over a source field
 * of the same name; fields the mapping does not mention pass through; a source field the row lacks writes nothing.
 */
export function mapRow(row: Record<string, unknown>, mapping: IDataSourceMappingRow[]): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row };

  for (const { from, to } of mapping) {
    const value = readPath(row, from);

    if (value !== undefined) {
      writePath(out, to, value);
    }
  }

  return out;
}

/**
 * The array payload with every object row mapped; anything else, or an empty mapping, is returned as it is. A
 * `single` section takes one object, which is mapped the same way (the `to` names are keys of the section's settings).
 */
export function mapPayload(payload: unknown, mapping: IDataSourceMappingRow[], single = false): unknown {
  if (!mapping.length) {
    return payload;
  }

  if (single) {
    return payload && typeof payload === 'object' && !Array.isArray(payload)
      ? mapRow(payload as Record<string, unknown>, mapping)
      : payload;
  }

  if (!Array.isArray(payload)) {
    return payload;
  }

  return payload.map(row => (row && typeof row === 'object' ? mapRow(row as Record<string, unknown>, mapping) : row));
}
