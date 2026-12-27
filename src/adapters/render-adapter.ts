import { getCurrentInstance, inject } from 'vue';

import type { UIAdapter } from './base/UIAdapter';
import { PB_ADAPTER_KEY } from './base/UIAdapter';
import { createNativeAdapter } from './base/native';
import { createBootstrapVue3Adapter } from './vue3/bootstrap-vue3';
import { createTailwindVue3Adapter } from './vue3/tailwind-vue3';
import { getAdapter } from './registry';

/**
 * Which adapter draws a rendered page, and what happens when it has no template for a block.
 *
 * The public renderer takes an `adapter` prop (a name or an adapter object) and PROVIDES the result to
 * its subtree, so two renderers on one page (or a renderer next to the editor) never share the global
 * `setAdapter()` choice. The default is `native`: plain HTML and CSS, no UI framework, nothing for the
 * host to register. `bootstrap-vue3` is the opt-in for a host whose pages are styled by Bootstrap.
 *
 * SSR-safe: nothing here touches `window` or `document`, at module level or in a call.
 */

/** The names the renderer's `adapter` prop accepts besides an adapter object. */
export type RenderAdapterName = 'native' | 'bootstrap-vue3' | 'tailwind-vue3';

// Renderer only: public pages need no UI framework. The editor/global default in registry.ts is
// 'bootstrap-vue3' because the editor chrome is built on it.
export const DEFAULT_RENDER_ADAPTER: RenderAdapterName = 'native';

const factories: Record<RenderAdapterName, () => UIAdapter> = {
  native: createNativeAdapter,
  'bootstrap-vue3': createBootstrapVue3Adapter,
  'tailwind-vue3': createTailwindVue3Adapter
};

// One instance per name: the templates are lazy components, and a fresh adapter per render would
// give every page a fresh copy of each.
const named = new Map<string, UIAdapter>();

/** The shared instance of a built-in adapter. Unknown names fall back to native, with a warning. */
export function getBuiltInAdapter(name: string): UIAdapter {
  const key = (name in factories ? name : DEFAULT_RENDER_ADAPTER) as RenderAdapterName;

  if (key !== name) {
    console.warn(
      `[page-builder] Unknown renderer adapter "${name}" (expected ${Object.keys(factories).join(', ')} or an adapter object); using "${DEFAULT_RENDER_ADAPTER}".`
    );
  }

  let adapter = named.get(key);

  if (!adapter) {
    adapter = factories[key]();
    named.set(key, adapter);
  }

  return adapter;
}

/** The value of the renderer's `adapter` prop, as an adapter. */
export function resolveRenderAdapter(spec?: string | UIAdapter | null): UIAdapter {
  if (spec && typeof spec === 'object') {
    return spec;
  }

  return getBuiltInAdapter(typeof spec === 'string' && spec ? spec : DEFAULT_RENDER_ADAPTER);
}

/**
 * The adapter in force at this point of the component tree: the one a renderer (or editor) provided,
 * else the globally selected one. Works in setup() and while a render function runs - which is where
 * `getRenderTemplate()` is called from - and falls back to the global choice anywhere else.
 */
export function currentAdapter(): UIAdapter | undefined {
  if (getCurrentInstance()) {
    const injected = inject<UIAdapter | undefined>(PB_ADAPTER_KEY, undefined);

    if (injected) {
      return injected;
    }
  }

  return getAdapter();
}

const warned = new Set<string>();

const isProduction = (): boolean => typeof process !== 'undefined' && process.env?.NODE_ENV === 'production';

/**
 * The native template for a block the chosen adapter has none for. A missing template must never
 * draw nothing silently: the page shows the native version, and a development build says which block
 * and which adapter (once per pair).
 */
export function nativeFallbackTemplate(
  adapter: UIAdapter | undefined,
  scope: 'sections' | 'blocks' | 'elements',
  id: string
): unknown {
  const native = getBuiltInAdapter('native');
  const fallback = native.templates?.[scope]?.render?.[id];

  if (!fallback || adapter === native || adapter?.name === 'native') {
    return undefined;
  }

  const key = `${adapter?.name ?? '(none)'}:${scope}:${id}`;

  if (!isProduction() && !warned.has(key)) {
    warned.add(key);
    console.warn(
      `[page-builder] Adapter "${adapter?.name ?? '(none)'}" has no render template for ${scope.replace(/s$/, '')} "${id}"; drawing the native template instead.`
    );
  }

  return fallback;
}

/** Test helper: forget which fallbacks were already reported. */
export function resetFallbackWarnings(): void {
  warned.clear();
}
