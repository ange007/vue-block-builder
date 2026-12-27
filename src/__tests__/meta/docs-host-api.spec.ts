import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { EXPOSED_EDITOR_METHODS, EDITOR_SLOTS } from '../../views/editor/publicApi';
import { normalizePermissions } from '../../store/permissions';

/**
 * Docs-drift guard for docs/page-builder/host-api.md: it names every method the ref exposes, every
 * slot the editor forwards and every permission key, and README and CHANGELOG point at it.
 */
const root = path.resolve(__dirname, '../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const doc = read('docs/page-builder/host-api.md');

describe('docs/page-builder/host-api.md', () => {
  it('exists and is linked from the README and events.md', () => {
    expect(existsSync(path.join(root, 'docs/page-builder/host-api.md'))).toBe(true);
    expect(read('README.md')).toContain('docs/page-builder/host-api.md');
    expect(read('docs/page-builder/events.md')).toContain('host-api.md');
  });

  it.each(EXPOSED_EDITOR_METHODS)('documents the method %s()', name => {
    expect(doc).toContain(`\`${name}(`);
  });

  it.each(EDITOR_SLOTS)('documents the slot %s', name => {
    expect(doc).toContain(`\`${name}\``);
  });

  it.each(['canInsert', 'canRemove', 'canMove', 'canEditStyles', 'lockedIds', 'readonly'])(
    'documents the permission %s',
    key => {
      expect(doc).toContain(key);
      expect(Object.keys(normalizePermissions({ [key]: key === 'lockedIds' ? [] : true }))).toContain(key);
    }
  );

  it('has a complete example that uses every part of the API', () => {
    const example = doc.slice(doc.indexOf('## A complete example'));

    for (const part of [
      ':permissions=',
      ':commands=',
      '@select=',
      '@change=',
      '@error=',
      '#toolbar-end',
      '#sidebar-top',
      '#empty-canvas',
      'pb.value!.select('
    ]) {
      expect(example, part).toContain(part);
    }
  });

  it('is recorded in the CHANGELOG', () => {
    expect(read('CHANGELOG.md')).toContain('host-api.md');
  });
});
