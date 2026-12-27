import { describe, test, expect, vi } from 'vitest';

vi.mock('../../../components/PbElement.vue', () => ({ default: {} }));
// The source imports from 'vue', NOT 'vue-demi' (206 imports, 0 from vue-demi across this
// package). Mocking 'vue-demi' mocked a module nothing imports, so the real implementation ran
// and the stubs below were never in effect.
vi.mock('vue', async () => {
  const actual = await vi.importActual<any>('vue');

  return { ...actual, getCurrentInstance: () => null };
});

import { useBlock } from '../../../composables/useBlock';

function makeElement(overrides: Record<string, any> = {}) {
  return {
    initForView: vi.fn(),
    getItems: () => ({ list: () => [], set: vi.fn() }),
    getProp: vi.fn(),
    getData: vi.fn().mockReturnValue(undefined),
    readStyles: vi.fn().mockReturnValue({}),
    ...overrides
  } as any;
}

describe('useBlock — readClasses', () => {
  test('delegates to element.readClasses()', () => {
    const element = makeElement({ readClasses: () => ['pb-card-hover-lift'] });
    const block = useBlock({ id: '1', element });

    expect(block.readClasses()).toEqual(['pb-card-hover-lift']);
  });

  test('returns [] when element has no readClasses method', () => {
    const element = makeElement();
    const block = useBlock({ id: '1', element });

    expect(block.readClasses()).toEqual([]);
  });

  test('returns [] when element.readClasses returns empty array', () => {
    const element = makeElement({ readClasses: () => [] });
    const block = useBlock({ id: '1', element });

    expect(block.readClasses()).toEqual([]);
  });
});
