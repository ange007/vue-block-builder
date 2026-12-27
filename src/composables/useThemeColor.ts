import { currentAdapter } from '../adapters/render-adapter';
import type { ThemeColorToken } from '../adapters/base/UIAdapter';

const _probeCache = new Map<string, string>();

function readCssVarValue(name: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }

  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function probeClassValue(cls: string, prop: 'color' | 'background-color' = 'color'): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }

  const cacheKey = `${cls}|${prop}`;
  const cached = _probeCache.get(cacheKey);

  if (cached !== undefined) {
    return cached;
  }

  const probe = document.createElement('span');

  probe.className = cls;
  probe.style.cssText = 'position:absolute;left:-9999px;top:-9999px;visibility:hidden;';
  document.body.appendChild(probe);
  let value = '';

  try {
    value = getComputedStyle(probe).getPropertyValue(prop).trim();
  } finally {
    probe.remove();
  }

  _probeCache.set(cacheKey, value);

  return value;
}

/**
 * Resolve a stored color value to a CSS-valid string for inline styles.
 *
 * Hex / rgb() / hsl() / `var(--name)` pass through; `'none'`, `'custom'` (a UI-side toggle: the caller reads the
 * explicit color field) and empty give ''. A bare token name (e.g. 'primary') is looked up in the active adapter's
 * theme tokens, in order:
 *   1. token.cssVar with a non-empty value on :root -> `var(--bs-primary)`, as on the server
 *   2. token.cssVar present but empty (e.g. BS4 without CSS vars) -> cached DOM probe via token.probeClass
 *   3. token.probeClass only -> DOM probe
 *   4. nothing usable -> the raw token name
 */
export function resolveThemeColor(value?: string | null): string {
  if (!value) {
    return '';
  }

  const v = String(value).trim();

  if (!v || v === 'none' || v === 'custom') {
    return '';
  }

  if (v.startsWith('var(') || v.startsWith('#') || v.startsWith('rgb') || v.startsWith('hsl')) {
    return v;
  }

  const adapter = currentAdapter();
  const tokens: ThemeColorToken[] =
    typeof adapter?.getThemeColorTokens === 'function' ? adapter.getThemeColorTokens() : [];
  const match = tokens.find(t => t.name === v);

  if (!match) {
    return v;
  }

  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

  if (!isBrowser) {
    // SSR / tests: trust cssVar reference, no DOM probing available
    if (match.cssVar) {
      return `var(${match.cssVar})`;
    }

    return v;
  }

  // The same string the server writes. A fallback here would never apply (the variable is set) and only made
  // the browser's style differ from the server's, which Vue reports as a hydration mismatch.
  if (match.cssVar && readCssVarValue(match.cssVar)) {
    return `var(${match.cssVar})`;
  }

  // CSS var unset (BS4 / custom build) — probe a utility class
  if (match.probeClass) {
    const probed = probeClassValue(match.probeClass, match.probeProp || 'color');

    if (probed) {
      return probed;
    }
  }

  return v;
}

/**
 * Resolve color from element data with theme variant + custom override. Reads `element.getMainData()`
 * (profile-resolved) rather than raw `getData('main....')`, so main-tab fields react to the active profile.
 *
 * Resolution: variant 'custom' -> explicit `colorPath` value; 'none' -> no color; a theme name -> via the
 * adapter; no variant -> `colorPath` value if any.
 */
export function readColor(element: any, colorPath: string, variantPath?: string): string {
  // Prefer the profile-resolved main bucket when the element provides one; plain data stubs use raw path reads.
  const mainData = typeof element?.getMainData === 'function' ? element.getMainData() : null;
  const read = (path: string): any => (mainData ? mainData[path.replace(/^main\./, '')] : element?.getData?.(path));
  const variant = variantPath ? read(variantPath) : undefined;

  if (variant === 'none') {
    return '';
  }

  if (variant === 'custom') {
    return resolveThemeColor(read(colorPath));
  }

  if (variant) {
    return resolveThemeColor(variant);
  }

  return resolveThemeColor(read(colorPath));
}
