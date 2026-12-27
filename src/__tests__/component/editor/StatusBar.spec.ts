// @vitest-environment jsdom
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { ref } from 'vue';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

vi.mock('../../../composables/useWindowWidth', () => ({
  useWindowWidth: () => ({ width: ref(1280) })
}));

import StatusBar from '../../../editor/StatusBar.vue';

const mockT = (key: string, params?: any): string => {
  if (params) {
    return `${key}:${JSON.stringify(params)}`;
  }

  return key;
};

beforeEach(() => setActivePinia(createPinia()));

const mountOpts = { mocks: { $t: mockT } };

describe('StatusBar — device zone', () => {
  test('renders active device label', () => {
    const store = usePageBuilderStore();

    store.activeDevice = 'tablet';
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__device').text()).toContain('Tablet');
  });

  test('renders window width from useWindowWidth', () => {
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__device').text()).toContain('1280');
  });

  test('on a preview device it shows the canvas width, not the window width', () => {
    const store = usePageBuilderStore();

    store.activeDevice = 'mobile';
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__device').text()).toContain('375px');
    expect(w.find('.pb-status-bar__device').text()).not.toContain('1280');
  });
});

describe('StatusBar — save zone', () => {
  test('shows is-dirty dot when isDirty', () => {
    const store = usePageBuilderStore();

    store.history = {
      schemaVersion: 1,
      entries: [
        { ts: 1000, seq: 1, schema: {} },
        { ts: 2000, seq: 2, schema: {} }
      ],
      currentIndex: 1,
      savedSeq: 1,
      nextSeq: 3
    };
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__dot').classes()).toContain('is-dirty');
    expect(w.find('.pb-status-bar__save').text()).toContain('page-builder.statusbar.unsaved');
  });

  test('shows is-saved dot when not dirty', () => {
    const store = usePageBuilderStore();

    store.history = {
      schemaVersion: 1,
      entries: [{ ts: 1000, seq: 1, schema: {} }],
      currentIndex: 0,
      savedSeq: 1,
      nextSeq: 2
    };
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__dot').classes()).toContain('is-saved');
    expect(w.find('.pb-status-bar__save').text()).toContain('page-builder.statusbar.saved');
  });
});

// State is set BEFORE each mount: a store change after mount does not
// re-render (pinia resolves another Vue copy there; `activeDevice` behaves the same).
describe('StatusBar — save states', () => {
  test('a save in flight shows "saving"', () => {
    const store = usePageBuilderStore();

    store.saveState = 'saving';
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__dot').classes()).toContain('is-saving');
    expect(w.find('.pb-status-bar__save').text()).toContain('page-builder.statusbar.saving');
    expect(w.find('.pb-status-bar__retry').exists()).toBe(false);
  });

  test('a failed save shows "failed" with the error and a retry that asks the editor to save again', async () => {
    const store = usePageBuilderStore();

    store.markSaveFailed(new Error('422 slug taken'));
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__dot').classes()).toContain('is-failed');
    expect(w.find('.pb-status-bar__save').text()).toContain('page-builder.statusbar.failed');
    expect(w.find('.pb-status-bar__save').attributes('title')).toBe('422 slug taken');
    await w.find('.pb-status-bar__retry').trigger('click');
    expect(w.emitted('retry-save')).toHaveLength(1);
  });

  test('a legacy save (only the save event, no confirmation) says "sent", not "saved"', () => {
    const store = usePageBuilderStore();

    store.history = {
      schemaVersion: 1,
      entries: [{ ts: 1000, seq: 1, schema: {} }],
      currentIndex: 0,
      savedSeq: null,
      nextSeq: 2
    };
    store.markSent(1);
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__dot').classes()).toContain('is-sent');
    expect(w.find('.pb-status-bar__save').text()).toContain('page-builder.statusbar.sent');
    expect(w.find('.pb-status-bar__save').text()).not.toContain('page-builder.statusbar.saved');
  });
});

describe('StatusBar — last saved', () => {
  test('shows last-saved time from lastSavedAt (the server copy time or a confirmed save)', () => {
    const store = usePageBuilderStore();

    store.lastSavedAt = Date.now() - 30_000;
    const w = mount(StatusBar, mountOpts);

    // Component pulls translations from two sources: `$t` in the template (mocked here to echo
    // the key) and `t` from usePageBuilderI18n() in setup, which resolves for real. So the key
    // `page-builder.history.time-just-now` never appears in markup — assert what a human sees:
    // the last-saved caption with a substituted time.
    const saved = w.find('.pb-status-bar__save').text();

    expect(saved).toContain('page-builder.statusbar.last-saved');
    expect(saved).toMatch(/just now|щойно/);
  });

  test('does not show last-saved when the save time is unknown (a page just opened, no server-updated-at)', () => {
    const store = usePageBuilderStore();

    store.history = {
      schemaVersion: 1,
      entries: [{ ts: Date.now(), seq: 1, schema: {} }],
      currentIndex: 0,
      savedSeq: 1,
      nextSeq: 2
    };
    store.lastSavedAt = null;
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__save').text()).not.toContain('page-builder.statusbar.last-saved');
  });
});

describe('StatusBar — visibility', () => {
  test('hidden when isPreviewMode is true', () => {
    const store = usePageBuilderStore();

    store.setPreviewMode(true);
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar').exists()).toBe(false);
  });

  test('visible when isPreviewMode is false', () => {
    const store = usePageBuilderStore();

    store.setPreviewMode(false);
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar').exists()).toBe(true);
  });
});

describe('StatusBar — breadcrumb', () => {
  test('shows dash when no element selected', () => {
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__empty').exists()).toBe(true);
    expect(w.findAll('.pb-status-bar__seg').length).toBe(0);
  });

  test('renders breadcrumb segments from ancestor chain', () => {
    const store = usePageBuilderStore();
    const parent = {
      getId: () => 'section-1',
      getTitle: () => 'Hero',
      getIdentifier: () => 'section',
      getParent: () => undefined
    };
    const child = {
      getId: () => 'col-1',
      getTitle: () => 'Column',
      getIdentifier: () => 'column',
      getParent: () => parent
    };

    store.selected = { id: 'col-1', element: child as any, vue: null };
    const w = mount(StatusBar, mountOpts);
    const segs = w.findAll('.pb-status-bar__seg');

    expect(segs.length).toBe(2);
    expect(segs.at(0)!.text()).toBe('Hero');
    expect(segs.at(1)!.text()).toBe('Column');
  });

  test('falling back to getIdentifier when getTitle returns null', () => {
    const store = usePageBuilderStore();
    const el = {
      getId: () => 'el-1',
      getTitle: () => null,
      getIdentifier: () => 'image',
      getParent: () => undefined
    };

    store.selected = { id: 'el-1', element: el as any, vue: null };
    const w = mount(StatusBar, mountOpts);

    expect(w.find('.pb-status-bar__seg').text()).toBe('image');
  });

  test('clicking breadcrumb segment calls store.selectElementById', async () => {
    const store = usePageBuilderStore();

    store.selectElementById = vi.fn();
    const el = {
      getId: () => 'seg-1',
      getTitle: () => 'Hero',
      getIdentifier: () => 'section',
      getParent: () => undefined
    };

    store.selected = { id: 'seg-1', element: el as any, vue: null };
    const pageStructure = { list: () => [] };
    const w = mount(StatusBar, { ...mountOpts, propsData: { pageStructure } });

    await w.find('.pb-status-bar__seg').trigger('click');
    expect(store.selectElementById).toHaveBeenCalledWith(pageStructure, 'seg-1');
  });

  test('breadcrumb click does nothing when pageStructure prop is absent', async () => {
    const store = usePageBuilderStore();

    store.selectElementById = vi.fn();
    const el = {
      getId: () => 'seg-1',
      getTitle: () => 'Hero',
      getIdentifier: () => 'section',
      getParent: () => undefined
    };

    store.selected = { id: 'seg-1', element: el as any, vue: null };
    const w = mount(StatusBar, mountOpts);

    await w.find('.pb-status-bar__seg').trigger('click');
    expect(store.selectElementById).not.toHaveBeenCalled();
  });
});
