// @vitest-environment jsdom
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import HistoryDropdown from '../../../editor/HistoryDropdown.vue';

const mockT = (key: string) => key;

beforeEach(() => setActivePinia(createPinia()));

function seedHistory(store: any, count = 3, currentIndex = 1) {
  store.history = {
    schemaVersion: 1,
    entries: Array.from({ length: count }, (_, i) => ({
      ts: 1714521600000 + i * 60000,
      schema: { i }
    })),
    currentIndex
  };
}

describe('HistoryDropdown', () => {
  const mountOpts = { mocks: { $t: mockT } };

  test('renders one row per entry', () => {
    const store = usePageBuilderStore();

    seedHistory(store, 3, 2);
    const wrapper = mount(HistoryDropdown, mountOpts);
    const rows = wrapper.findAll('.pb-history-entry');

    expect(rows.length).toBe(3);
  });

  test('marks current entry with is-current class (newest-first order)', () => {
    const store = usePageBuilderStore();

    seedHistory(store, 3, 1);
    const wrapper = mount(HistoryDropdown, mountOpts);
    const rows = wrapper.findAll('.pb-history-entry');

    // newest first → rendered order is index [2, 1, 0]
    // currentIndex=1 → second row (ordinal index 1) has is-current
    expect(rows.at(1)!.classes()).toContain('is-current');
  });

  test('clicking a row calls store.jumpToHistory with the right index', async () => {
    const store = usePageBuilderStore();

    seedHistory(store, 3, 2);
    store.jumpToHistory = vi.fn();
    const wrapper = mount(HistoryDropdown, mountOpts);
    const rows = wrapper.findAll('.pb-history-entry');

    // newest-first: rows[0]=idx2, rows[1]=idx1, rows[2]=idx0
    await rows.at(2)!.trigger('click'); // oldest → index 0
    expect(store.jumpToHistory).toHaveBeenCalledWith(0);
  });

  test('renders empty state when no entries', () => {
    const store = usePageBuilderStore();

    store.history = { schemaVersion: 1, entries: [], currentIndex: -1 };
    const wrapper = mount(HistoryDropdown, mountOpts);

    expect(wrapper.text()).toContain('page-builder.history.empty');
  });
});
