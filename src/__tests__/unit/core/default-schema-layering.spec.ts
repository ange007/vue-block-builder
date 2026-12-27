import { describe, it, expect, beforeEach } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import Statistics from '../../../sections/Statistics';

type TRow = Record<string, unknown>;

const section = (main: Record<string, unknown>): Statistics => new Statistics(undefined, { data: { main } } as never);
const stats = (saved: unknown): TRow[] => section({ stats: saved }).getData('main.stats') as TRow[];

beforeEach(() => {
  clearRegistry();
  registerPlugin({ name: 'test:default-schema-layering', sections: [Statistics] as never[] });
});

describe('a saved schema layered on the default schema', () => {
  it('a saved list shorter than the default one keeps only its own rows', () => {
    expect(stats([{ value: '7', label: 'Cities' }])).toEqual([{ value: '7', label: 'Cities' }]);
  });

  it('a saved row does not take fields from the default row that stood at its place', () => {
    const [row] = stats([{ value: '7', label: 'Cities' }]);

    expect(row.icon).toBeUndefined();
    expect(row.color).toBeUndefined();
  });

  it('a list saved empty stays empty', () => {
    expect(stats([])).toEqual([]);
  });

  it('a schema that names no list gets the default one', () => {
    const rows = section({ columns: 2 }).getData('main.stats') as TRow[];

    expect(rows.map(row => row.value)).toEqual(['100+', '5+', '99%', '24/7']);
  });

  it('a default the saved data leaves out survives next to the saved values', () => {
    const partial = section({ columns: 2 });

    expect(partial.getData('main.columns')).toBe(2);
    expect(partial.getData('main.card-variant')).toBe('filled');
  });
});
