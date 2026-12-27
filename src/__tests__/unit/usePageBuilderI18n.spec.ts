import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { usePageBuilderI18n, pbT, setSchemaTranslator } from '../../composables/usePageBuilderI18n';
import BaseSection from '../../core/BaseSection';

// suppress Vue warn about inject() outside component
beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('usePageBuilderI18n — bundledT fallback', () => {
  test('resolves a known top-level key', () => {
    const { t } = usePageBuilderI18n();

    expect(t('page-builder.title')).toBe('Page Builder');
  });

  test('resolves a nested key', () => {
    const { t } = usePageBuilderI18n();

    expect(t('page-builder.toolbar.save')).toBe('Save');
  });

  test('returns the key itself when not found', () => {
    const { t } = usePageBuilderI18n();

    expect(t('page-builder.no.such.key')).toBe('page-builder.no.such.key');
  });

  test('resolves editor section keys', () => {
    const { t } = usePageBuilderI18n();

    expect(t('page-builder.editor.delete')).toBe('Delete');
    expect(t('page-builder.editor.edit')).toBe('Edit');
  });

  test('resolves elements.labels keys', () => {
    const { t } = usePageBuilderI18n();

    expect(t('page-builder.elements.labels.Main')).toBe('Main');
    expect(t('page-builder.elements.labels.Additional')).toBe('Additional');
  });
});

describe('pbT — module-singleton schema translator', () => {
  afterEach(() => {
    // Never leak a fake translator into other test files sharing this module.
    setSchemaTranslator(null);
  });

  test('falls back to the bundled flat-en table when no translator is registered', () => {
    expect(pbT('page-builder.title')).toBe('Page Builder');
    expect(pbT('page-builder.toolbar.save')).toBe('Save');
  });

  test('resolves through the registered translator once one is set (e.g. from a schema class built with no mounted view)', () => {
    setSchemaTranslator(key => (key === 'page-builder.title' ? 'Конструктор Сторінок' : key));

    expect(pbT('page-builder.title')).toBe('Конструктор Сторінок');
  });

  test('reverts to the bundled fallback after the translator is cleared (host unmount)', () => {
    setSchemaTranslator(() => 'ANYTHING');
    expect(pbT('page-builder.title')).toBe('ANYTHING');

    setSchemaTranslator(null);
    expect(pbT('page-builder.title')).toBe('Page Builder');
  });

  test('a schema class built with no mounted view resolves labels through the registered translator', () => {
    // Mirrors the real bug this fixes: BaseElement.$t used to default to an
    // identity function, so `new SomeSection().getEditOptions()` (no
    // initForView() call — the exact state before an element is ever
    // rendered into a canvas view) returned raw i18n KEYS instead of text.
    class FakeSection extends (BaseSection as any) {
      static _identifier = 'fake-section-for-i18n-test';
    }

    const el = new (FakeSection as any)();

    setSchemaTranslator(key => (key === 'page-builder.options.section.preset' ? 'ФЕЙК' : key));

    const mainTab = el.getEditOptionsMainTab();
    const presetField = mainTab.find((f: any) => f.key === 'preset');

    expect(presetField.label).toBe('ФЕЙК');
  });
});
