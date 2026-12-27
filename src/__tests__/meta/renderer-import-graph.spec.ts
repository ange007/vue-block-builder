import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../..');
const ENTRY = resolve(SRC, 'entries/renderer.ts');
// Type-only imports are erased at build time, so they do not count.
const STATIC_IMPORT = /(?:\b(?:import|export)\s+(?!type\b)[^'"]*?\bfrom\s*|^\s*import\s+)['"]([^'"]+)['"]/gm;
const DYNAMIC_IMPORT = /\bimport\s*\(\s*['"]([^'"]+)['"]/g;

// Editor-only components a render file may load lazily (behind an editor-mode check): the walk stops there,
// but a static import of one would put its editor-only packages on every public page.
const EDITOR_ONLY_LAZY = ['components/PbDraggable.vue'];

const rel = (f: string): string => relative(SRC, f).split(sep).join('/');

function resolveFile(from: string, spec: string): string | null {
  const base = resolve(dirname(from), spec);
  const candidates = [base, `${base}.ts`, `${base}.vue`, `${base}/index.ts`];

  return candidates.find(p => /\.(ts|vue)$/.test(p) && existsSync(p)) ?? null;
}

function importsOf(file: string): Array<{ spec: string; dynamic: boolean }> {
  const code = readFileSync(file, 'utf8');

  return [
    ...[...code.matchAll(STATIC_IMPORT)].map(m => ({ spec: m[1], dynamic: false })),
    ...[...code.matchAll(DYNAMIC_IMPORT)].map(m => ({ spec: m[1], dynamic: true }))
  ];
}

/** Source files reachable from the render-only entry, the bare packages they name, and static edges into editor-only components. */
function walk(): { files: Set<string>; packages: Map<string, string>; staticLazyEdges: string[] } {
  const files = new Set<string>();
  const packages = new Map<string, string>();
  const staticLazyEdges: string[] = [];
  const queue = [ENTRY];

  while (queue.length > 0) {
    const file = queue.pop() as string;

    if (files.has(file)) {
      continue;
    }

    files.add(file);

    for (const { spec, dynamic } of importsOf(file)) {
      if (!spec.startsWith('.')) {
        packages.set(spec, packages.get(spec) ?? file);
        continue;
      }

      const next = resolveFile(file, spec);

      if (!next) {
        continue;
      }

      if (EDITOR_ONLY_LAZY.includes(rel(next))) {
        if (!dynamic) {
          staticLazyEdges.push(`${rel(file)} -> ${rel(next)}`);
        }

        continue;
      }

      queue.push(next);
    }
  }

  return { files, packages, staticLazyEdges };
}

describe('render-only entry import graph', () => {
  const { files, packages, staticLazyEdges } = walk();

  it('reaches no editor file', () => {
    const editor = [...files]
      .map(rel)
      .filter(f => f.startsWith('editor/') || f.startsWith('views/editor/') || f === 'views/Editor.vue');

    expect(editor).toEqual([]);
  });

  it('pulls in no editor-only package', () => {
    const forbidden = ['vue-codemirror', 'vuedraggable', 'vue-edit-form-inputs'];
    const hits = forbidden.filter(p => packages.has(p)).map(p => `${p} <- ${rel(packages.get(p) as string)}`);

    expect(hits).toEqual([]);
  });

  it('loads editor-only components only through a dynamic import', () => {
    expect(staticLazyEdges).toEqual([]);
  });
});
