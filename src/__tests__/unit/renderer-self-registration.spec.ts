import { describe, it, expect } from 'vitest';

// Regression for the sub-entry registration gap: the standalone `/editor` and `/renderer`
// bundles must self-register the built-in blocks + a default adapter. This file imports
// ONLY through the renderer root path (usePageBuilderRoot) — NOT the main index — so, with
// Vitest's per-file module isolation, the registry is populated only if that path genuinely
// self-registers. Before the fix it was empty (Rollup tree-shook the `.ts` side-effect
// registration imports out of the split entries → "Wrong item identifier" + blank render).
import { usePageBuilderRoot } from '../../composables/usePageBuilderRoot';
import { getRegisteredBlocks, getRegisteredBlock } from '../../core/PluginRegistry';
import { getAdapter } from '../../adapters/registry';

describe('renderer/editor self-registration (sub-entry gap regression)', () => {
  it('built-in blocks are registered via the root composable path alone', () => {
    expect(getRegisteredBlocks().length).toBeGreaterThan(0);
  });

  it('core section/element identifiers resolve', () => {
    // A representative built-in from each category the renderer must render.
    expect(getRegisteredBlock('hero')).toBeDefined(); // section
    expect(getRegisteredBlock('header')).toBeDefined(); // element
  });

  it('a default UI adapter is registered and selected after root init', () => {
    // ensureDefaultAdapter() runs inside usePageBuilderRoot(); invoking it is what the
    // Render.vue/Editor.vue setup() does. (onMounted/watch outside a component just no-op/warn.)
    usePageBuilderRoot({});

    // Without a selected adapter, getRenderTemplate() falls through to undefined
    // → <component :is="undefined"> → blank render.
    expect(getAdapter()).toBeDefined();
  });
});
