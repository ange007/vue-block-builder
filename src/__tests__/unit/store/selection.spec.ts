import { describe, test, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  getVueComponent,
  updateSelectedVue,
  selectElementById,
  selectElement,
  unselectedElement,
  toggleMultiSelected,
  clearMultiSelected,
  doHover,
  type SelectionStore
} from '../../../store/selection';

const SOURCE = readFileSync(new URL('../../../store/selection.ts', import.meta.url), 'utf8');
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

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
});

describe('src/store/selection.ts', () => {
  test('is only selection operations, under 500 lines total', () => {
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

  test('exposes the selection helpers as top-level exports', () => {
    expect(SOURCE).toMatch(/export\s+function\s+getVueComponent\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+updateSelectedVue\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+selectElementById\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+selectElement\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+unselectedElement\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+toggleMultiSelected\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+clearMultiSelected\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+doHover\s*\(/);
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

/** Minimal Vue-ish stand-in for a component: either the wrapper itself, or a child
 * of a wrapper whose `$parent` is the wrapper. */
function makeVueComponent(id: string | number, canBeSelected = true): any {
  const element = {
    id,
    isPageBuilderElement: true,
    canBeSelected: () => canBeSelected,
    getIdentifier: () => 'block',
    setData: () => {}
  } as any;
  const component = {
    id,
    isPageBuilderElement: true,
    element,
    $parent: null,
    $slots: {}
  } as any;

  component.$parent = component;

  return component;
}

function makeStore(overrides: Partial<SelectionStore> = {}): SelectionStore {
  return {
    isSelected: false,
    selected: { id: null, element: null, vue: null },
    multiSelected: [],
    hovered: null,
    isHovered: false,
    isHoveredOther: false,
    isDragging: false,
    getVueComponent: (vue: any) => vue,
    ...overrides
  } as SelectionStore;
}

describe('getVueComponent / updateSelectedVue', () => {
  test('getVueComponent returns the wrapper when it is already a PbElement', () => {
    const wrapper = makeVueComponent('w-1');
    const store = makeStore({ getVueComponent: (vue: any) => vue });

    expect(getVueComponent(store, wrapper)).toBe(wrapper);
  });

  test('updateSelectedVue attaches the wrapper to selected.vue', () => {
    const wrapper = makeVueComponent('w-1');
    const store = makeStore({ getVueComponent: () => wrapper });

    updateSelectedVue(store, wrapper);

    expect(store.isSelected).toBe(false);
    expect(store.selected.vue).toBe(wrapper);
  });

  test('updateSelectedVue drops selection for a non-PbElement target', () => {
    const notPb = { isPageBuilderElement: false } as any;
    const store = makeStore({ getVueComponent: () => notPb });

    updateSelectedVue(store, notPb);

    expect(store.isSelected).toBe(false);
    expect(store.selected).toEqual({ id: null, element: null, vue: null });
  });
});

describe('selectElementById / selectElement / unselectedElement', () => {
  test('selectElementById sets isSelected and selected.element from the tree', () => {
    const el = { id: 'el-1', getId: () => 'el-1', getIdentifier: () => 'block' } as any;
    const store = makeStore();

    selectElementById(store, [el], 'el-1');

    expect(store.isSelected).toBe(true);
    expect(store.selected.id).toBe('el-1');
    expect(store.selected.vue).toBeNull();
  });

  test('selectElementById with a missing id leaves selection untouched', () => {
    const store = makeStore();

    selectElementById(store, [{ getId: () => 'a', id: 'a', getIdentifier: () => 'block' }], 'missing');

    expect(store.isSelected).toBe(false);
    expect(store.selected.id).toBeNull();
  });

  test('selectElement single-selects and clears multiSelected', () => {
    const wrapper = makeVueComponent('w-1');

    wrapper.element.canBeSelected = () => true;
    const store = makeStore({ multiSelected: [{ id: 'old', element: {} }] });

    selectElement(store, wrapper);

    expect(store.isSelected).toBe(true);
    expect(store.selected.id).toBe('w-1');
    expect(store.multiSelected).toEqual([]);
  });

  test('selectElement re-selecting the same id is a no-op', () => {
    const wrapper = makeVueComponent('w-1');
    const store = makeStore({ selected: { id: 'w-1', element: {}, vue: null }, isSelected: true });

    selectElement(store, wrapper);

    expect(store.isSelected).toBe(true);
    expect(store.selected.id).toBe('w-1');
  });

  test('selectElement with a non-selectable element is a no-op', () => {
    const wrapper = makeVueComponent('w-1', false);
    const store = makeStore();

    selectElement(store, wrapper);

    expect(store.isSelected).toBe(false);
  });

  test('unselectedElement drops selection and clears multiSelected', () => {
    const store = makeStore({
      isSelected: true,
      selected: { id: 'a', element: {}, vue: null },
      multiSelected: [{ id: 'b', element: {} }]
    });

    unselectedElement(store);

    expect(store.isSelected).toBe(false);
    expect(store.selected).toEqual({ id: null, element: null, vue: null });
    expect(store.multiSelected).toEqual([]);
  });
});

describe('toggleMultiSelected / clearMultiSelected', () => {
  test('toggleMultiSelected adds an absent entry', () => {
    const store = makeStore({ multiSelected: [{ id: 'a', element: {} }] });

    toggleMultiSelected(store, { id: 'b', element: {} });

    expect(store.multiSelected).toHaveLength(2);
    expect(store.multiSelected.map(e => e.id)).toEqual(['a', 'b']);
  });

  test('toggleMultiSelected removes a present entry', () => {
    const store = makeStore({
      multiSelected: [
        { id: 'a', element: {} },
        { id: 'b', element: {} }
      ]
    });

    toggleMultiSelected(store, { id: 'b', element: {} });

    expect(store.multiSelected).toHaveLength(1);
    expect(store.multiSelected[0].id).toBe('a');
  });

  test('clearMultiSelected empties the list', () => {
    const store = makeStore({ multiSelected: [{ id: 'a', element: {} }] });

    clearMultiSelected(store);

    expect(store.multiSelected).toEqual([]);
  });
});

describe('doHover', () => {
  test('sets hovered / isHovered / isHoveredOther after debounce flush', () => {
    const wrapper = makeVueComponent('w-1');
    const store = makeStore({ selected: { id: 'sel', element: {}, vue: null } });

    doHover(store, wrapper);

    // debounced: flush microtasks until the 50ms timer fires
    vi.advanceTimersByTime(60);

    expect(store.isHovered).toBe(true);
    expect(store.hovered).toBe(wrapper);
    expect(store.isHoveredOther).toBe(true); // target differs from selected
  });

  test('hovering the selected element does not set isHoveredOther', () => {
    const wrapper = makeVueComponent('sel');
    const store = makeStore({ selected: { id: 'sel', element: {}, vue: null } });

    doHover(store, wrapper);
    vi.advanceTimersByTime(60);

    expect(store.isHoveredOther).toBe(false);
  });

  test('clearing hover resets isHovered and isHoveredOther', () => {
    const store = makeStore({ isHovered: true, isHoveredOther: true });

    doHover(store, null);
    vi.advanceTimersByTime(60);

    expect(store.isHovered).toBe(false);
    expect(store.isHoveredOther).toBe(false);
  });

  test('doHover is suppressed while dragging', () => {
    const store = makeStore({ isDragging: true });

    doHover(store, makeVueComponent('w-1'));
    vi.advanceTimersByTime(60);

    expect(store.isHovered).toBe(false);
  });
});
