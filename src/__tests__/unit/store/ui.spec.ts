// Wiring spec: the modal and panel show/hide actions live in src/store/ui.ts as `uiActions`, spread into
// usePageBuilderStore's `actions`. Runtime checks prove each works on the store instance; a source
// check proves the composition.

import { describe, test, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { readFileSync } from 'node:fs';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const STORE_SOURCE = readFileSync(new URL('../../../store/usePageBuilderStore.ts', import.meta.url), 'utf8');
const UI_SOURCE = readFileSync(new URL('../../../store/ui.ts', import.meta.url), 'utf8');

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('wiring: usePageBuilderStore composes src/store/ui.ts', () => {
  test('imports uiActions from the ui module', () => {
    expect(STORE_SOURCE).toMatch(/import\s*{[^}]*uiActions[^}]*}\s*from\s*['"]\.\/ui['"]/);
  });

  test('spreads uiActions into the store actions', () => {
    expect(STORE_SOURCE).toMatch(/\.\.\.uiActions,/);
  });

  test('ui module exports uiActions and no longer owns the action bodies in the store', () => {
    expect(UI_SOURCE).toMatch(/export\s+const\s+uiActions\s*=/);
    expect(STORE_SOURCE).not.toMatch(/toggleLayersPanel\(\):\s*void\s*{/);
    expect(STORE_SOURCE).not.toMatch(/hideOptionsPanel\(\)\s*{/);
  });
});

describe('uiActions on the store instance', () => {
  test('showAddModal/hideAddModal round-trips insertModal', () => {
    const store = usePageBuilderStore();

    store.showAddModal(['x'], { atRoot: true });
    expect(store.insertModal).toEqual({
      isShow: true,
      types: ['x'],
      atRoot: true,
      atIndex: null
    });

    store.hideAddModal();
    expect(store.insertModal).toEqual({
      isShow: false,
      types: [],
      atRoot: false,
      atIndex: null
    });
  });

  test('toggleLayersPanel flips layersPanel.isShow', () => {
    const store = usePageBuilderStore();

    expect(store.layersPanel.isShow).toBe(false);
    store.toggleLayersPanel();
    expect(store.layersPanel.isShow).toBe(true);
    store.toggleLayersPanel();
    expect(store.layersPanel.isShow).toBe(false);
  });

  test('showOptionsPanel/hideOptionsPanel set optionsPanel.isShow', () => {
    const store = usePageBuilderStore();

    expect(store.optionsPanel.isShow).toBe(false);
    store.showOptionsPanel();
    expect(store.optionsPanel.isShow).toBe(true);
    store.hideOptionsPanel();
    expect(store.optionsPanel.isShow).toBe(false);
  });

  test('one show/hide pair of each remaining modal flips its isShow', () => {
    const store = usePageBuilderStore();

    const pairs: [string, () => void, () => void][] = [
      ['optionsModal', () => store.showOptionsModal(), () => store.hideOptionsModal()],
      ['shortcutsHelp', () => store.showShortcutsHelp(), () => store.hideShortcutsHelp()],
      ['exportModal', () => store.showExportModal(), () => store.hideExportModal()],
      ['contrastModal', () => store.showContrastModal(), () => store.hideContrastModal()],
      ['commandPalette', () => store.showCommandPalette(), () => store.hideCommandPalette()],
      ['focusOrderModal', () => store.showFocusOrderModal(), () => store.hideFocusOrderModal()],
      ['pageChecksModal', () => store.showPageChecksModal(), () => store.hidePageChecksModal()],
      ['importModal', () => store.showImportModal(), () => store.hideImportModal()],
      ['codeModal', () => store.showCodeModal(), () => store.hideCodeModal()]
    ];

    for (const [key, show, hide] of pairs) {
      expect(store[key].isShow).toBe(false);
      show();
      expect(store[key].isShow).toBe(true);
      hide();
      expect(store[key].isShow).toBe(false);
    }
  });

  test('toggleCommandPalette flips commandPalette.isShow', () => {
    const store = usePageBuilderStore();

    expect(store.commandPalette.isShow).toBe(false);
    store.toggleCommandPalette();
    expect(store.commandPalette.isShow).toBe(true);
    store.toggleCommandPalette();
    expect(store.commandPalette.isShow).toBe(false);
  });
});
