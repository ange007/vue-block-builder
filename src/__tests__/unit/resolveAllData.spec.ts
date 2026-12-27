import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('../../core/PageBuilder', () => {
  const mockList = vi.fn().mockReturnValue([]);
  const mockParse = vi.fn();

  return { default: vi.fn().mockImplementation(() => ({ parse: mockParse, list: mockList })) };
});

import { resolveAllData } from '../../core/resolveAllData';
import PageBuilder from '../../core/PageBuilder';

describe('resolveAllData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('returns ResolvedPageData shape', async () => {
    const result = await resolveAllData([]);

    expect(result).toHaveProperty('structure');
    expect(Array.isArray(result.structure)).toBe(true);
  });

  test('calls builder.parse with schema when no resolvers', async () => {
    const schema = [{ identifier: 'header' }];

    await resolveAllData(schema);
    const instance = (PageBuilder as any).mock.results[0].value;

    expect(instance.parse).toHaveBeenCalledWith(schema);
  });

  test('resolver called for matching identifier', async () => {
    const item = { identifier: 'header', data: {} };
    const resolver = vi.fn().mockResolvedValue({ extra: 'value' });

    await resolveAllData([item], { header: resolver });
    expect(resolver).toHaveBeenCalledWith(item);
  });

  test('resolver merges extra data into schema item', async () => {
    const item = { identifier: 'hero', data: {} };
    const resolver = vi.fn().mockResolvedValue({ resolved: true });

    await resolveAllData([item], { hero: resolver });
    const instance = (PageBuilder as any).mock.results[0].value;

    expect(instance.parse).toHaveBeenCalledWith([{ identifier: 'hero', data: {}, resolved: true }]);
  });

  test('resolver not called for unmatched identifier', async () => {
    const item = { identifier: 'text' };
    const resolver = vi.fn();

    await resolveAllData([item], { hero: resolver });
    expect(resolver).not.toHaveBeenCalled();
  });

  test('multiple items resolved independently', async () => {
    const items = [{ identifier: 'a' }, { identifier: 'b' }, { identifier: 'c' }];
    const rA = vi.fn().mockResolvedValue({ x: 1 });
    const rB = vi.fn().mockResolvedValue({ y: 2 });

    await resolveAllData(items, { a: rA, b: rB });
    expect(rA).toHaveBeenCalledWith({ identifier: 'a' });
    expect(rB).toHaveBeenCalledWith({ identifier: 'b' });
  });
});
