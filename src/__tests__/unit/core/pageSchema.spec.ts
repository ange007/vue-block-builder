import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import '../../../entries/register-all';
import { SchemaElementList } from '../../../core/SchemaParser';
import { getRegisteredBlocks, listByCategory } from '../../../core/PluginRegistry';
import { validatePage, type PageDocument } from '../../../core/pageSchema';

const FIXTURE_ROOT = resolve(__dirname, '../../../../fixtures');
const readPage = (name: string): unknown => JSON.parse(readFileSync(resolve(FIXTURE_ROOT, name), 'utf-8'));

const idOf = (b: any): string => b._identifier ?? b.getIdentifier?.();
const known = new Set(getRegisteredBlocks().map(idOf));

/** The page a fresh insert of `identifier` saves: parse a bare node and serialise it. */
function defaultPageOf(identifier: string): PageDocument {
  const list = new SchemaElementList(null);

  list.parse([{ identifier }] as any);

  return list.toArray() as unknown as PageDocument;
}

describe('validatePage - the pages the library itself writes', () => {
  it('has built-in sections to check', () => {
    expect(listByCategory('section').length).toBeGreaterThan(20);
  });

  it.each(listByCategory('section').map(idOf))(
    'the default page of section "%s" is valid, with nothing to warn about',
    identifier => {
      const page = defaultPageOf(identifier);

      expect(page.length).toBe(1);

      const result = validatePage(page, { registry: known });

      expect(result.errors).toEqual([]);
      expect(result.warnings).toEqual([]);
      expect(result.valid).toBe(true);
    }
  );

  it.each(getRegisteredBlocks().map(idOf))('the default page of "%s" is valid', identifier => {
    expect(validatePage(defaultPageOf(identifier), { registry: known }).valid).toBe(true);
  });

  it.each(['stories.json', 'legacy-shapes.json'])('the fixture %s is valid', name => {
    const result = validatePage(readPage(name), { registry: known });

    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it('an empty page is valid', () => {
    expect(validatePage([])).toEqual({ valid: true, errors: [], warnings: [] });
  });
});

describe('validatePage - what it rejects', () => {
  it('reports the path of every error', () => {
    const result = validatePage([
      { identifier: 'hero' },
      {
        identifier: 'section',
        items: [{ identifier: 'column', items: [{ identifier: '' }, 7, { identifier: 'text', data: [] }] }]
      }
    ]);

    expect(result.valid).toBe(false);
    expect(result.errors.map(e => e.path)).toEqual([
      '/1/items/0/items/0/identifier',
      '/1/items/0/items/1',
      '/1/items/0/items/2/data'
    ]);
    expect(result.errors.every(e => e.message.length > 0)).toBe(true);
  });

  it('rejects a document that is not an array', () => {
    expect(validatePage({ identifier: 'hero' }).errors).toEqual([
      { path: '', message: 'a page must be an array of nodes' }
    ]);
    expect(validatePage(null).valid).toBe(false);
  });

  it.each([
    ['a node without identifier', { data: {} }, '/0/identifier'],
    ['a numeric id', { identifier: 'a', id: 5 }, '/0/id'],
    ['a negative index', { identifier: 'a', index: -1 }, '/0/index'],
    ['a fractional index', { identifier: 'a', index: 1.5 }, '/0/index'],
    ['props that are an array', { identifier: 'a', props: [] }, '/0/props'],
    ['items that are an object', { identifier: 'a', items: {} }, '/0/items'],
    ['a data bucket that is a string', { identifier: 'a', data: { main: 'x' } }, '/0/data/main'],
    ['a meta name that is a number', { identifier: 'a', meta: { name: 3 } }, '/0/meta/name'],
    ['a version of 0', { identifier: 'a', v: 0 }, '/0/v'],
    ['a version that is a string', { identifier: 'a', v: '2' }, '/0/v']
  ])('rejects %s', (_label, node, path) => {
    expect(validatePage([node]).errors.map(e => e.path)).toContain(path);
  });

  it('accepts the planned per-node version field v and unknown extra keys', () => {
    const result = validatePage([
      { identifier: 'a', v: 2, futureField: { x: 1 }, data: { main: {}, somethingNew: 1 } }
    ]);

    expect(result).toEqual({ valid: true, errors: [], warnings: [] });
  });

  it('writes the path of a nested null node as a JSON Pointer', () => {
    expect(validatePage([{ identifier: 'a', items: [null] }]).errors[0].path).toBe('/0/items/0');
  });
});

describe('validatePage - unknown identifiers and ids are warnings, not errors', () => {
  const page = [
    { identifier: 'from-the-future', id: 'a' },
    { identifier: 'hero', id: 'a' }
  ];

  it('warns about an identifier the registry does not know and still says valid', () => {
    const result = validatePage(page, { registry: ['hero'] });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.warnings.map(w => w.path)).toEqual(['/0/identifier', '/1/id']);
    expect(result.warnings[0].message).toContain('from-the-future');
  });

  it('does not check identifiers without a registry', () => {
    expect(validatePage([{ identifier: 'from-the-future' }]).warnings).toEqual([]);
  });

  it('takes the registry as a list, a Set or a predicate', () => {
    const node = [{ identifier: 'x' }];

    expect(validatePage(node, { registry: ['x'] }).warnings).toEqual([]);
    expect(validatePage(node, { registry: new Set(['x']) }).warnings).toEqual([]);
    expect(validatePage(node, { registry: id => id === 'x' }).warnings).toEqual([]);
    expect(validatePage(node, { registry: id => id === 'y' }).warnings).toHaveLength(1);
  });

  it('keeps an unknown node round-tripping through the builder, which is why it is only a warning', () => {
    const list = new SchemaElementList(null);

    list.parse([{ identifier: 'from-the-future', data: { main: { a: 1 } } }] as any);

    expect(list.toArray()).toEqual([{ identifier: 'from-the-future', data: { main: { a: 1 } } }]);
  });
});
