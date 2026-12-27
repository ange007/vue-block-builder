/**
 * Unit tests for ElementSidebar's `'$i18n.locale'` watcher — the fix for the
 * "vue-block-builder doesn't re-translate on language switch" bug. Before this
 * fix, `currentInputs` was built once per element selection
 * (`getEditOptions()` called only from `onShowOptions()`), so switching the
 * host UI language left an already-open options panel showing stale labels
 * until the user reselected the element.
 *
 * Tests call the watcher directly on a fake `this` context (mirrors
 * OptionsModal.spec.ts's approach) rather than mounting the full component —
 * ElementSidebar pulls in `<edit-form-inputs>`/`ChildrenManager`/a UI adapter,
 * none of which are relevant to the watcher's own logic under test here.
 */
import { describe, test, expect, vi } from 'vitest';
import ElementSidebarDef from '../../../editor/ElementSidebar.vue';

function makeFakeElement(getEditOptionsImpl: () => any[]) {
  return { getEditOptions: getEditOptionsImpl };
}

describe('ElementSidebar — locale-change rebuild', () => {
  test('rebuilds currentInputs in place when the locale changes while a panel is open', () => {
    let locale = 'en';
    const labelFor = (key: string) => (locale === 'uk' ? 'Розмір' : 'Size');

    const element = makeFakeElement(() => [
      { type: 'tabs', items: [{ key: 'main', label: 'Main', inputs: [{ key: 'size', label: labelFor('size') }] }] }
    ]);

    const originalOptionsData = { main: { size: 'lg' } };

    const ctx: any = {
      isShow: true,
      currentInputs: [],
      currentOptionsData: originalOptionsData,
      pageBuilderStore: {
        selected: { id: 'el-1', element }
      }
    };

    const handler = (ElementSidebarDef as any).watch['$i18n.locale'];

    // First call (still 'en')
    handler.call(ctx);
    expect(ctx.currentInputs[0].items[0].inputs[0].label).toBe('Size');

    // Switch locale and re-fire the watcher, exactly as Vue would on a live
    // `$i18n.locale` change.
    locale = 'uk';
    handler.call(ctx);

    expect(ctx.currentInputs[0].items[0].inputs[0].label).toBe('Розмір');
    // The VALUES (currentOptionsData) must be untouched — only labels change
    // with locale, never the actual field data — and specifically the SAME
    // object reference, so no in-flight EFI edit is lost.
    expect(ctx.currentOptionsData).toBe(originalOptionsData);
  });

  test('does nothing when the options panel is closed', () => {
    const getEditOptions = vi.fn(() => []);
    const ctx: any = {
      isShow: false,
      currentInputs: ['sentinel'],
      currentOptionsData: {},
      pageBuilderStore: { selected: { id: 'el-1', element: makeFakeElement(getEditOptions) } }
    };

    const handler = (ElementSidebarDef as any).watch['$i18n.locale'];

    handler.call(ctx);

    expect(getEditOptions).not.toHaveBeenCalled();
    expect(ctx.currentInputs).toEqual(['sentinel']);
  });

  test('does nothing when nothing is selected', () => {
    const ctx: any = {
      isShow: true,
      currentInputs: ['sentinel'],
      currentOptionsData: {},
      pageBuilderStore: { selected: null }
    };

    const handler = (ElementSidebarDef as any).watch['$i18n.locale'];

    expect(() => handler.call(ctx)).not.toThrow();
    expect(ctx.currentInputs).toEqual(['sentinel']);
  });
});
