// Size guard: store/usePageBuilderStore.ts and every non-spec src/store/*.ts module
// it imports stay under 500 lines, and no function body goes over 80 lines.
// Spec files are never measured.

import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve(__dirname, '../..');
const MAX_FILE_LINES = 500;
const MAX_FUNCTION_LINES = 80;

const read = (file: string): string => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

/** The store plus every sibling module it imports (specs excluded). */
function measuredFiles(): string[] {
  const store = resolve(SRC, 'store', 'usePageBuilderStore.ts');
  const imports = [...read(store).matchAll(/from\s+['"]\.\/([\w.]+)['"]/g)]
    .map(m => m[1])
    .filter(name => !name.endsWith('.spec'))
    .map(name => resolve(SRC, 'store', `${name}.ts`));

  return [store, ...new Set(imports)];
}

/** Net brace depth change of one line, and whether it holds an opening brace. */
function braceDelta(line: string): { delta: number; opens: boolean } {
  const opens = (line.match(/\{/g) ?? []).length;
  const closes = (line.match(/\}/g) ?? []).length;

  return { delta: opens - closes, opens: opens > 0 };
}

/** Index of the line holding the brace that closes the one opened at or after `start`. */
function closingBrace(lines: string[], start: number): number {
  let depth = 0;
  let opened = false;

  for (let i = start; i < lines.length; i++) {
    const { delta, opens } = braceDelta(lines[i]);

    opened = opened || opens;
    depth += delta;

    if (opened && depth <= 0) {
      return i;
    }
  }

  return lines.length - 1;
}

const KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'else', 'do', 'with']);
const FUNCTION_START = [
  /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z$_][\w$]*)\s*[(<]/,
  /^\s*(?:export\s+)?const\s+([A-Za-z$_][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s+)?(?:\([^)]*\)|[\w$]+)\s*(?::\s*[^=]+)?=>\s*\{\s*$/,
  /^\s*(?:async\s+)?([A-Za-z$_][\w$]*)\s*\([^)]*\)\s*(?::\s*[^{]+)?\{\s*$/
];

/** [name, startLine, endLine] (1-based, inclusive) of every function, arrow function and method with a block body. */
function functionSpans(lines: string[]): [string, number, number][] {
  const out: [string, number, number][] = [];

  for (let i = 0; i < lines.length; i++) {
    for (const re of FUNCTION_START) {
      const m = lines[i].match(re);

      if (m && !KEYWORDS.has(m[1])) {
        out.push([m[1], i + 1, closingBrace(lines, i) + 1]);
        break;
      }
    }
  }

  return out;
}

describe('usePageBuilderStore size guard', () => {
  const files = measuredFiles();

  test('measures the store and the store modules it imports, never specs', () => {
    const names = files.map(f => f.slice(SRC.length + 1).replace(/\\/g, '/'));

    expect(names[0]).toBe('store/usePageBuilderStore.ts');
    expect(names.length).toBeGreaterThan(5);
    expect(names.some(n => n.endsWith('.spec.ts'))).toBe(false);
    expect(names).toEqual(expect.arrayContaining(['store/state.ts', 'store/ui.ts', 'store/profiles.ts']));
  });

  test('the function span finder sees methods, arrows and declarations', () => {
    const lines = [
      'export function a() {',
      '  return 1;',
      '}',
      'const b = (x: number) => {',
      '  return x;',
      '};',
      'const o = {',
      '  m(y: string): void {',
      '    if (y) {',
      '    }',
      '  }',
      '};'
    ];

    expect(functionSpans(lines)).toEqual([
      ['a', 1, 3],
      ['b', 4, 6],
      ['m', 8, 11]
    ]);
  });

  for (const file of files) {
    const label = file.slice(SRC.length + 1).replace(/\\/g, '/');
    const lines = read(file).split('\n');

    test(`${label}: under ${MAX_FILE_LINES} lines (${lines.length})`, () => {
      expect(lines.length).toBeLessThan(MAX_FILE_LINES);
    });

    test(`${label}: no function body over ${MAX_FUNCTION_LINES} lines`, () => {
      const tooLong = functionSpans(lines)
        .filter(([, start, end]) => end - start + 1 > MAX_FUNCTION_LINES)
        .map(([name, start, end]) => `${name} (${end - start + 1} lines)`);

      expect(tooLong).toEqual([]);
    });
  }
});
