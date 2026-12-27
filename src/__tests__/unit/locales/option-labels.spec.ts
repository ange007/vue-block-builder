import { describe, it, expect, afterEach } from 'vitest';
import '../../../entries/register-all';
import { getRegisteredBlocks } from '../../../core/PluginRegistry';
import { setSchemaTranslator } from '../../../composables/usePageBuilderI18n';
import enMessages from '../../../locales/en.json';
import ukMessages from '../../../locales/uk.json';

// A translator over one bundled locale that, like vue-i18n, can only return a string: a key naming an object
// (a field whose locale entry holds its `items`) comes back as the key itself.
function translatorFor(messages: Record<string, unknown>) {
  return (key: string) => {
    const value = key.split('.').reduce<any>((node, part) => (node == null ? undefined : node[part]), messages);

    return typeof value === 'string' ? value : key;
  };
}

// Every `label`/`title` string anywhere in an options schema, with where it sits.
function labelsOf(node: unknown, path = ''): Array<[string, string]> {
  if (Array.isArray(node)) {
    return node.flatMap((item, i) => labelsOf(item, `${path}[${i}]`));
  }

  if (!node || typeof node !== 'object') {
    return [];
  }

  return Object.entries(node).flatMap(([key, value]) =>
    (key === 'label' || key === 'title') && typeof value === 'string'
      ? [[`${path}.${key}`, value] as [string, string]]
      : labelsOf(value, path ? `${path}.${key}` : key)
  );
}

afterEach(() => setSchemaTranslator(null));

const blocks = getRegisteredBlocks().map(block => [(block as any).getIdentifier(), block] as const);

describe.each([
  ['en', enMessages],
  ['uk', ukMessages]
])('option labels in %s', (_locale, messages) => {
  it.each(blocks)('every label in the options of %s is translated text, not a locale key', (_id, Block) => {
    setSchemaTranslator(translatorFor(messages as Record<string, unknown>));

    const options = new (Block as any)(undefined, {}).getEditOptions();
    const untranslated = labelsOf(options).filter(([, label]) => label.startsWith('page-builder.'));

    expect(untranslated).toEqual([]);
  });
});
