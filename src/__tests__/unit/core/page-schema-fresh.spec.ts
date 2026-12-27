import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { buildPageJsonSchema } from '../../../core/pageSchema';

const ROOT = resolve(__dirname, '../../../..');
const read = (file: string): string => readFileSync(resolve(ROOT, file), 'utf-8');

describe('page.schema.json', () => {
  it('is what buildPageJsonSchema() writes (run `npm run schema:emit` after changing src/core/pageSchema.ts)', () => {
    expect(read('page.schema.json')).toBe(`${JSON.stringify(buildPageJsonSchema(), null, 2)}\n`);
  });

  it('is JSON Schema 2020-12 for an array of nodes whose only required field is identifier', () => {
    const schema = JSON.parse(read('page.schema.json'));

    expect(schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(schema.type).toBe('array');
    expect(schema.items).toEqual({ $ref: '#/$defs/node' });
    expect(schema.$defs.node.required).toEqual(['identifier']);
  });

  it('allows the planned per-node version v (integer, 1 or more) and keeps unknown keys allowed', () => {
    const node = JSON.parse(read('page.schema.json')).$defs.node;

    expect(node.properties.v).toMatchObject({ type: 'integer', minimum: 1 });
    expect(node.additionalProperties).toBe(true);
    expect(node.properties.items.items).toEqual({ $ref: '#/$defs/node' });
  });

  it('every $ref points at something that exists', () => {
    const schema = JSON.parse(read('page.schema.json'));
    const refs: string[] = [];
    const walk = (value: any): void => {
      if (value && typeof value === 'object') {
        if (typeof value.$ref === 'string') {
          refs.push(value.$ref);
        }

        Object.values(value).forEach(walk);
      }
    };

    walk(schema);
    expect(refs.length).toBeGreaterThan(5);

    for (const ref of refs) {
      const target =
        ref === '#'
          ? schema
          : ref
              .replace('#/', '')
              .split('/')
              .reduce((o: any, k) => o?.[k], schema);

      expect(target, ref).toBeDefined();
    }
  });

  it('is exported and shipped by package.json', () => {
    const pkg = JSON.parse(read('package.json'));

    expect(pkg.exports['./page.schema.json']).toBe('./page.schema.json');
    expect(pkg.files).toContain('page.schema.json');
  });
});
