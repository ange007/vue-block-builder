import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { makeGetComponentData, saveComponentData, type DataStore } from '../../../store/data';

const SOURCE = readFileSync(new URL('../../../store/data.ts', import.meta.url), 'utf8');
const LINES = SOURCE.replace(/\r\n/g, '\n').split('\n');

/**
 * Walk every top-level `function name(` / `export function name(` binding and
 * return its [name, startLine, endLine] (1-based, inclusive) by matching
 * braces. Used to enforce the per-function 80-line span limit.
 */
function functionSpans(lines: string[]): [string, number, number][] {
  const out: [string, number, number][] = [];
  const startRe = /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z$_][\w$]*)\s*[\(<]/;

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(startRe);

    if (!m) {
      continue;
    }

    out.push([m[1], i + 1, closingBrace(lines, i) + 1]);
  }

  return out;
}

function closingBrace(lines: string[], start: number): number {
  let depth = 0;
  let opened = false;

  for (let i = start; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (ch === '{') {
        depth++;
        opened = true;
      } else if (ch === '}') {
        depth--;
        if (opened && depth === 0) {
          return i;
        }
      }
    }
  }

  return lines.length - 1;
}

describe('src/store/data.ts', () => {
  test('is only block/data operations, under 500 lines total', () => {
    expect(LINES.length).toBeLessThan(500);
  });

  test('every function span is under 80 lines', () => {
    const spans = functionSpans(LINES);

    expect(spans.length).toBeGreaterThan(0);
    for (const [name, start, end] of spans) {
      if (end - start + 1 >= 80) {
        console.log(`  span ${name}: lines ${start}-${end} (${end - start + 1})`);
      }

      expect(end - start + 1).toBeLessThan(80);
    }
  });

  test('exposes the data operations as top-level exports', () => {
    expect(SOURCE).toMatch(/export\s+function\s+saveComponentData\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+makeGetComponentData\s*\(/);
  });

  test('does not leak a default export', () => {
    expect(SOURCE).not.toMatch(/export\s+default/);
  });

  test('stays Pinia-free: no defineStore and no usePageBuilderStore import (no import cycle)', () => {
    const importLines = LINES.filter(l => /^\s*(import|from)\b/.test(l)).join('\n');

    expect(SOURCE).not.toMatch(/defineStore/);
    expect(importLines).not.toMatch(/usePageBuilderStore/);
    expect(importLines).not.toMatch(/pinia/);
  });
});

/** Minimal IBaseElement stand-in with the setData actually used in the editor. */
function makeElement(initial: Record<string, unknown> = {}) {
  return {
    data: JSON.parse(JSON.stringify(initial)),
    setData(data: Record<string, unknown>) {
      this.data = { ...this.data, ...data };
    },
    getData() {
      return this.data;
    }
  };
}

describe('saveComponentData', () => {
  test('component path: writes the payload to the component id and its element', () => {
    const element = makeElement();
    const store = {
      componentsData: {} as Record<string, Record<string, unknown>>,
      selected: { id: null, element: null, vue: null }
    };

    // `component.id` identifies the block; getVueComponent resolves the wrapper,
    // and the wrapper's element is the live instance that carries the data.
    saveComponentData(
      store,
      { id: 'blk-1' } as any,
      { main: { text: 'One' } },
      () => ({ id: 'blk-1', isPageBuilderElement: true, element }) as any
    );

    expect(store.componentsData['blk-1']).toEqual({ main: { text: 'One' } });
    expect(element.getData()).toEqual({ main: { text: 'One' } });
  });

  test('sidebar path: resolves the target through selected.element when no vue yet', () => {
    const element = makeElement();
    const store = {
      componentsData: {} as Record<string, Record<string, unknown>>,
      selected: { id: 'hdr-1', element, vue: null }
    };

    saveComponentData(store, null, { main: { text: 'Edited after undo' } });

    expect(store.componentsData['hdr-1']).toEqual({ main: { text: 'Edited after undo' } });
    // the LIVE element carries the edit (the orphan it was detached from must not)
    expect(element.getData()).toEqual({ main: { text: 'Edited after undo' } });
  });

  test('prefers the vue wrapper over the selected element when both exist', () => {
    const selectedElement = makeElement();
    const vueElement = makeElement();
    const store: DataStore = {
      componentsData: {},
      selected: {
        id: 'col-1',
        element: selectedElement,
        // stub stands in for the PbElement wrapper (Vue instance + metadata)
        vue: { id: 'col-1', isPageBuilderElement: true, element: vueElement } as any
      }
    };

    saveComponentData(store, null, { main: { text: 'New' } });

    expect(vueElement.getData()).toEqual({ main: { text: 'New' } });
    expect(selectedElement.getData()).toEqual({});
  });

  test('a no-selection edit is a no-op: nothing written anywhere', () => {
    const store = {
      componentsData: {} as Record<string, Record<string, unknown>>,
      selected: { id: null, element: null, vue: null }
    };

    saveComponentData(store, null, { main: { text: 'Orphan' } });

    expect(Object.keys(store.componentsData)).toHaveLength(0);
  });

  test('an element without setData only updates the store-side cache', () => {
    const store = {
      componentsData: {} as Record<string, Record<string, unknown>>,
      selected: { id: 'b-2', element: {}, vue: null }
    };

    expect(() => saveComponentData(store, null, { main: { text: 'X' } })).not.toThrow();
    expect(store.componentsData['b-2']).toEqual({ main: { text: 'X' } });
  });

  test('keeps other ids untouched and replaces the edit target', () => {
    const element = makeElement();
    const store = {
      componentsData: {
        a: { main: { text: 'A' } },
        b: { main: { text: 'B' } }
      } as Record<string, Record<string, unknown>>,
      selected: { id: 'b', element, vue: null }
    };

    saveComponentData(store, null, { main: { text: 'B2' } });

    expect(store.componentsData.a).toEqual({ main: { text: 'A' } });
    expect(store.componentsData.b).toEqual({ main: { text: 'B2' } });
  });
});

describe('makeGetComponentData', () => {
  test('reads a block payload by id from the state slice', () => {
    const state = { componentsData: { 'blk-1': { main: { text: 'One' } } } };
    const getComponentData = makeGetComponentData(state);

    expect(getComponentData('blk-1')).toEqual({ main: { text: 'One' } });
    expect(getComponentData('nope')).toBeUndefined();
  });

  test('follows the store after a data write (the sidebar re-reads through it)', () => {
    // Pinia's getter factory closes over the SAME state object the action
    // writes, so use one object for both the store and the getter state.
    const state: any = {
      componentsData: {},
      selected: { id: 'blk-1', element: makeElement(), vue: null }
    };
    const getComponentData = makeGetComponentData(state);

    saveComponentData(state, null, { main: { text: 'After save' } });

    expect(getComponentData('blk-1')).toEqual({ main: { text: 'After save' } });
  });
});
