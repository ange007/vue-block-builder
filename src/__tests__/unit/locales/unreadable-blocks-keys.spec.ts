import { describe, test, expect } from 'vitest';
import enMessages from '../../../locales/en.json';
import ukMessages from '../../../locales/uk.json';

type Messages = Record<string, unknown>;

function editor(messages: Messages): Messages {
  const pb = messages['page-builder'] as Messages | undefined;

  return (pb?.['editor'] as Messages | undefined) ?? {};
}

describe('unreadable-blocks locale keys', () => {
  test('en has page-builder.editor.unreadable-blocks-banner with count and ids placeholders', () => {
    const banner = editor(enMessages)['unreadable-blocks-banner'] as string;

    expect(typeof banner).toBe('string');
    expect(banner).toContain('{count}');
    expect(banner).toContain('{ids}');
    expect(banner).toBe('{count} blocks could not be read (kept unchanged): {ids}');
  });

  test('en has page-builder.editor.unreadable-blocks-confirm', () => {
    const confirm = editor(enMessages)['unreadable-blocks-confirm'] as string;

    expect(typeof confirm).toBe('string');
    expect(confirm.length).toBeGreaterThan(0);
  });

  test('uk has page-builder.editor.unreadable-blocks-banner with count and ids placeholders', () => {
    const banner = editor(ukMessages)['unreadable-blocks-banner'] as string;

    expect(typeof banner).toBe('string');
    expect(banner).toContain('{count}');
    expect(banner).toContain('{ids}');
  });

  test('uk has page-builder.editor.unreadable-blocks-confirm', () => {
    const confirm = editor(ukMessages)['unreadable-blocks-confirm'] as string;

    expect(typeof confirm).toBe('string');
    expect(confirm.length).toBeGreaterThan(0);
  });
});
