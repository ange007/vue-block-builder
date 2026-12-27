import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

import { useEditorMode } from '../../composables/useEditorMode';
import { useDataSource } from '../../composables/useDataSource';
import { usePageBuilderStore } from '../../store/usePageBuilderStore';

beforeEach(() => {
  setActivePinia(undefined as never);
});

afterEach(() => {
  setActivePinia(undefined as never);
});

describe('useEditorMode', () => {
  test('returns false without an active Pinia', () => {
    const mode = useEditorMode();

    expect(mode.value).toBe(false);
  });

  test('reflects store.isEditorMode when Pinia is active', () => {
    setActivePinia(createPinia());
    const pbStore = usePageBuilderStore();

    pbStore.setEditorMode(true);
    expect(useEditorMode().value).toBe(true);

    pbStore.setEditorMode(false);
    expect(useEditorMode().value).toBe(false);
  });

  test('returns false again after Pinia is cleared', () => {
    setActivePinia(createPinia());
    const pbStore = usePageBuilderStore();

    pbStore.setEditorMode(true);
    expect(useEditorMode().value).toBe(true);

    setActivePinia(undefined as never);
    expect(useEditorMode().value).toBe(false);
  });
});

describe('useDataSource without active Pinia', () => {
  test('returns { loading, error } without throwing and without fetching', () => {
    const el = {
      getDataSourceConfig: () => ({ mode: 'single', sample: {}, description: '' }),
      getData: () => 'https://api.test/x'
    } as any;

    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: () => Promise.resolve({})
    });

    vi.stubGlobal('fetch', fetchSpy);

    const result = useDataSource(el);

    expect(result).toHaveProperty('loading');
    expect(result).toHaveProperty('error');
    expect(fetchSpy).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});
