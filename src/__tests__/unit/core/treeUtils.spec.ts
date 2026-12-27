import { describe, test, expect } from 'vitest';
import { deepFindById, walkTree } from '../../../core/treeUtils';

function makeNode(id: string, children: any[] = []): any {
  return {
    getId: () => id,
    getItemsCount: () => children.length,
    getItems: () => ({ list: () => children })
  };
}

describe('treeUtils.deepFindById', () => {
  test('finds top-level node', () => {
    const tree = [makeNode('a'), makeNode('b')];

    expect(deepFindById(tree, 'a')?.getId()).toBe('a');
  });

  test('finds deeply nested node', () => {
    const deep = makeNode('deep');
    const mid = makeNode('mid', [deep]);
    const tree = [makeNode('a'), mid];

    expect(deepFindById(tree, 'deep')?.getId()).toBe('deep');
  });

  test('returns null when not found', () => {
    const tree = [makeNode('a'), makeNode('b')];

    expect(deepFindById(tree, 'z')).toBeNull();
  });

  test('handles list-style container', () => {
    const container = { list: () => [makeNode('a'), makeNode('b', [makeNode('c')])] };

    expect(deepFindById(container, 'c')?.getId()).toBe('c');
  });

  test('returns null for empty input', () => {
    expect(deepFindById([], 'x')).toBeNull();
    expect(deepFindById(null, 'x')).toBeNull();
  });
});

describe('treeUtils.walkTree', () => {
  test('visits every node with depth metadata', () => {
    const deep = makeNode('deep');
    const mid = makeNode('mid', [deep]);
    const tree = [makeNode('a'), mid];

    const visited: { id: string; depth: number }[] = [];

    walkTree(tree, (node, depth) => {
      visited.push({ id: node.getId(), depth });
    });

    expect(visited).toEqual([
      { id: 'a', depth: 0 },
      { id: 'mid', depth: 0 },
      { id: 'deep', depth: 1 }
    ]);
  });

  test('cb returning false stops descent', () => {
    const deep = makeNode('deep');
    const mid = makeNode('mid', [deep]);
    const tree = [mid];

    const visited: string[] = [];

    walkTree(tree, node => {
      visited.push(node.getId());
      if (node.getId() === 'mid') {
        return false;
      }
    });

    expect(visited).toEqual(['mid']);
  });

  test('passes parent reference', () => {
    const child = makeNode('child');
    const parent = makeNode('parent', [child]);

    walkTree([parent], (node, _, p) => {
      if (node.getId() === 'child') {
        expect(p?.getId()).toBe('parent');
      }
    });
  });
});
