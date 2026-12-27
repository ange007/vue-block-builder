import { describe, test, expect, beforeEach } from 'vitest';
import {
  registerPlugin,
  getRegisteredBlock,
  getRegisteredBlocks,
  listByCategory,
  getRegisteredPlugin,
  listPlugins,
  clearRegistry
} from '../../core/PluginRegistry';
import type { TRegistrableBlock } from '../../core/PluginRegistry';

const makeBlock = (id: string): TRegistrableBlock =>
  ({ _identifier: id, getIdentifier: () => id }) as unknown as TRegistrableBlock;

describe('PluginRegistry', () => {
  beforeEach(() => clearRegistry());

  test('registers elements under "element" category', () => {
    const block = makeBlock('header');

    registerPlugin({ name: 'test', elements: [block] });

    expect(getRegisteredBlock('header')).toBe(block);
    expect(listByCategory('element')).toContain(block);
    expect(listByCategory('section')).not.toContain(block);
    expect(listByCategory('block')).not.toContain(block);
  });

  test('registers sections under "section" category', () => {
    const block = makeBlock('section');

    registerPlugin({ name: 'test', sections: [block] });

    expect(listByCategory('section')).toContain(block);
    expect(listByCategory('element')).not.toContain(block);
  });

  test('registers blocks under "block" category', () => {
    const block = makeBlock('card');

    registerPlugin({ name: 'test', blocks: [block] });

    expect(listByCategory('block')).toContain(block);
    expect(listByCategory('element')).not.toContain(block);
  });

  test('multiple categories in one plugin', () => {
    const el = makeBlock('button');
    const sec = makeBlock('hero');
    const blk = makeBlock('faq');

    registerPlugin({
      name: 'multi',
      elements: [el],
      sections: [sec],
      blocks: [blk]
    });

    expect(listByCategory('element')).toContain(el);
    expect(listByCategory('section')).toContain(sec);
    expect(listByCategory('block')).toContain(blk);
  });

  test('getRegisteredBlocks() returns all registered', () => {
    const a = makeBlock('a');
    const b = makeBlock('b');

    registerPlugin({ name: 'p1', elements: [a] });
    registerPlugin({ name: 'p2', sections: [b] });

    const all = getRegisteredBlocks();

    expect(all).toContain(a);
    expect(all).toContain(b);
  });

  test('plugin registry stores plugin by name', () => {
    registerPlugin({ name: 'my-plugin', elements: [] });
    expect(getRegisteredPlugin('my-plugin')).toBeDefined();
    expect(getRegisteredPlugin('missing')).toBeUndefined();
  });

  test('listPlugins() returns all registered plugins', () => {
    registerPlugin({ name: 'p1' });
    registerPlugin({ name: 'p2' });
    const names = listPlugins().map(p => p.name);

    expect(names).toContain('p1');
    expect(names).toContain('p2');
  });

  test('duplicate name overwrites previous plugin', () => {
    const a = makeBlock('x');
    const b = makeBlock('y');

    registerPlugin({ name: 'dup', elements: [a] });
    registerPlugin({ name: 'dup', elements: [b] });
    // second registration replaces plugin entry but x is already in block registry
    expect(getRegisteredBlock('x')).toBe(a);
    expect(getRegisteredBlock('y')).toBe(b);
  });

  test('install() called on register', () => {
    let installed = false;

    registerPlugin({
      name: 'with-install',
      install: () => {
        installed = true;
      }
    });
    expect(installed).toBe(true);
  });

  test('clearRegistry() removes all', () => {
    registerPlugin({ name: 'x', elements: [makeBlock('z')] });
    clearRegistry();
    expect(getRegisteredBlocks()).toHaveLength(0);
    expect(listPlugins()).toHaveLength(0);
    expect(getRegisteredBlock('z')).toBeUndefined();
  });

  test('block missing _identifier is skipped', () => {
    const bad = { getIdentifier: () => undefined } as unknown as TRegistrableBlock;

    registerPlugin({ name: 'bad', elements: [bad] });
    expect(getRegisteredBlocks()).toHaveLength(0);
  });
});
