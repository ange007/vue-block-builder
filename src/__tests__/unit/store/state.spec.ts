import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const SOURCE = readFileSync(new URL('../../../store/state.ts', import.meta.url), 'utf8');
const LINES = SOURCE.replace(/\r\n/g, '\n').split('\n');

/**
 * Walk every top-level `const name = (...` / `const name = {` binding in the
 * source and return its [startLine, endLine] (1-based, inclusive) by matching
 * braces. Used to enforce the per-function 80-line span limit.
 */
function bindingSpans(lines: string[]): [string, number, number][] {
  const out: [string, number, number][] = [];
  const startRe = /^\s*(?:export\s+)?const\s+([A-Za-z$_][\w$]*)\s*=\s*(?:async\s*)?[\({]/;

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(startRe);

    if (!m) {
      continue;
    }

    const name = m[1];
    const end = closingBrace(lines, i);

    out.push([name, i + 1, end + 1]);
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

describe('src/store/state.ts', () => {
  test('is only state logic, under 500 lines total', () => {
    expect(LINES.length).toBeLessThan(500);
  });

  test('every function/binding span is under 80 lines', () => {
    const spans = bindingSpans(LINES);

    expect(spans.length).toBeGreaterThan(0);
    for (const [name, start, end] of spans) {
      if (end - start + 1 >= 80) {
        console.log(`  span ${name}: lines ${start}-${end} (${end - start + 1})`);
      }

      expect(end - start + 1).toBeLessThan(80);
    }
  });

  test('exports the storeState factory (single state entry point)', () => {
    expect(SOURCE).toMatch(/export\s+const\s+storeState\s*=/);
  });

  test('does not leak a second default state export', () => {
    expect(SOURCE).not.toMatch(/export\s+default/);
  });
});

describe('src/store/state.ts storeState shape', () => {
  test('returns the full IPageBuilderState state surface', async () => {
    const { storeState } = await import('../../../store/state.ts');
    const state = storeState();
    const keys = Object.keys(state);
    // The state families the factory must cover. isGodMode is deliberately excluded: IPageBuilderState
    // declares it but state() never returned it, and adding it would silently change the runtime shape.
    const required = [
      'isSelected',
      'isEditorMode',
      'isPreviewMode',
      'isFullscreen',
      'activeDevice',
      'layoutMode',
      'isHovered',
      'isHoveredOther',
      'selected',
      'multiSelected',
      'hovered',
      'componentsData',
      'insertModal',
      'layersPanel',
      'optionsModal',
      'shortcutsHelp',
      'exportModal',
      'contrastModal',
      'focusOrderModal',
      'pageChecksModal',
      'importModal',
      'commandPalette',
      'codeModal',
      'optionsPanel',
      'history',
      'historyLimit',
      'isHistoryEnabled',
      'saveState',
      'saveError',
      'lastSavedAt',
      'saveConfirmed',
      'builderRef',
      'pageUid',
      'brandKit',
      'profiles',
      'profilePalettes',
      'activeProfileId',
      'seo',
      'rtl',
      'isDragging',
      'notice',
      'features'
    ];

    for (const key of required) {
      expect(keys).toContain(key);
    }

    expect(state.history).toEqual({
      schemaVersion: expect.any(Number),
      entries: [],
      currentIndex: -1,
      savedSeq: null,
      nextSeq: 1
    });
    expect(state.saveState).toBe('idle');
    expect(state.saveConfirmed).toBe(true);
    expect(state.lastSavedAt).toBeNull();
    expect(state.insertModal).toEqual({ isShow: false, types: [], atRoot: false, atIndex: null });
    expect(state.selected).toEqual({ id: null, element: null, vue: null });
    expect(state.seo).toEqual({ title: '', description: '', ogImage: '', canonical: '', robots: 'index,follow' });
  });
});
