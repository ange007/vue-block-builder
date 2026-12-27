// vbb-8 s6: the store is composed from src/store/* modules. The public API is the one the
// base store had (names below were taken from the base file, 1037 lines), and the modules
// work together through the one store instance.

import { describe, test, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import * as storeModule from '../../../store/usePageBuilderStore';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const STATE_KEYS = [
  'isSelected',
  'isEditorMode',
  'isPreviewMode',
  'isFullscreen',
  'activeDevice',
  'layoutMode',
  'isHovered',
  'isHoveredOther',
  'selected',
  'multiSelected',
  'hovered',
  'componentsData',
  'insertModal',
  'layersPanel',
  'optionsModal',
  'shortcutsHelp',
  'exportModal',
  'contrastModal',
  'focusOrderModal',
  'pageChecksModal',
  'importModal',
  'commandPalette',
  'codeModal',
  'optionsPanel',
  'history',
  'historyLimit',
  'isHistoryEnabled',
  'saveState',
  'saveError',
  'lastSavedAt',
  'saveConfirmed',
  'builderRef',
  'permissions',
  'pageUid',
  'draftStorage',
  'brandKit',
  'profiles',
  'profilePalettes',
  'activeProfileId',
  'seo',
  'rtl',
  'isDragging',
  'notice',
  'features'
];

// `lastSavedIndex` was state; it is now derived from the saved entry's id (history.savedSeq).
const GETTER_NAMES = [
  'getComponentData',
  'isFeatureEnabled',
  'isDesktop',
  'isTablet',
  'isMobile',
  'canUndo',
  'canRedo',
  'isDirty',
  'lastSavedIndex',
  'historyEntries',
  'availableThemes',
  'activeThemeId',
  'themePalettes'
];

const ACTION_NAMES = [
  'setFeatures',
  'setEditorMode',
  'setPreviewMode',
  'togglePreviewMode',
  'setFullscreen',
  'toggleFullscreen',
  'setActiveDevice',
  'setLayoutMode',
  'setBrandKit',
  'setProfiles',
  'setActiveProfile',
  '_baseProfileColors',
  'applyBrandRoleVars',
  'setProfilePalette',
  'setProfilePalettes',
  'getActivePalette',
  'getActiveProfileClass',
  'getActiveProfilePreviewClass',
  'getActiveProfileAppearance',
  'evaluateProfileTriggers',
  'setAvailableThemes',
  'setActiveTheme',
  'setThemePalette',
  'setThemePalettes',
  'getActiveThemeClass',
  'setSeo',
  'toggleRtl',
  'setRtl',
  'toggleLayersPanel',
  'showAddModal',
  'hideAddModal',
  'showOptionsModal',
  'hideOptionsModal',
  'showShortcutsHelp',
  'hideShortcutsHelp',
  'showExportModal',
  'hideExportModal',
  'showContrastModal',
  'hideContrastModal',
  'showCommandPalette',
  'hideCommandPalette',
  'toggleCommandPalette',
  'showFocusOrderModal',
  'hideFocusOrderModal',
  'showPageChecksModal',
  'hidePageChecksModal',
  'showImportModal',
  'hideImportModal',
  'showCodeModal',
  'hideCodeModal',
  'showOptionsPanel',
  'hideOptionsPanel',
  'getVueComponent',
  'updateSelectedVue',
  'selectElementById',
  'selectElement',
  'unselectedElement',
  'toggleMultiSelected',
  'clearMultiSelected',
  'doHover',
  'setDragging',
  'saveComponentData',
  'bindBuilder',
  'initHistory',
  'setHistoryLimit',
  'setDraftStorage',
  'commitHistory',
  'undo',
  'showNotice',
  'dismissNotice',
  'redo',
  'jumpToHistory',
  '_applyCurrentEntry',
  '_revalidateSelectedElements',
  '_persistHistory',
  '_writeDraft',
  'beginSave',
  'markSaved',
  'markSaveFailed',
  'markSent',
  'pruneOnSave',
  'commitHistoryDebounced',
  'flushHistoryDebounce',
  'restoreFromDraft',
  'discardDraft',
  'restoreFullHistory',
  // the editor API for hosts (store/nodeActions.ts, store/hostCommands.ts, store/permissions.ts)
  'getSelectedNode',
  'selectNode',
  'insertNode',
  'removeNode',
  'moveNode',
  '_relocate',
  'updateNode',
  // whole-section and whole-page replacement (store/globalActions.ts)
  'replaceSectionWith',
  'replacePageWith',
  '_denyEdit',
  'bindHostCommands',
  'unbindHostCommands',
  'availableHostCommands',
  'runHostCommand',
  'runHostShortcut',
  'reportHostCommandProblems',
  'setPermissions',
  'can',
  'canEditStyles'
];

/** A page builder stand-in: a document that toArray() copies and parse() replaces. */
function fakeBuilder(doc: { items: Array<{ id: string; label: string }> }) {
  let current = doc;
  let live = toLive(current);

  function toLive(d: typeof doc) {
    return d.items.map(i => ({ ...i, getId: () => i.id }));
  }

  return {
    toArray: () => JSON.parse(JSON.stringify(current)),
    parse: (next: typeof doc) => {
      current = next;
      live = toLive(current);
    },
    items: () => live,
    edit: (label: string) => {
      current = { items: [{ id: 'a', label }] };
      live = toLive(current);
    }
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('usePageBuilderStore public API', () => {
  test('module exports only usePageBuilderStore and matchesTrigger at runtime', () => {
    expect(Object.keys(storeModule).sort()).toEqual(['matchesTrigger', 'usePageBuilderStore']);
    expect(typeof storeModule.matchesTrigger).toBe('function');
  });

  test('every base state key is present, with nothing extra', () => {
    const store = usePageBuilderStore();

    expect(Object.keys(store.$state).sort()).toEqual([...STATE_KEYS].sort());
  });

  test('every base getter is present and readable', () => {
    const store = usePageBuilderStore();

    for (const name of GETTER_NAMES) {
      expect(name in store, name).toBe(true);
    }

    expect(store.isDesktop).toBe(true);
    expect(store.canUndo).toBe(false);
    expect(store.isFeatureEnabled('anything')).toBe(true);
  });

  test('every base action is a function on the store', () => {
    const store = usePageBuilderStore();

    for (const name of ACTION_NAMES) {
      expect(typeof store[name], name).toBe('function');
    }
  });

  test('the composed store has no action beyond the base ones', () => {
    const store = usePageBuilderStore();
    const own = Object.keys(store).filter(
      k => typeof store[k] === 'function' && !k.startsWith('$') && k !== '_hotUpdate'
    );
    const extra = own.filter(k => !ACTION_NAMES.includes(k) && !GETTER_NAMES.includes(k));

    expect(extra).toEqual([]);
  });
});

describe('usePageBuilderStore modules interoperate', () => {
  test('selection + history: select, edit, commit, undo and redo restore the page and the selection', () => {
    const store = usePageBuilderStore();
    const builder = fakeBuilder({ items: [{ id: 'a', label: 'one' }] });

    store.bindBuilder(builder, null);
    store.initHistory();
    store.selected = { id: 'a', element: builder.items()[0], vue: null };
    store.isSelected = true;

    builder.edit('two');
    store.commitHistory('structural');

    expect(store.canUndo).toBe(true);
    expect(store.isDirty).toBe(true);

    store.undo();
    expect(builder.items()[0].label).toBe('one');
    expect(store.selected.id).toBe('a');
    expect(store.selected.element).toBe(builder.items()[0]);

    store.redo();
    expect(builder.items()[0].label).toBe('two');
    expect(store.canRedo).toBe(false);
  });

  test('undo to a tree without the selected id drops the selection', () => {
    const store = usePageBuilderStore();
    const builder = fakeBuilder({ items: [] });

    store.bindBuilder(builder, null);
    store.initHistory();
    builder.edit('two');
    store.commitHistory('structural');
    store.selected = { id: 'a', element: builder.items()[0], vue: null };
    store.isSelected = true;

    store.undo();

    expect(store.isSelected).toBe(false);
    expect(store.selected.id).toBeNull();
  });
});

describe('usePageBuilderStore modules interoperate (profiles, ui, data)', () => {
  test('profiles + state: switching a profile updates the brand kit and the preview class', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'light', name: 'Light' },
      { id: 'dark', name: 'Dark', class: 'dark-layout', defaultColors: ['#111111'] }
    ]);
    expect(store.activeProfileId).toBe('light');

    store.setActiveProfile('dark');

    expect(store.brandKit.colors).toEqual(['#111111']);
    expect(store.getActiveProfileClass()).toBe('dark-layout');
    expect(store.getActiveProfilePreviewClass()).toBe('dark-layout');
    expect(store.getActiveProfileAppearance()).toBe('dark');
  });

  test('ui + selection: entering preview mode drops the selection and closes the panels', () => {
    const store = usePageBuilderStore();

    store.showOptionsPanel();
    store.selected = { id: 'a', element: { id: 'a' }, vue: null };
    store.isSelected = true;

    store.setPreviewMode(true);

    expect(store.isSelected).toBe(false);
    expect(store.optionsPanel.isShow).toBe(false);
    expect(store.layersPanel.isShow).toBe(false);
  });

  test('data: saveComponentData with a selected element writes through to componentsData', () => {
    const store = usePageBuilderStore();
    const element = { id: 'a', setData: (d: Record<string, unknown>) => d };

    store.selected = { id: 'a', element, vue: null };
    store.saveComponentData(null, { title: 'hi' });

    expect(store.getComponentData('a')).toEqual({ title: 'hi' });
  });
});
