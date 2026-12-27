import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  matchesTrigger,
  previewClass,
  evaluate,
  type ProfileOption,
  type ProfileTriggerStore
} from '../../../store/profileTrigger';

// Profile trigger contract spec: the size budget of src/store/profileTrigger.ts and the
// matchesTrigger/previewClass/evaluate behavior.

const SOURCE = readFileSync(new URL('../../../store/profileTrigger.ts', import.meta.url), 'utf8');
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

describe('src/store/profileTrigger.ts', () => {
  test('is under 500 lines total', () => {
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

  test('exposes the trigger core as top-level exports', () => {
    expect(SOURCE).toMatch(/export\s+type\s+ProfileTrigger\b/);
    expect(SOURCE).toMatch(/export\s+interface\s+ProfileOption\b/);
    expect(SOURCE).toMatch(/export\s+type\s+ThemeOption\b/);
    expect(SOURCE).toMatch(/export\s+function\s+matchesTrigger\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+previewClass\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+evaluate\s*\(/);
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

describe('usePageBuilderStore re-exports (backward compatibility)', () => {
  const STORE = readFileSync(new URL('../../../store/usePageBuilderStore.ts', import.meta.url), 'utf8');

  test('re-exports matchesTrigger, ProfileOption, ProfileTrigger and ThemeOption from the module', () => {
    expect(STORE).toMatch(/export\s*\{\s*matchesTrigger.*\}\s*from\s*'\.\/profileTrigger'/s);
    expect(STORE).toMatch(/export\s+type\s*\{[^}]*ProfileOption[^}]*\}\s*from\s*'\.\/profileTrigger'/s);
    expect(STORE).toMatch(/export\s+type\s*\{[^}]*ProfileTrigger[^}]*\}\s*from\s*'\.\/profileTrigger'/s);
    expect(STORE).toMatch(/export\s+type\s*\{[^}]*ThemeOption[^}]*\}\s*from\s*'\.\/profileTrigger'/s);
  });

  test('no longer defines the trigger core itself', () => {
    expect(STORE).not.toMatch(/export\s+function\s+matchesTrigger\s*\(/);
    expect(STORE).not.toMatch(/export\s+type\s+ProfileTrigger\s*=/);
    expect(STORE).not.toMatch(/export\s+interface\s+ProfileOption/);
  });
});

// Node environment: there is no `document` or `window`, so these tests lock
// the SSR-safe short-circuits (server render must never auto-activate a
// triggered profile and must never throw on user-authored selectors).

describe('matchesTrigger (SSR / DOM-less)', () => {
  test('null / undefined triggers never match', () => {
    expect(matchesTrigger(null)).toBe(false);
    expect(matchesTrigger(undefined)).toBe(false);
  });

  test('selector / class / js triggers all fail closed without a DOM or window', () => {
    expect(matchesTrigger({ type: 'selector', selector: 'body.dark-layout' })).toBe(false);
    expect(matchesTrigger({ type: 'class', target: 'body', value: 'dark-layout' })).toBe(false);
    expect(matchesTrigger({ type: 'js', path: '__appProfile', equals: 'dark' })).toBe(false);
  });

  test('an empty selector string fails without throwing', () => {
    expect(matchesTrigger({ type: 'selector', selector: '' })).toBe(false);
  });
});

describe('previewClass', () => {
  test('explicit profile.class wins', () => {
    expect(previewClass({ id: 'p', name: 'P', class: 'brand-terra' })).toBe('brand-terra');
    expect(
      previewClass({
        id: 'p',
        name: 'P',
        class: 'brand-terra',
        trigger: { type: 'class', target: 'body', value: 'dark-layout' }
      })
    ).toBe('brand-terra');
  });

  test('a class-type trigger falls back to its value', () => {
    expect(previewClass({ id: 'p', name: 'P', trigger: { type: 'class', target: 'body', value: 'dark-layout' } })).toBe(
      'dark-layout'
    );
  });

  test('a selector-type trigger yields its trailing .class', () => {
    expect(previewClass({ id: 'p', name: 'P', trigger: { type: 'selector', selector: 'body.dark-layout' } })).toBe(
      'dark-layout'
    );
    expect(previewClass({ id: 'p', name: 'P', trigger: { type: 'selector', selector: '.dark-layout' } })).toBe(
      'dark-layout'
    );
  });

  test('non-class selectors, js triggers and missing triggers yield empty string', () => {
    expect(previewClass({ id: 'p', name: 'P', trigger: { type: 'selector', selector: '[data-theme="dark"]' } })).toBe(
      ''
    );
    expect(previewClass({ id: 'p', name: 'P', trigger: { type: 'js', path: 'x', equals: 1 } })).toBe('');
    expect(previewClass({ id: 'p', name: 'P' })).toBe('');
    expect(previewClass({ id: 'p', name: 'P', trigger: null })).toBe('');
  });
});

describe('evaluate (SSR / DOM-less)', () => {
  function store(profiles: ProfileOption[], activeProfileId = 'default'): ProfileTriggerStore {
    return { profiles, activeProfileId };
  }

  test('no matched trigger without a DOM -> falls back to the first trigger-less profile', () => {
    const profiles: ProfileOption[] = [
      { id: 'default', name: 'Default' },
      { id: 'dark', name: 'Dark', trigger: { type: 'selector', selector: 'body.dark-layout' } }
    ];

    expect(evaluate(store(profiles, 'dark'))).toBe('default');
  });

  test('keeps the active profile when it already is the fallback (returns null)', () => {
    const profiles: ProfileOption[] = [
      { id: 'dark', name: 'Dark', trigger: { type: 'class', target: 'body', value: 'dark-layout' } },
      { id: 'default', name: 'Default' }
    ];

    expect(evaluate(store(profiles, 'default'))).toBeNull();
  });

  test('all profiles triggered -> first profile overall is the fallback', () => {
    const profiles: ProfileOption[] = [
      { id: 'a', name: 'A', trigger: { type: 'js', path: 'a', equals: 1 } },
      { id: 'b', name: 'B', trigger: { type: 'js', path: 'b', equals: 2 } }
    ];

    expect(evaluate(store(profiles, 'b'))).toBe('a');
  });

  test('a single profile keeps itself (store short-circuits at length <= 1 anyway)', () => {
    const profiles: ProfileOption[] = [{ id: 'default', name: 'Default' }];

    expect(evaluate(store(profiles, 'default'))).toBeNull();
  });

  test('non-array profiles fail closed with null', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(evaluate({ profiles: null as any, activeProfileId: 'x' })).toBeNull();
  });
});
