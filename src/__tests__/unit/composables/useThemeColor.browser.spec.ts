// @vitest-environment jsdom
// The browser half of resolveThemeColor; useThemeColor.spec.ts covers the server half (no window there).
import { test, expect, beforeEach, afterEach } from 'vitest';
import { resolveThemeColor } from '../../../composables/useThemeColor';
import { registerAdapter, setAdapter, clearAdapterRegistry } from '../../../adapters/registry';
import type { UIAdapter } from '../../../adapters/base/UIAdapter';

let style: HTMLStyleElement;

beforeEach(() => {
  clearAdapterRegistry();
  registerAdapter({
    name: 'test-adapter',
    vueVersion: 3,
    components: {} as any,
    getThemeColorTokens: () => [{ name: 'primary', cssVar: '--bs-primary', probeClass: 'text-primary' }]
  } as UIAdapter);
  setAdapter('test-adapter');

  style = document.createElement('style');
  style.textContent = '.text-primary { color: rgb(15, 118, 110); }';
  document.head.appendChild(style);
  document.documentElement.style.setProperty('--bs-primary', '#0f766e');
});

afterEach(() => {
  style.remove();
  document.documentElement.style.removeProperty('--bs-primary');
});

// The server writes `var(--bs-primary)`; a browser that wrote anything else made Vue report a hydration
// mismatch on every page with a theme-coloured button.
test('a theme colour whose variable is set resolves in the browser exactly as on the server', () => {
  expect(resolveThemeColor('primary')).toBe('var(--bs-primary)');
});
