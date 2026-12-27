// @vitest-environment node
/**
 * Size rule for the two files that used to be monoliths: src/core/BaseElement.ts and
 * src/views/Editor.vue stay under 500 lines, and no function in them (nor in the
 * modules they import from src/core/element and src/views/editor) is over 80 lines.
 * Only source files are measured, never spec files.
 */
import { describe, test, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import ts from 'typescript';

const root = resolve(__dirname, '../../..');
const MAX_FILE_LINES = 500;
const MAX_FUNCTION_LINES = 80;

const ENTRY_FILES = ['src/core/BaseElement.ts', 'src/views/Editor.vue'];
// The helper modules BaseElement and Editor.vue were split into.
const MODULE_DIRS = ['src/core/element', 'src/views/editor'];

const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\sfrom\s+)?['"](\.[^'"]+)['"]/g;

/** Number of lines like `wc -l` (newline count). */
export function countLines(source: string): number {
  return source.split('\n').length - (source.endsWith('\n') ? 1 : 0);
}

/** The TypeScript source of a file: a .ts file as is, a .vue file's <script> block. */
export function scriptOf(path: string, source: string): string {
  if (!path.endsWith('.vue')) {
    return source;
  }

  const match = source.match(/<script[^>]*>([\s\S]*?)<\/script>/);

  return match ? match[1] : '';
}

/** Longest function span (lines) found in a piece of TypeScript, with its name and start line. */
export function longestFunctions(code: string): { name: string; line: number; lines: number }[] {
  const sf = ts.createSourceFile('x.ts', code, ts.ScriptTarget.Latest, true);
  const found: { name: string; line: number; lines: number }[] = [];

  const visit = (node: ts.Node): void => {
    if (
      ts.isFunctionDeclaration(node) ||
      ts.isMethodDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node) ||
      ts.isConstructorDeclaration(node) ||
      ts.isGetAccessor(node) ||
      ts.isSetAccessor(node)
    ) {
      const start = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line;
      const end = sf.getLineAndCharacterOfPosition(node.getEnd()).line;
      const name = (node as { name?: ts.Node }).name?.getText(sf) ?? '(anonymous)';

      found.push({ name, line: start + 1, lines: end - start + 1 });
    }

    ts.forEachChild(node, visit);
  };

  visit(sf);

  return found;
}

function resolveImport(from: string, spec: string): string | null {
  const base = resolve(dirname(from), spec);
  const candidates = [base, `${base}.ts`, `${base}.vue`, join(base, 'index.ts')];

  return candidates.find(c => /\.(ts|vue)$/.test(c) && existsSync(c)) ?? null;
}

/** The entry files plus every module they (transitively) import from MODULE_DIRS. */
function measuredFiles(): string[] {
  const inModuleDir = (abs: string): boolean => MODULE_DIRS.some(d => !relative(join(root, d), abs).startsWith('..'));
  const seen = new Set<string>();
  const queue = ENTRY_FILES.map(f => join(root, f));

  while (queue.length > 0) {
    const file = queue.shift() as string;

    if (seen.has(file)) {
      continue;
    }

    seen.add(file);

    const code = scriptOf(file, readFileSync(file, 'utf8'));

    for (const m of code.matchAll(IMPORT_RE)) {
      const target = resolveImport(file, m[1]);

      if (target && inModuleDir(target) && !/\.spec\.ts$/.test(target)) {
        queue.push(target);
      }
    }
  }

  return [...seen].map(f => relative(root, f).replace(/\\/g, '/'));
}

describe('size counters', () => {
  test('countLines counts newlines like wc -l', () => {
    expect(countLines('a\nb\n')).toBe(2);
    expect(countLines('a\nb')).toBe(2);
  });

  test('longestFunctions spans declarations, methods and arrows', () => {
    const code = 'function a() {\n  return 1;\n}\nconst o = { m() {\n  const f = () => {\n    1;\n  };\n  } };\n';
    const spans = longestFunctions(code);

    expect(spans.find(s => s.name === 'a')?.lines).toBe(3);
    expect(spans.find(s => s.name === 'm')?.lines).toBe(5);
    expect(spans.some(s => s.lines === 3 && s.name === '(anonymous)')).toBe(true);
  });

  test('scriptOf slices the script block out of a .vue file', () => {
    expect(scriptOf('a.vue', '<template/>\n<script lang="ts">\nlet x;\n</script>')).toContain('let x;');
  });
});

describe('BaseElement and Editor.vue are split under the size rule', () => {
  const files = measuredFiles();

  test('the entry files and the split-out modules are all measured', () => {
    expect(files).toEqual(expect.arrayContaining(ENTRY_FILES));
    expect(files.some(f => f.startsWith('src/core/element/'))).toBe(true);
    expect(files.some(f => f.startsWith('src/views/editor/'))).toBe(true);
    expect(files.some(f => /\.spec\.ts$/.test(f))).toBe(false);
  });

  test.each(ENTRY_FILES)('%s is under 500 lines', file => {
    const lines = countLines(readFileSync(join(root, file), 'utf8'));

    expect(lines, `${file} has ${lines} lines`).toBeLessThan(MAX_FILE_LINES);
  });

  test('every measured file is under 500 lines', () => {
    const over = files
      .map(f => ({ f, lines: countLines(readFileSync(join(root, f), 'utf8')) }))
      .filter(x => x.lines >= MAX_FILE_LINES)
      .map(x => `${x.f}: ${x.lines}`);

    expect(over).toEqual([]);
  });

  test('no function in a measured file is over 80 lines', () => {
    const over: string[] = [];

    for (const f of files) {
      const code = scriptOf(f, readFileSync(join(root, f), 'utf8'));

      for (const fn of longestFunctions(code)) {
        if (fn.lines > MAX_FUNCTION_LINES) {
          over.push(`${f}:${fn.line} ${fn.name} spans ${fn.lines} lines`);
        }
      }
    }

    expect(over).toEqual([]);
  });
});
